# 🤖 Personal Job Application Agent

A local-first, AI-powered toolkit to automate and optimize your job application process.

## 🚀 Quick Start

1. **Clone the repo** (or unzip folder).
2. **Run setup**:
   ```bash
   chmod +x setup.sh
   ./setup.sh
   ```
3. **Start the Backend**:
   ```bash
   cd backend
   source venv/bin/activate
   uvicorn main:app --reload
   ```
4. **Start the Dashboard**:
   ```bash
   cd dashboard
   npm run dev
   ```
5. **Load Chrome Extension**:
   - Open Chrome and go to `chrome://extensions`.
   - Enable **Developer mode**.
   - Click **Load unpacked** and select the `/extension` folder.

## 🛠️ Tech Stack
- **Backend**: FastAPI, SQLAlchemy, SQLite, Gemini 2.0 Flash / Groq Llama 3.3.
- **Frontend**: React, Vite, TailwindCSS, Framer Motion.
- **Extension**: Vanilla JS, Manifest V3.

## 📁 Project Structure
- `backend/`: API server for AI logic and profile storage.
- `dashboard/`: React web app for profile management and resume tailoring.
- `extension/`: Chrome extension for form detection and auto-filling.
- `tests/`: Pytest suite for end-to-end verification.

## 🤖 AI Models
- **Primary**: Gemini 2.0 Flash (Fast & Free).
- **Fallback**: Groq Llama 3.3 70B (Low latency).

---
Built with ❤️ by Antigravity.
