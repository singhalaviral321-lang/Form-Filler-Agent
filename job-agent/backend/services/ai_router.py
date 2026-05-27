from dotenv import load_dotenv
import os, json, re
from fastapi import HTTPException
load_dotenv()

def safe_parse_json(text: str) -> dict:
    text = re.sub(r'```json|```', '', text).strip()
    try:
        return json.loads(text)
    except:
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group())
            except:
                pass
    return {}

async def generate(prompt: str, system: str = "") -> tuple[str, str]:
    # Returns (response_text, model_used)
    # Try Gemini first
    try:
        import google.generativeai as genai
        api_key = os.getenv("GEMINI_API_KEY", "")
        if api_key:
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel("gemini-2.0-flash-lite")
            full_prompt = f"{system}\n\n{prompt}" if system else prompt
            response = model.generate_content(full_prompt)
            return response.text, "gemini"
        else:
            print("Gemini API key missing, trying Groq...")
    except Exception as e:
        print(f"Gemini error: {e}. Falling back to Groq...")
    
    # Fallback to Groq
    try:
        from groq import Groq
        api_key = os.getenv("GROQ_API_KEY", "")
        if api_key:
            client = Groq(api_key=api_key)
            messages = []
            if system:
                messages.append({"role": "system", "content": system})
            messages.append({"role": "user", "content": prompt})
            response = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=messages,
                max_tokens=2000
            )
            return response.choices[0].message.content, "groq"
        else:
            print("Groq API key missing.")
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Both AI services failed: {e}")
    
    raise HTTPException(status_code=503, detail="No AI API keys configured")
