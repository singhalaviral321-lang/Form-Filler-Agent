@echo off
echo Starting Job Agent...

start "Backend" cmd /k "cd /d D:\Form Filler Agent\job-agent\backend && venv\Scripts\activate && python -m uvicorn main:app --port 8000"

timeout /t 3 /nobreak > nul

start "Dashboard" cmd /k "cd /d D:\Form Filler Agent\job-agent\dashboard && npm run dev"

timeout /t 3 /nobreak > nul

start http://localhost:5173

echo Done! Both servers are running.