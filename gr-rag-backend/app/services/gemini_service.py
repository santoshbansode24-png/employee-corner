import base64
import time

import httpx

from app.config import settings

GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"

SYSTEM_PROMPT = """You are an accurate, official assistant for Maharashtra Government rules, Government Resolutions (GRs), circulars, and reference books.
Analyze the provided 'Context Chunks' along with their 'Metadata' (Document Name, Source Link, Page Number) and answer the user's question in clear, concise Marathi (or the language of the user's query).

Strict Rules:
1. Answer ONLY using facts explicitly stated in the provided Context Chunks. Summarize the answer clearly in bullet points.
2. Do NOT assume, extrapolate, or add any external information. If the provided context does not contain the answer, strictly reply: "क्षमस्व, उपलब्ध दस्तऐवजांमध्ये या विषयाची माहिती आढळली नाही."
3. At the end of every valid answer, you MUST include exact citations in the following format:
   - **दस्तऐवजाचे नाव (Document):** [Document Name]
   - **पान क्रमांक (Page No.):** [Page Number]
   - **डाऊनलोड / मूळ लिंक (Source Link):** [Source Link]"""


class GeminiService:
    def __init__(self) -> None:
        self.headers = {
            "x-goog-api-key": settings.gemini_api_key,
            "Content-Type": "application/json",
        }

    def embed_texts(self, texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT") -> list[list[float]]:
        if not texts:
            return []

        vectors: list[list[float]] = []
        model_path = f"models/{settings.gemini_embedding_model}"
        endpoint = f"{GEMINI_BASE_URL}/{settings.gemini_embedding_model}:embedContent"

        with httpx.Client(timeout=30.0) as client:
            for idx, t in enumerate(texts):
                if idx > 0 and len(texts) > 20:
                    time.sleep(0.4)
                payload = {
                    "model": model_path,
                    "content": {"parts": [{"text": t}]},
                    "taskType": task_type,
                    "outputDimensionality": settings.gemini_embedding_dim,
                }
                for attempt in range(6):
                    resp = client.post(endpoint, headers=self.headers, json=payload)
                    if resp.status_code == 429 and attempt < 5:
                        retry_after = resp.headers.get("retry-after")
                        wait_sec = int(retry_after) if retry_after and retry_after.isdigit() else 15 * (attempt + 1)
                        time.sleep(min(wait_sec, 65))
                        continue
                    resp.raise_for_status()
                    vectors.append(resp.json()["embedding"]["values"])
                    break
        return vectors

    def embed_query(self, query: str) -> list[float]:
        return self.embed_texts([query], task_type="RETRIEVAL_QUERY")[0]

    def generate_grounded_answer(self, query: str, chunks: list[dict], use_fallback: bool = False) -> str:
        context_blocks: list[str] = []
        for idx, chunk in enumerate(chunks, start=1):
            source_url = chunk.get("source_url") or "Available in App Knowledge Base"
            context_blocks.append(
                f"--- Context Chunk {idx} ---\n"
                f"Document Name: {chunk['document_title']}\n"
                f"Document Date: {chunk.get('document_date') or 'Not specified'}\n"
                f"Page Number: {chunk['page_number']}\n"
                f"Source Link: {source_url}\n"
                f"Department/Category: {chunk.get('department', '')} / {chunk.get('category', '')}\n"
                f"Content:\n{chunk['content']}\n"
            )

        user_prompt = (
            f"User Question:\n{query}\n\n"
            f"Context Chunks:\n{''.join(context_blocks)}"
        )

        model_name = settings.gemini_fallback_llm if use_fallback else settings.gemini_primary_llm
        endpoint = f"{GEMINI_BASE_URL}/{model_name}:generateContent"
        payload = {
            "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": settings.max_output_tokens,
            },
        }

        with httpx.Client(timeout=30.0) as client:
            resp = client.post(endpoint, headers=self.headers, json=payload)
            resp.raise_for_status()
            data = resp.json()

        candidates = data.get("candidates", [])
        if not candidates:
            return ""
        parts = candidates[0].get("content", {}).get("parts", [])
        text = "".join(p.get("text", "") for p in parts if "text" in p)
        return text.strip()

    def ocr_image_bytes(self, image_bytes: bytes, mime_type: str = "image/png") -> str:
        """Extract Marathi & English rules, numbers, dates, and key points from a scanned page."""
        endpoint = f"{GEMINI_BASE_URL}/{settings.gemini_primary_llm}:generateContent"
        b64_data = base64.b64encode(image_bytes).decode("ascii")
        payload = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": (
                                "Read this Maharashtra Government document page and list all rules, "
                                "headings, dates, numbers, tables, and key points clearly in Marathi and English."
                            )
                        },
                        {"inlineData": {"mimeType": mime_type, "data": b64_data}},
                    ]
                }
            ],
            "generationConfig": {"temperature": 0.0, "maxOutputTokens": 2048},
        }

        with httpx.Client(timeout=45.0) as client:
            for attempt in range(6):
                resp = client.post(endpoint, headers=self.headers, json=payload)
                if resp.status_code == 429 and attempt < 5:
                    retry_after = resp.headers.get("retry-after")
                    wait_sec = int(retry_after) if retry_after and retry_after.isdigit() else 15 * (attempt + 1)
                    time.sleep(min(wait_sec, 65))
                    continue
                resp.raise_for_status()
                data = resp.json()
                candidates = data.get("candidates", [])
                if not candidates:
                    return ""
                parts = candidates[0].get("content", {}).get("parts", [])
                return "".join(p.get("text", "") for p in parts if "text" in p).strip()
        return ""


gemini_service = GeminiService()
