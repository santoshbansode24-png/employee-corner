# GR & Rule Finder — Hybrid RAG Backend

Cost-effective FastAPI + Supabase (`pgvector` + `'simple'` FTS) + Gemini (`gemini-embedding-001` @ 768 dims + `gemini-2.5-flash-lite`) backend for **Employee Corner 2.0**.

## 1. Supabase Setup (Free Tier)
1. Create a free Supabase project.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. Copy your `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## 2. Hostinger VPS / Local Run
```bash
# Install Tesseract OCR with Marathi + English traineddata (for scanned GRs)
sudo apt-get update && sudo apt-get install -y tesseract-ocr tesseract-ocr-mar tesseract-ocr-eng

cd gr-rag-backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, ADMIN_API_KEY

uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## 3. Connect to Next.js Frontend (Employee Corner 2.0)
Set `GR_RAG_API_URL=https://your-fastapi-domain.com` in your Next.js / Railway environment variables.
