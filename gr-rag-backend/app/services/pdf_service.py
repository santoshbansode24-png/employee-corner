import io
import ipaddress
import socket
from dataclasses import dataclass
from urllib.parse import urljoin, urlparse

import fitz  # PyMuPDF
import httpx
import pytesseract
from bs4 import BeautifulSoup
from PIL import Image

from app.config import settings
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


async def download_pdf_bytes(url: str) -> bytes:
    validate_safe_external_url(url)
    max_bytes = settings.max_upload_mb * 1024 * 1024

    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        resp = await client.get(url)
        resp.raise_for_status()

        content = resp.content
        if len(content) > max_bytes:
            raise ValueError(f"PDF exceeds maximum allowed size of {settings.max_upload_mb} MB.")
        if not content.startswith(b"%PDF-"):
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
            try:
                pix = page.get_pixmap(dpi=220)
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr_text = pytesseract.image_to_string(img, lang="mar+eng")
                if len(ocr_text.strip()) > len(raw_text.strip()):
                    raw_text = ocr_text
                    ocr_used = True
                    any_ocr = True
            except Exception:
                # Keep extracted text if Tesseract binary/traineddata is unavailable on host
                pass

        cleaned = normalize_digits_and_whitespace(raw_text)
        if cleaned:
            pages.append(ExtractedPage(page_number=idx + 1, text=cleaned, ocr_used=ocr_used))

    doc.close()
    return pages, total_pages, any_ocr
