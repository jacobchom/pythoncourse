"""Checks and cleans uploads. The file type comes from the bytes, never from the name."""
import io

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image, ImageOps
from pypdf import PdfReader, PdfWriter

MAX_BYTES = 10 * 1024 * 1024
MAX_FILES = 10
MAX_PIXELS = 50_000_000
MAX_PAGES = 100
QUOTA_BYTES = 300 * 1024 * 1024
IMAGE_TYPES = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}
ACCEPT = "image/jpeg,image/png,image/webp,application/pdf"


def clean_upload(upload):
    """Return (ContentFile, content type, extension) with metadata removed."""
    if upload.size > MAX_BYTES:
        raise ValidationError(f"{upload.name} is over 10 MB.")
    data = upload.read()
    try:
        out, content_type, ext = _pdf(data) if data.startswith(b"%PDF-") else _image(data)
    except ValidationError:
        raise
    except Exception as error:  # the parsers raise many types on damaged or hostile files
        raise ValidationError(f"{upload.name} is not a readable JPEG, PNG, WebP or PDF.") from error
    return ContentFile(out), content_type, ext


def _image(data):
    image = Image.open(io.BytesIO(data), formats=list(IMAGE_TYPES))
    kind = image.format
    if image.width * image.height > MAX_PIXELS:
        raise ValidationError("That image is too large. Use one under 50 megapixels.")
    # Copying only the pixels drops EXIF (including GPS), XMP and comments.
    image = ImageOps.exif_transpose(image)
    clean = image.convert("RGBA" if kind != "JPEG" and "A" in image.getbands() else "RGB")
    clean.info = {}
    out = io.BytesIO()
    clean.save(out, kind, **({} if kind == "PNG" else {"quality": 88}))
    return out.getvalue(), IMAGE_TYPES[kind], kind.lower()


def _pdf(data):
    reader = PdfReader(io.BytesIO(data))
    if reader.is_encrypted:
        raise ValidationError("That PDF is password protected. Save an unlocked copy first.")
    if len(reader.pages) > MAX_PAGES:
        raise ValidationError(f"PDFs can have at most {MAX_PAGES} pages.")
    writer = PdfWriter()
    for page in reader.pages:
        for key in ("/AA", "/Metadata"):
            page.pop(key, None)
        for note in page.get("/Annots") or []:
            note = note.get_object()
            if note.get("/Subtype") != "/Widget":
                note.pop("/T", None)  # the annotation author's name
        writer.add_page(page)
    writer.metadata = None
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue(), "application/pdf", "pdf"
