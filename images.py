import base64, io
from PIL import Image


def check_image(value: str) -> str:
    """Reject data URIs whose bytes are not really a JPEG, PNG or WebP."""
    try:
        img = Image.open(io.BytesIO(base64.b64decode(value.split(",", 1)[1], validate=True)))
        assert img.format in ("JPEG", "PNG", "WEBP") and img.width * img.height <= 40_000_000
        img.verify()
    except Exception:
        raise ValueError("Not a valid JPEG, PNG or WebP image")
    return value
