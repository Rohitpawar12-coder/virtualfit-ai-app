import logging
import os
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Response
from auth import current_user
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from images import check_image
from auth import router as auth_router
from catalog import router
from limit import rate_limit
from reset import router as reset_router
from storage import router as storage_router

load_dotenv()
from tryon import model  # noqa: E402  (reads HF_TOKEN)
MAX = 8_000_000  # characters of base64 per image
app = FastAPI(title="VirtualFit AI")
app.middleware("http")(rate_limit)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("virtualfit")


@app.middleware("http")
async def log_requests(request, call_next):
    response = await call_next(request)
    log.info("%s %s %s", request.method, request.url.path, response.status_code)
    return response


# Browsers only; the phone app does not need CORS. Comma-separated list of origins.
origins = [o for o in os.getenv("CORS_ORIGINS", "").split(",") if o]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)
app.include_router(storage_router)
app.include_router(reset_router)
app.include_router(auth_router)


class TryOn(BaseModel):
    person: str = Field(pattern=r"^data:image/", max_length=MAX)
    garment: str = Field(pattern=r"^data:image/", max_length=MAX)
    category: str = Field("auto", pattern=r"^(auto|tops|bottoms|one-pieces)$")
    _real = field_validator("person", "garment")(check_image)


@app.get("/health")
def health():
    return {"ok": True, "configured": bool(os.getenv("HF_TOKEN") or os.getenv("FASHN_API_KEY"))}


@app.get("/api/result/{job_id}")
def result(job_id: str):
    data = getattr(model, "results", {}).get(job_id)
    if not data:
        raise HTTPException(404, "Result not found")
    return Response(data, media_type="image/png")


@app.post("/api/tryon")
async def create(body: TryOn, user=Depends(current_user)):
    return {"id": await model.submit(body.person, body.garment, body.category)}


@app.get("/api/tryon/{job_id}")
async def status(job_id: str, user=Depends(current_user)):
    if not job_id.replace("-", "").isalnum():
        raise HTTPException(400, "Bad job id")
    return await model.status(job_id)
