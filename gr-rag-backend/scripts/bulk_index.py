"""
Admin Bulk Indexer for Pre-Loading Core Maharashtra Rulebooks & Circulars.

Usage:
1. Put your PDFs in `gr-rag-backend/seed_pdfs/` matching filenames in `scripts/core_rules.json`
   (or fill `source_url` in `core_rules.json` with official .gov.in / Drive PDF links).
2. Run against your live Railway (or local) FastAPI backend:
   python scripts/bulk_index.py --api-url https://valiant-exploration-production-4d7605bd.up.railway.app --admin-key employeecorner-admin-2026
"""

import argparse
import json
from pathlib import Path

import httpx


def main() -> None:
    parser = argparse.ArgumentParser(description="Bulk index core rulebook PDFs via Admin API")
    parser.add_argument("--api-url", default="http://localhost:8000", help="FastAPI backend base URL")
    parser.add_argument("--admin-key", required=True, help="ADMIN_API_KEY value")
    parser.add_argument("--manifest", default="scripts/core_rules.json", help="Path to JSON manifest")
    parser.add_argument("--pdf-dir", default="seed_pdfs", help="Directory containing local PDF files")
    args = parser.parse_args()

    api_url = args.api_url.rstrip("/")
    manifest_path = Path(args.manifest)
    pdf_dir = Path(args.pdf_dir)

    items = json.loads(manifest_path.read_text(encoding="utf-8"))
    headers = {"X-Admin-Key": args.admin_key}

    with httpx.Client(timeout=180.0) as client:
        for idx, item in enumerate(items, start=1):
            title = item["title"]
            local_file = pdf_dir / item.get("file", "")
            source_url = (item.get("source_url") or "").strip()

            if local_file.is_file():
                print(f"[{idx}/{len(items)}] Uploading local PDF: {local_file.name} ...")
                with local_file.open("rb") as f:
                    resp = client.post(
                        f"{api_url}/api/v1/admin/upload-pdf",
                        headers=headers,
                        files={"file": (local_file.name, f, "application/pdf")},
                        data={
                            "title": title,
                            "source_url": source_url,
                            "department": item.get("department", "General Administration"),
                            "category": item.get("category", "Rulebook"),
                            "document_date": item.get("document_date", ""),
                        },
                    )
                print(" ->", resp.status_code, resp.text[:200])
            elif source_url:
                print(f"[{idx}/{len(items)}] Indexing URL: {source_url} ...")
                resp = client.post(
                    f"{api_url}/api/v1/user/submit-url",
                    json={
                        "url": source_url,
                        "title": title,
                        "department": item.get("department", "General Administration"),
                        "category": item.get("category", "Rulebook"),
                    },
                )
                print(" ->", resp.status_code, resp.text[:200])
            else:
                print(f"[{idx}/{len(items)}] SKIPPED (place {local_file} or add source_url): {title}")


if __name__ == "__main__":
    main()
