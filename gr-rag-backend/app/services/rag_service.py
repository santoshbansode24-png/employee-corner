import re
from datetime import date, datetime, timedelta, timezone
from typing import Any

from supabase import Client, create_client

from app.config import settings
from app.services.gemini_service import gemini_service
from app.services.pdf_service import (
    compress_pdf_bytes,
    convert_google_drive_url,
    crawl_pdf_links,
    extract_pages_from_pdf,
    extract_webpage_text_and_pdfs,
    fetch_url_content,
    is_official_gov_url,
)
from app.utils.text_utils import (
    chunk_text,
    normalize_digits_and_whitespace,
    normalize_query,
    normalize_url,
    sha256_bytes,
)

NOT_FOUND_REPLY = "क्षमस्व, उपलब्ध दस्तऐवजांमध्ये या विषयाची माहिती आढळली नाही."


class RagService:
    BUCKET_NAME = "gr-pdfs"

    def __init__(self) -> None:
        self.supabase: Client = create_client(settings.supabase_url, settings.supabase_service_role_key)

    def _upload_pdf_to_storage(self, sha_hash: str, pdf_bytes: bytes) -> str | None:
        """Compress and upload PDF once to Supabase Storage (1 GB free) for 1-click download."""
        path = f"{sha_hash}.pdf"
        try:
            try:
                self.supabase.storage.create_bucket(self.BUCKET_NAME, options={"public": True})
            except Exception:
                pass  # Bucket already exists

            optimized_bytes = compress_pdf_bytes(pdf_bytes)
            self.supabase.storage.from_(self.BUCKET_NAME).upload(
                path=path,
                file=optimized_bytes,
                file_options={"content-type": "application/pdf", "upsert": "true"},
            )
            return self.supabase.storage.from_(self.BUCKET_NAME).get_public_url(path)
        except Exception:
            return None

    def _find_existing_document(self, sha_hash: str, source_url: str | None) -> dict[str, Any] | None:
        by_hash = (
            self.supabase.table("documents")
            .select("id,title,source_url,page_count,is_verified")
            .eq("sha256_hash", sha_hash)
            .limit(1)
            .execute()
        )
        if by_hash.data:
            return by_hash.data[0]

        if source_url:
            by_url = (
                self.supabase.table("documents")
                .select("id,title,source_url,page_count,is_verified")
                .eq("source_url", source_url)
                .limit(1)
                .execute()
            )
            if by_url.data:
                return by_url.data[0]
        return None

    @staticmethod
    def _infer_document_date(title: str, explicit_date: str | None = None) -> str | None:
        if explicit_date:
            return explicit_date
        # Infer year from title or GR code (e.g. 2024, 2025, 2026) when explicit date is omitted
        match = re.search(r"\b(19\d{2}|20[0-3]\d)\b", title)
        if match:
            return f"{match.group(1)}-01-01"
        return None

    def index_pdf_bytes(
        self,
        pdf_bytes: bytes,
        title: str,
        source_url: str | None = None,
        department: str = "General Administration",
        category: str = "GR",
        document_date: str | None = None,
        is_verified: bool = False,
        max_pages: int | None = None,
    ) -> dict[str, Any]:
        clean_url = normalize_url(source_url) if source_url else None
        sha_hash = sha256_bytes(pdf_bytes)

        existing = self._find_existing_document(sha_hash, clean_url)
        if existing:
            if not existing.get("source_url"):
                stored_url = clean_url or self._upload_pdf_to_storage(sha_hash, pdf_bytes)
                if stored_url:
                    self.supabase.table("documents").update({"source_url": stored_url}).eq("id", existing["id"]).execute()
                    existing["source_url"] = stored_url
            return {
                "status": "deduplicated",
                "message": "Document already indexed in knowledge base (0 embedding tokens used).",
                "document": existing,
            }

        pages, total_pages, any_ocr = extract_pages_from_pdf(pdf_bytes, max_pages=max_pages)
        if not pages:
            raise ValueError("No readable text could be extracted from the PDF.")

        chunk_records: list[dict[str, Any]] = []
        for page in pages:
            page_chunks = chunk_text(page.text, chunk_tokens=650, overlap_tokens=100)
            for c_idx, content in enumerate(page_chunks):
                chunk_records.append(
                    {
                        "page_number": page.page_number,
                        "chunk_index": c_idx,
                        "content": content,
                    }
                )

        embeddings = gemini_service.embed_texts(
            [c["content"] for c in chunk_records],
            task_type="RETRIEVAL_DOCUMENT",
        )

        # Ensure every PDF has a 1-click downloadable link (use Supabase Storage if no URL provided)
        stored_url = clean_url or self._upload_pdf_to_storage(sha_hash, pdf_bytes)
        resolved_date = self._infer_document_date(title, document_date)

        doc_insert = (
            self.supabase.table("documents")
            .insert(
                {
                    "sha256_hash": sha_hash,
                    "title": title.strip()[:240],
                    "source_url": stored_url,
                    "department": department,
                    "category": category,
                    "document_date": resolved_date,
                    "is_verified": is_verified,
                    "ocr_used": any_ocr,
                    "page_count": total_pages,
                    "upload_date": date.today().isoformat(),
                }
            )
            .execute()
        )
        doc_row = doc_insert.data[0]
        doc_id = doc_row["id"]

        rows_to_insert = [
            {
                "document_id": doc_id,
                "page_number": rec["page_number"],
                "chunk_index": rec["chunk_index"],
                "content": rec["content"],
                "embedding": emb,
            }
            for rec, emb in zip(chunk_records, embeddings)
        ]

        # Insert in batches of 100
        for i in range(0, len(rows_to_insert), 100):
            self.supabase.table("document_chunks").insert(rows_to_insert[i : i + 100]).execute()

        return {
            "status": "indexed",
            "message": f"Indexed {len(rows_to_insert)} chunks across {total_pages} pages.",
            "document": doc_row,
            "chunks_created": len(rows_to_insert),
        }

    def index_webpage_text(
        self,
        text: str,
        title: str,
        source_url: str,
        department: str = "General Administration",
        category: str = "Webpage",
        is_verified: bool = False,
    ) -> dict[str, Any]:
        clean_url = normalize_url(source_url)
        sha_hash = sha256_bytes(text.encode("utf-8"))
        existing = self._find_existing_document(sha_hash, clean_url)
        if existing:
            return {
                "status": "deduplicated",
                "message": "Webpage already indexed in knowledge base (0 embedding tokens used).",
                "document": existing,
            }

        chunks = chunk_text(text, chunk_tokens=650, overlap_tokens=100)
        if not chunks:
            raise ValueError("No readable text found on this webpage.")

        embeddings = gemini_service.embed_texts(chunks, task_type="RETRIEVAL_DOCUMENT")
        doc_insert = (
            self.supabase.table("documents")
            .insert(
                {
                    "sha256_hash": sha_hash,
                    "title": title.strip()[:240],
                    "source_url": clean_url,
                    "department": department,
                    "category": category,
                    "is_verified": is_verified,
                    "ocr_used": False,
                    "page_count": 1,
                    "upload_date": date.today().isoformat(),
                }
            )
            .execute()
        )
        doc_row = doc_insert.data[0]
        doc_id = doc_row["id"]

        rows_to_insert = [
            {
                "document_id": doc_id,
                "page_number": 1,
                "chunk_index": idx,
                "content": content,
                "embedding": emb,
            }
            for idx, (content, emb) in enumerate(zip(chunks, embeddings))
        ]
        for i in range(0, len(rows_to_insert), 100):
            self.supabase.table("document_chunks").insert(rows_to_insert[i : i + 100]).execute()

        return {
            "status": "indexed",
            "message": f"Indexed webpage ({len(rows_to_insert)} chunks).",
            "document": doc_row,
            "chunks_created": len(rows_to_insert),
        }

    async def index_from_url(
        self,
        url: str,
        title: str | None = None,
        department: str = "General Administration",
        category: str = "GR",
        document_date: str | None = None,
        is_admin: bool = False,
    ) -> dict[str, Any]:
        clean_url = normalize_url(url)
        # Fast URL deduplication before downloading
        existing = (
            self.supabase.table("documents")
            .select("id,title,source_url,page_count,is_verified")
            .eq("source_url", clean_url)
            .limit(1)
            .execute()
        )
        if existing.data:
            return {
                "status": "deduplicated",
                "message": "URL already indexed in knowledge base.",
                "document": existing.data[0],
            }

        kind, content_bytes, final_url = await fetch_url_content(clean_url)
        verified = is_admin or is_official_gov_url(clean_url)
        max_pages = None if is_admin else settings.max_user_pdf_pages

        from fastapi.concurrency import run_in_threadpool

        if kind == "pdf":
            inferred_title = title or clean_url.rsplit("/", 1)[-1].replace(".pdf", "") or "GR PDF Document"
            return await run_in_threadpool(
                self.index_pdf_bytes,
                pdf_bytes=content_bytes,
                title=inferred_title,
                source_url=clean_url,
                department=department,
                category=category,
                document_date=document_date,
                is_verified=verified,
                max_pages=max_pages,
            )

        # HTML webpage: index linked PDFs if present, otherwise index the webpage text
        page_title, page_text, pdf_links = extract_webpage_text_and_pdfs(content_bytes, final_url, max_pdfs=5)
        if pdf_links:
            indexed_count = 0
            dedup_count = 0
            for item in pdf_links:
                try:
                    sub_kind, sub_bytes, _ = await fetch_url_content(item["url"])
                    if sub_kind == "pdf":
                        res = await run_in_threadpool(
                            self.index_pdf_bytes,
                            pdf_bytes=sub_bytes,
                            title=item["title"],
                            source_url=item["url"],
                            department=department,
                            category=category,
                            is_verified=is_admin or is_official_gov_url(item["url"]),
                            max_pages=max_pages,
                        )
                        if res["status"] == "indexed":
                            indexed_count += 1
                        else:
                            dedup_count += 1
                except Exception:
                    continue
            if indexed_count > 0 or dedup_count > 0:
                return {
                    "status": "indexed",
                    "message": f"Found {len(pdf_links)} PDF(s) on webpage: {indexed_count} newly indexed, {dedup_count} already in library.",
                }

        if not page_text or len(page_text) < 60:
            raise ValueError("No readable PDF or text content found at this website URL.")

        return await run_in_threadpool(
            self.index_webpage_text,
            text=page_text,
            title=title or page_title,
            source_url=clean_url,
            department=department,
            category="Website",
            is_verified=verified,
        )

    async def crawl_and_index_category(
        self,
        category_url: str,
        department: str = "General Administration",
        category: str = "GR",
        max_links: int = 15,
    ) -> dict[str, Any]:
        links = await crawl_pdf_links(category_url, max_links=max_links)
        results: list[dict[str, Any]] = []
        for item in links:
            try:
                res = await self.index_from_url(
                    url=item["url"],
                    title=item["title"],
                    department=department,
                    category=category,
                    is_admin=True,
                )
                results.append({"url": item["url"], "status": res["status"]})
            except Exception as exc:
                results.append({"url": item["url"], "status": "error", "error": str(exc)})
        return {"discovered": len(links), "results": results}

    def answer_query(
        self,
        raw_query: str,
        only_verified: bool = False,
        document_id: str | None = None,
    ) -> dict[str, Any]:
        clean_query = normalize_digits_and_whitespace(raw_query)
        norm_key = normalize_query(clean_query)

        # 1. Exact & semantic query_cache check (only for global queries, 0 LLM tokens)
        if not document_id:
            exact_cache = (
                self.supabase.table("query_cache")
                .select("id,answer,citations,hit_count,expires_at")
                .eq("normalized_query", norm_key)
                .limit(1)
                .execute()
            )
            if exact_cache.data:
                row = exact_cache.data[0]
                if row["expires_at"] > datetime.now(timezone.utc).isoformat():
                    self.supabase.table("query_cache").update({"hit_count": row["hit_count"] + 1}).eq("id", row["id"]).execute()
                    return {
                        "answer": row["answer"],
                        "citations": row["citations"],
                        "cached": True,
                        "cache_type": "exact",
                    }

        query_embedding = gemini_service.embed_query(clean_query)
        if not document_id:
            sem_cache = self.supabase.rpc(
                "match_query_cache",
                {
                    "query_embedding": query_embedding,
                    "similarity_threshold": settings.cache_similarity_threshold,
                },
            ).execute()
            if sem_cache.data:
                row = sem_cache.data[0]
                return {
                    "answer": row["answer"],
                    "citations": row["citations"],
                    "cached": True,
                    "cache_type": "semantic",
                }

        # 3. Hybrid Search (Vector + 'simple' FTS via RRF, strictly Top 3-4 chunks)
        rpc_params: dict[str, Any] = {
            "query_text": clean_query,
            "query_embedding": query_embedding,
            "match_count": settings.max_context_chunks,
            "only_verified": only_verified,
        }
        if document_id:
            rpc_params["filter_document_id"] = document_id

        chunks_res = self.supabase.rpc("hybrid_search_chunks", rpc_params).execute()
        chunks = chunks_res.data or []

        if not chunks:
            return {
                "answer": NOT_FOUND_REPLY,
                "citations": [],
                "cached": False,
                "cache_type": None,
            }

        # 4. Grounded Generation (gemini-3.5-flash-lite)
        answer = gemini_service.generate_grounded_answer(clean_query, chunks)
        citations = []
        for c in chunks:
            raw_url = c.get("source_url") or ""
            citations.append(
                {
                    "document_title": c["document_title"],
                    "page_number": c["page_number"],
                    "source_url": raw_url,
                    "download_url": convert_google_drive_url(raw_url) if raw_url else "",
                    "document_date": c.get("document_date"),
                    "department": c.get("department"),
                    "category": c.get("category"),
                }
            )

        # Deduplicate citations by (title, page_number)
        unique_citations: list[dict[str, Any]] = []
        seen_keys: set[tuple[str, int]] = set()
        for cit in citations:
            key = (cit["document_title"], cit["page_number"])
            if key not in seen_keys:
                seen_keys.add(key)
                unique_citations.append(cit)

        # 5. Save to query_cache (30-day TTL, global queries only)
        if not document_id and NOT_FOUND_REPLY not in answer:
            expires_at = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
            self.supabase.table("query_cache").upsert(
                {
                    "normalized_query": norm_key,
                    "query_embedding": query_embedding,
                    "answer": answer,
                    "citations": unique_citations,
                    "expires_at": expires_at,
                },
                on_conflict="normalized_query",
            ).execute()

        return {
            "answer": answer,
            "citations": unique_citations,
            "cached": False,
            "cache_type": None,
        }

    def list_documents(self, limit: int = 50) -> list[dict[str, Any]]:
        res = (
            self.supabase.table("documents")
            .select("id,title,source_url,department,category,is_verified,page_count,upload_date")
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        docs = res.data or []
        for doc in docs:
            raw_url = doc.get("source_url") or ""
            doc["download_url"] = convert_google_drive_url(raw_url) if raw_url else ""
        return docs


rag_service = RagService()
