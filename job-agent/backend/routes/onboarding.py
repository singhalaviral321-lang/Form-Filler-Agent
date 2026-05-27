from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from sqlalchemy.orm import Session
from models.schema import get_db, UserProfile
from services.ai_router import generate, safe_parse_json
from pypdf import PdfReader
from dotenv import load_dotenv
import os, json, io
load_dotenv()
router = APIRouter()

EXTRACT_SYSTEM = """Extract structured profile data from this resume text.
Return ONLY valid JSON with this exact structure, no markdown, no explanation:
{
  "personal": {
    "name":"","email":"","phone":"","location":"",
    "linkedin_url":"","github_url":"","portfolio_url":"",
    "summary":"","current_role":"","current_company":"",
    "years_experience":"","notice_period":"","expected_salary_range":""
  },
  "work_experience": [{"company":"","role":"","start_date":"","end_date":"","is_current":false,"description":"","achievements":[]}],
  "education": [{"institution":"","degree":"","field":"","graduation_year":"","gpa":""}],
  "skills": [{"name":"","category":"technical","proficiency":"intermediate"}],
  "projects": [{"name":"","description":"","tech_stack":[],"url":"","highlights":[]}]
}"""

@router.post("/extract")
async def extract_profile(
    file: UploadFile = File(None),
    type: str = Form("file"),
    content: str = Form(""),
    db: Session = Depends(get_db)
):
    text = ""
    
    if file and file.filename:
        file_bytes = await file.read()
        if file.filename.endswith(".pdf"):
            reader = PdfReader(io.BytesIO(file_bytes))
            text = "\n".join(p.extract_text() or "" for p in reader.pages)
        elif file.filename.endswith(".docx"):
            from docx import Document
            doc = Document(io.BytesIO(file_bytes))
            text = "\n".join(p.text for p in doc.paragraphs)
        else:
            raise HTTPException(400, "Only PDF or DOCX supported")
    elif content:
        text = content
    else:
        raise HTTPException(400, "No file or content provided")

    if not text.strip():
        raise HTTPException(400, "Could not extract text from file")

    response_text, model = await generate(
        prompt=f"Resume text:\n{text[:4000]}",
        system=EXTRACT_SYSTEM
    )
    
    extracted = safe_parse_json(response_text)
    extracted["model_used"] = model
    return extracted

@router.post("/analyze-voice")
async def analyze_voice(data: dict, db: Session = Depends(get_db)):
    sample = data.get("sample", "")
    if not sample:
        return {"guidelines": "Professional, first-person, concise"}
    response, _ = await generate(
        prompt=f"Analyze this writing sample and describe the tone in 2 sentences:\n{sample[:2000]}",
        system="You are a writing style analyst. Be brief."
    )
    return {"guidelines": response}

@router.post("/finish")
async def finish_onboarding(data: dict, db: Session = Depends(get_db)):
    from routes.profile import save_profile
    return await save_profile(data, db)
