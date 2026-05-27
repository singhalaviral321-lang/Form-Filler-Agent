from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
import os

load_dotenv()

app = FastAPI(title="Job Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from routes import onboarding, profile, resume, fill, apply

app.include_router(onboarding.router, prefix="/onboarding", tags=["onboarding"])
app.include_router(profile.router, prefix="/profile", tags=["profile"])
app.include_router(resume.router, prefix="/resume", tags=["resume"])
app.include_router(fill.router, tags=["fill"])
app.include_router(apply.router, prefix="/applications", tags=["applications"])
app.include_router(apply.router, prefix="/apply", tags=["apply"])

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "gemini": "configured" if os.getenv("GEMINI_API_KEY") else "missing",
        "groq": "configured" if os.getenv("GROQ_API_KEY") else "missing"
    }
