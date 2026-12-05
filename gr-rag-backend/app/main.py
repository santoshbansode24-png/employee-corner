from fastapi import FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.config import settings
from app.services.rag_service import rag_service

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="GR & Rule Finder RAG API",
    description="Cost-effective Hybrid RAG backend for Maharashtra Government GRs & Reference Books",
    version="1.0.0",
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def verify_admin(x_admin_key: str | None) -> None:
    if not x_admin_key or x_admin_key != settings.admin_api_key:
        raise HTTPException(status_code=403, detail="Invalid or missing X-Admin-Key")


class QueryRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=500)
    only_verified: bool = False
    document_id: str | None = None


class SubmitUrlRequest(BaseModel):
    url: str = Field(..., min_length=10, max_length=1000)
    title: str | None = Field(default=None, max_length=240)
    department: str = Field(default="General Administration", max_length=120)
    category: str = Field(default="GR", max_length=80)


class CrawlCategoryRequest(BaseModel):
    category_url: str = Field(..., min_length=10, max_length=1000)
    department: str = Field(default="General Administration", max_length=120)
    category: str = Field(default="GR", max_length=80)
    max_links: int = Field(default=15, ge=1, le=50)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "gr-rule-finder-rag"}


@app.get("/api/v1/documents")
def list_documents() -> dict[str, list]:
    return {"documents": rag_service.list_documents(limit=30)}


@app.post("/api/v1/query")
@limiter.limit(settings.rate_limit_query)
def query_knowledge_base(request: Request, payload: QueryRequest) -> dict:
    try:
        return rag_service.answer_query(
            payload.query,
            only_verified=payload.only_verified,
            document_id=payload.document_id,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/v1/user/submit-url")
@limiter.limit(settings.rate_limit_upload)
async def user_submit_url(request: Request, payload: SubmitUrlRequest) -> dict:
    try:
        return await rag_service.index_from_url(
            url=payload.url,
            title=payload.title,
            department=payload.department,
            category=payload.category,
            is_admin=False,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/v1/user/upload-pdf")
@limiter.limit(settings.rate_limit_upload)
async def user_upload_pdf(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form(...),
    source_url: str | None = Form(default=None),
    department: str = Form("General Administration"),
    category: str = Form("GR"),
) -> dict:
    pdf_bytes = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(pdf_bytes) > max_bytes:
        raise HTTPException(status_code=400, detail=f"File exceeds {settings.max_upload_mb} MB limit.")
    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid PDF.")

    try:
        return await run_in_threadpool(
            rag_service.index_pdf_bytes,
            pdf_bytes=pdf_bytes,
            title=title,
            source_url=source_url,
            department=department,
            category=category,
            is_verified=False,
            max_pages=settings.max_user_pdf_pages,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/v1/admin/upload-pdf")
async def admin_upload_pdf(
    x_admin_key: str | None = Header(default=None),
    file: UploadFile = File(...),
    title: str = Form(...),
    source_url: str | None = Form(default=None),
    department: str = Form("General Administration"),
    category: str = Form("GR"),
    document_date: str | None = Form(default=None),
) -> dict:
    verify_admin(x_admin_key)
    pdf_bytes = await file.read()
    if not pdf_bytes.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a valid PDF.")

    return await run_in_threadpool(
        rag_service.index_pdf_bytes,
        pdf_bytes=pdf_bytes,
        title=title,
        source_url=source_url,
        department=department,
        category=category,
        document_date=document_date,
        is_verified=True,
        max_pages=None,
    )


@app.post("/api/v1/admin/crawl-category")
async def admin_crawl_category(
    payload: CrawlCategoryRequest,
    x_admin_key: str | None = Header(default=None),
) -> dict:
    verify_admin(x_admin_key)
    return await rag_service.crawl_and_index_category(
        category_url=payload.category_url,
        department=payload.department,
        category=payload.category,
        max_links=payload.max_links,
    )
