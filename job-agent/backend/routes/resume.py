from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from sqlalchemy.orm import Session
from models.schema import get_db, UserProfile, Application, Settings, engine, Base
from services.ai_router import generate, safe_parse_json
from fastapi.responses import FileResponse
from dotenv import load_dotenv
import os, json, re, io, uuid
from docx import Document
from pypdf import PdfReader

load_dotenv()
router = APIRouter()

RESUME_DIR = "./data/resumes"
os.makedirs(RESUME_DIR, exist_ok=True)

TAILOR_SYSTEM = """You are an expert resume writer. 
Tailor the user's resume for the specific job description and company.
Keep the core facts but align the summary and bullet points with job keywords.
Return ONLY valid JSON: {"tailored_text": "...", "changes_made": ["change 1", "change 2"]}"""

@router.post("/upload")
async def upload_resume(file: UploadFile = File(...)):
    if not file.filename.endswith((".docx", ".pdf")):
        raise HTTPException(status_code=400, detail="Only .docx and .pdf allowed")
    
    file_id = str(uuid.uuid4())
    ext = os.path.splitext(file.filename)[1]
    filename = f"{file_id}{ext}"
    filepath = os.path.join(RESUME_DIR, filename)
    
    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)
        
    text = ""
    if ext == ".pdf":
        reader = PdfReader(io.BytesIO(content))
        text = "\n".join(p.extract_text() or "" for p in reader.pages)
    else:
        doc = Document(io.BytesIO(content))
        text = "\n".join(p.text for p in doc.paragraphs)
        
    return {"resume_id": file_id, "filename": filename, "text": text}

@router.post("/tailor")
async def tailor_resume(
    resume_id: str = Form(...),
    job_description: str = Form(...),
    job_title: str = Form(...),
    company: str = Form(...),
    db: Session = Depends(get_db)
):
    profile = db.query(UserProfile).first()
    if not profile: raise HTTPException(404, "Profile not found")

    # Find file
    filepath = None
    for f in os.listdir(RESUME_DIR):
        if f.startswith(resume_id):
            filepath = os.path.join(RESUME_DIR, f)
            break
    if not filepath: raise HTTPException(404, "Resume file not found")

    # Extract original text
    if filepath.endswith(".pdf"):
        reader = PdfReader(filepath)
        text = "\n".join(p.extract_text() or "" for p in reader.pages)
    else:
        doc = Document(filepath)
        text = "\n".join(p.text for p in doc.paragraphs)

    prompt = f"""
    Original Resume Content: {text}
    Target Job: {job_title} at {company}
    Job Description: {job_description}
    User Voice Guidelines: {profile.voice_guidelines}
    """
    
    res_text, model = await generate(prompt, system=TAILOR_SYSTEM)
    result = safe_parse_json(res_text)
    
    return {
        "tailored": result.get("tailored_text", ""),
        "changes": result.get("changes_made", []),
        "model_used": model
    }

@router.post("/approve")
async def approve_resume(
    resume_id: str = Form(...),
    tailored_content: str = Form(...)
):
    new_id = f"{resume_id}_tailored"
    doc = Document()
    for line in tailored_content.split('\n'):
        doc.add_paragraph(line)
    
    filename = f"{new_id}.docx"
    filepath = os.path.join(RESUME_DIR, filename)
    doc.save(filepath)
    
    return {
        "docx_url": f"/resume/download/{filename}",
        "resume_id": new_id
    }

@router.get("/download/{filename}")
async def download_file(filename: str):
    filepath = os.path.join(RESUME_DIR, filename)
    if not os.path.exists(filepath): raise HTTPException(404, "Not found")
    return FileResponse(filepath)
