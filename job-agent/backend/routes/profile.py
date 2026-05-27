from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from models.schema import get_db, UserProfile
from services.ai_router import generate, safe_parse_json
from dotenv import load_dotenv
import json
load_dotenv()
router = APIRouter()

def get_or_create_profile(db: Session) -> UserProfile:
    profile = db.query(UserProfile).first()
    if not profile:
        profile = UserProfile()
        db.add(profile)
        db.commit()
        db.refresh(profile)
    elif isinstance(profile.work_experience, str):
        # Data integrity check for SQLite JSON fields
        profile.work_experience = json.loads(profile.work_experience) if profile.work_experience else []
    return profile

@router.get("")
async def get_profile(db: Session = Depends(get_db)):
    profile = db.query(UserProfile).first()
    if not profile:
        return {"onboarding_required": True}
    return {
        "id": profile.id,
        "personal": {
            "name": profile.name, "email": profile.email,
            "phone": profile.phone, "location": profile.location,
            "linkedin_url": profile.linkedin_url, "github_url": profile.github_url,
            "portfolio_url": profile.portfolio_url, "summary": profile.summary,
            "current_role": profile.current_role, "current_company": profile.current_company,
            "years_experience": profile.years_experience, "notice_period": profile.notice_period,
            "expected_salary_range": profile.expected_salary_range
        },
        "work_experience": profile.work_experience or [],
        "education": profile.education or [],
        "skills": profile.skills or [],
        "projects": profile.projects or [],
        "custom_fields": profile.custom_fields or {},
        "voice_guidelines": profile.voice_guidelines or ""
    }

@router.post("")
async def save_profile(data: dict, db: Session = Depends(get_db)):
    profile = get_or_create_profile(db)
    personal = data.get("personal", {})
    for field in ["name","email","phone","location","linkedin_url","github_url",
                  "portfolio_url","summary","current_role","current_company",
                  "years_experience","notice_period","expected_salary_range"]:
        if field in personal:
            setattr(profile, field, personal[field])
    
    # In SQLite, JSON fields might be stored as strings, but SQLAlchemy handles it if used correctly.
    if "work_experience" in data: profile.work_experience = data["work_experience"]
    if "education" in data: profile.education = data["education"]
    if "skills" in data: profile.skills = data["skills"]
    if "projects" in data: profile.projects = data["projects"]
    if "custom_fields" in data: profile.custom_fields = data["custom_fields"]
    if "voice_guidelines" in data: profile.voice_guidelines = data["voice_guidelines"]
    
    db.commit()
    return {"status": "saved"}

@router.patch("")
async def update_profile(data: dict, db: Session = Depends(get_db)):
    return await save_profile(data, db)

@router.post("/natural-update")
async def natural_update(data: dict, db: Session = Depends(get_db)):
    profile = get_or_create_profile(db)
    current = {
        "name": profile.name, "email": profile.email,
        "skills": profile.skills, "work_experience": profile.work_experience,
        "custom_fields": profile.custom_fields or {}
    }
    response, _ = await generate(
        prompt=f"Current profile summary: {json.dumps(current)}\nUser says: {data.get('text','')}",
        system="""Parse what the user wants to update in their profile.
Return ONLY JSON: {"action":"update","section":"personal|skills|work_experience|education|projects|custom_fields","data":{}}
For custom_fields, use: {"action":"update","section":"custom_fields","data":{"field_name":"value"}}"""
    )
    patch = safe_parse_json(response)
    section = patch.get("section", "")
    patch_data = patch.get("data", {})
    
    if section == "personal":
        for k, v in patch_data.items():
            if hasattr(profile, k): setattr(profile, k, v)
    elif section == "skills":
        existing = list(profile.skills) if profile.skills else []
        if isinstance(patch_data, list): existing.extend(patch_data)
        elif isinstance(patch_data, dict) and "name" in patch_data: existing.append(patch_data)
        profile.skills = existing
    elif section == "work_experience":
        existing = list(profile.work_experience) if profile.work_experience else []
        existing.append(patch_data)
        profile.work_experience = existing
    elif section == "custom_fields":
        existing = dict(profile.custom_fields) if profile.custom_fields else {}
        existing.update(patch_data)
        profile.custom_fields = existing
    
    db.commit()
    return {"status": "updated", "section": section, "changes": patch_data}
