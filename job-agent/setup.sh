#!/bin/bash
set -e
echo "🤖 Setting up Job Application Agent..."

# Python setup
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Environment setup
if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "📋 API Keys needed (both free):"
  echo "  Gemini: https://aistudio.google.com → Get API Key"
  echo "  Groq:   https://console.groq.com → API Keys"
  echo ""
  read -p "Enter Gemini API Key: " GEMINI_KEY
  read -p "Enter Groq API Key: " GROQ_KEY
  # Use python to replace keys in .env safely
  python3 -c "
import os
content = open('.env').read()
content = content.replace('your_gemini_key_here', '$GEMINI_KEY')
content = content.replace('your_groq_key_here', '$GROQ_KEY')
open('.env', 'w').write(content)
"
fi

# Init DB
python3 -c "from models.schema import Base, engine; Base.metadata.create_all(engine)"
mkdir -p data/resumes

cd ../dashboard
npm install

cd ..
echo ""
echo "✅ Setup complete!"
echo ""
echo "To start:"
echo "  Terminal 1: cd backend && source venv/bin/activate && uvicorn main:app --reload"
echo "  Terminal 2: cd dashboard && npm run dev"
echo ""
echo "Chrome Extension:"
echo "  1. Go to chrome://extensions"
echo "  2. Enable Developer Mode"
echo "  3. Click 'Load unpacked' → select the /extension folder"
echo ""
echo "Then open http://localhost:3000 to set up your profile 🚀"
