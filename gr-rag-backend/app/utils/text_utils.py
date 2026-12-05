import hashlib
import re
from urllib.parse import urlparse, urlunparse

DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
DEVANAGARI_RANGE_RE = re.compile(r"[\u0900-\u097F]")
ASCII_ALNUM_RE = re.compile(r"[A-Za-z0-9]")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def normalize_url(url: str) -> str:
    parsed = urlparse(url.strip())
    clean = parsed._replace(fragment="")
    return urlunparse(clean)


def normalize_digits_and_whitespace(text: str) -> str:
    normalized = text.translate(DEVANAGARI_DIGITS)
    normalized = re.sub(r"[ \t]+", " ", normalized)
    normalized = re.sub(r"\n{3,}", "\n\n", normalized)
    return normalized.strip()


def normalize_query(query: str) -> str:
    return re.sub(r"\s+", " ", query.translate(DEVANAGARI_DIGITS).strip().lower())


def needs_ocr_for_page(text: str) -> bool:
    """
    Detect scanned pages (< 20 chars) AND legacy-font gibberish pages
    (e.g., KrutiDev/Shree-Lipi extracting ASCII noise instead of Devanagari Unicode).
    """
    stripped = text.strip()
    if len(stripped) < 20:
        return True

    devanagari_count = len(DEVANAGARI_RANGE_RE.findall(stripped))
    ascii_count = len(ASCII_ALNUM_RE.findall(stripped))
    # If page has lots of ASCII symbols/letters (> 120) and zero Devanagari while containing typical legacy-font punctuation
    if devanagari_count == 0 and ascii_count > 80 and any(ch in stripped for ch in ("~", "`", "^", "\\", "{", "}")):
        return True
    return False


def chunk_text(text: str, chunk_tokens: int = 650, overlap_tokens: int = 100) -> list[str]:
    """
    Word/token-approximate semantic chunker (~500-800 tokens with ~100-token overlap).
    """
    words = text.split()
    if not words:
        return []
    if len(words) <= chunk_tokens:
        return [" ".join(words)]

    chunks: list[str] = []
    step = max(1, chunk_tokens - overlap_tokens)
    for start in range(0, len(words), step):
        end = start + chunk_tokens
        chunk = " ".join(words[start:end]).strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(words):
            break
    return chunks
