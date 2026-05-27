@echo off
echo Setting up Job Application Agent...
cd /d "D:\Form Filler Agent\job-agent\backend"
py -3.11 -m venv venv
call venv\Scripts\activate
python -m pip install --upgrade pip
pip install sqlalchemy==2.0.30 fastapi==0.100.1 uvicorn python-dotenv aiofiles python-multipart python-docx pypdf httpx groq google-generativeai pydantic==1.10.13 pytest pytest-asyncio pillow
if not exist .env copy .env.example .env
python -c "from models.schema import Base, engine; Base.metadata.create_all(engine)"
if not exist data\resumes mkdir data\resumes
cd ..\dashboard
call npm install
echo.
echo DONE. Now run start.bat
pause
