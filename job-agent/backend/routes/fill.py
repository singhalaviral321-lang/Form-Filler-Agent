from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from sqlalchemy.orm import Session
from models.schema import get_db, UserProfile, Application, Settings, engine, Base
from services.ai_router import generate, safe_parse_json
from dotenv import load_dotenv
import os, json, re, io
load_dotenv()
router = APIRouter()

FILL_SYSTEM = """You are a job application assistant. 
Use the user's profile to answer form fields accurately.
If a field is not in the profile, use your best judgment based on their experience or leave blank if unsure.
Return ONLY valid JSON: {"field_label": "answer", ...}"""

@router.post("/fill-form")
async def fill_form(request_data: dict, db: Session = Depends(get_db)):
    profile = db.query(UserProfile).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Standardize profile for AI
    profile_data = {
        "personal": {
            "name": profile.name, "email": profile.email, "phone": profile.phone,
            "location": profile.location, "linkedin_url": profile.linkedin_url,
            "summary": profile.summary, "years_experience": profile.years_experience
        },
        "work": profile.work_experience,
        "skills": profile.skills,
        "custom": profile.custom_fields
    }
    
    fields = request_data.get("fields", [])
    job_info = {
        "title": request_data.get("job_title"),
        "company": request_data.get("company")
    }
    
    prompt = f"""
    User Profile: {json.dumps(profile_data)}
    Job: {json.dumps(job_info)}
    Form Fields to Fill: {json.dumps(fields)}
    Guidelines: {profile.voice_guidelines}
    """
    
    response_text, model = await generate(prompt, system=FILL_SYSTEM)
    filled = safe_parse_json(response_text)
    
    return {
        "filled": filled,
        "model_used": model
    }
