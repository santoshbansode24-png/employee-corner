import io
import ipaddress
import re
import socket
from dataclasses import dataclass
from urllib.parse import parse_qs, urljoin, urlparse

import fitz  # PyMuPDF
import httpx
import pytesseract
from bs4 import BeautifulSoup
from PIL import Image

from app.config import settings
from app.services.gemini_service import gemini_service
from app.utils.text_utils import needs_ocr_for_page, normalize_digits_and_whitespace

OFFICIAL_GOV_SUFFIXES = (".gov.in", ".maharashtra.gov.in", ".nic.in")


@dataclass
class ExtractedPage:
    page_number: int
    text: str
    ocr_used: bool


def is_official_gov_url(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return any(host.endswith(suffix) for suffix in OFFICIAL_GOV_SUFFIXES)


def validate_safe_external_url(url: str) -> None:
    """Block SSRF against localhost/private/link-local IPs and require HTTPS."""
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("Only valid https:// URLs are permitted.")

    try:
        infos = socket.getaddrinfo(parsed.hostname, None)
    except socket.gaierror as exc:
        raise ValueError(f"Could not resolve host: {parsed.hostname}") from exc

    for info in infos:
        ip_str = info[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_reserved
            or ip_obj.is_multicast
        ):
            raise ValueError("Access to internal or private network addresses is blocked.")


def convert_google_drive_url(url: str) -> str:
    """Convert Google Drive view/open links into direct file download URLs."""
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    if "drive.google.com" not in host:
        return url

    # Pattern 1: https://drive.google.com/file/d/<FILE_ID>/view
    match = re.search(r"/file/d/([a-zA-Z0-9_-]+)", parsed.path)
    if match:
        file_id = match.group(1)
        return f"https://drive.google.com/uc?export=download&id={file_id}"

    # Pattern 2: https://drive.google.com/open?id=<FILE_ID>
    qs = parse_qs(parsed.query)
    if "id" in qs and qs["id"]:
        return f"https://drive.google.com/uc?export=download&id={qs['id'][0]}"

    return url


async def fetch_url_content(url: str) -> tuple[str, bytes, str]:
    """
    Fetch a PDF, Google Drive file, or HTML webpage safely.
    Returns (kind: 'pdf' | 'html', raw_bytes, final_url).
    """
    target_url = convert_google_drive_url(url)
    validate_safe_external_url(target_url)
    max_bytes = settings.max_upload_mb * 1024 * 1024

    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        resp = await client.get(target_url)
        resp.raise_for_status()

        content = resp.content
        if len(content) > max_bytes:
            raise ValueError(f"Content exceeds maximum allowed size of {settings.max_upload_mb} MB.")

        content_type = (resp.headers.get("content-type") or "").lower()
        if content.startswith(b"%PDF-") or "application/pdf" in content_type:
            return "pdf", content, str(resp.url)

        if "text/html" in content_type or b"<html" in content[:500].lower():
            return "html", content, str(resp.url)

        raise ValueError("URL did not return a PDF document or readable HTML webpage.")


def extract_webpage_text_and_pdfs(html_bytes: bytes, base_url: str, max_pdfs: int = 5) -> tuple[str, str, list[dict[str, str]]]:
    """Extract page title, readable text, and any linked PDF URLs from an HTML webpage."""
    soup = BeautifulSoup(html_bytes.decode("utf-8", errors="ignore"), "html.parser")
    page_title = (soup.title.string.strip() if soup.title and soup.title.string else "") or base_url

    pdf_links: list[dict[str, str]] = []
    seen: set[str] = set()
    for anchor in soup.find_all("a", href=True):
        href = anchor["href"].strip()
        abs_url = urljoin(base_url, href)
        if ".pdf" not in abs_url.lower() or abs_url in seen:
            continue
        seen.add(abs_url)
        link_title = anchor.get_text(" ", strip=True) or abs_url.rsplit("/", 1)[-1]
        pdf_links.append({"title": link_title[:240], "url": abs_url})
        if len(pdf_links) >= max_pdfs:
            break

    for tag in soup(["script", "style", "noscript", "header", "footer", "nav"]):
        tag.decompose()
    text = normalize_digits_and_whitespace(soup.get_text("\n", strip=True))
    return page_title[:240], text, pdf_links


async def download_pdf_bytes(url: str) -> bytes:
    kind, content, _ = await fetch_url_content(url)
    if kind != "pdf":
        raise ValueError("Downloaded file is not a valid PDF document.")
    return content


async def crawl_pdf_links(category_url: str, max_links: int = 25) -> list[dict[str, str]]:
    """Targeted BeautifulSoup4 + httpx link crawler for official GR category pages."""
    validate_safe_external_url(category_url)
    async with httpx.AsyncClient(timeout=25.0, follow_redirects=True) as client:
        resp = await client.get(category_url)
        resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "html.parser")
    results: list[dict[str, str]] = []
    seen: set[str] = set()

    for anchor in soup.find_all("a", href=True):
        href = anchor["href"].strip()
        abs_url = urljoin(category_url, href)
        if ".pdf" not in abs_url.lower() or abs_url in seen:
            continue
        seen.add(abs_url)
        title = anchor.get_text(" ", strip=True) or abs_url.rsplit("/", 1)[-1]
        results.append({"title": title[:240], "url": abs_url})
        if len(results) >= max_links:
            break

    return results


def extract_pages_from_pdf(pdf_bytes: bytes, max_pages: int | None = None) -> tuple[list[ExtractedPage], int, bool]:
    """
    Page-by-page extraction with PyMuPDF and lightweight local Tesseract (mar+eng) fallback.
    """
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    total_pages = len(doc)
    if max_pages and total_pages > max_pages:
        raise ValueError(f"PDF has {total_pages} pages, exceeding user limit of {max_pages} pages.")

    pages: list[ExtractedPage] = []
    any_ocr = False

    for idx in range(total_pages):
        page = doc[idx]
        raw_text = page.get_text("text") or ""
        ocr_used = False

        if needs_ocr_for_page(raw_text):
            pix = page.get_pixmap(dpi=180)
            png_bytes = pix.tobytes("png")
            ocr_text = ""
            try:
                img = Image.open(io.BytesIO(png_bytes))
                ocr_text = pytesseract.image_to_string(img, lang="mar+eng")
            except Exception:
                ocr_text = ""

            if len(ocr_text.strip()) < 20:
                try:
                    ocr_text = gemini_service.ocr_image_bytes(png_bytes)
                except Exception:
                    ocr_text = ""

            if len(ocr_text.strip()) > len(raw_text.strip()):
                raw_text = ocr_text
                ocr_used = True
                any_ocr = True

        cleaned = normalize_digits_and_whitespace(raw_text)
        if cleaned:
            pages.append(ExtractedPage(page_number=idx + 1, text=cleaned, ocr_used=ocr_used))

    doc.close()
    return pages, total_pages, any_ocr


def compress_pdf_bytes(pdf_bytes: bytes) -> bytes:
    """Losslessly compress PDF streams and remove unused objects to save storage."""
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        compressed = doc.tobytes(garbage=4, deflate=True)
        doc.close()
        return compressed if 0 < len(compressed) < len(pdf_bytes) else pdf_bytes
    except Exception:
        return pdf_bytes
