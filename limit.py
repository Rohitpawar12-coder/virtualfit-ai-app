import time
from collections import defaultdict
from fastapi import Request
from fastapi.responses import JSONResponse

LIMITS = {"/api/auth/login": 10, "/api/auth/register": 5, "/api/tryon": 5, "/api/auth/forgot": 3, "/api/auth/reset": 5}  # POSTs per minute per IP
hits = defaultdict(list)


async def rate_limit(request: Request, call_next):
    path = request.url.path
    if request.method == "POST" and path in LIMITS:
        key = (request.client.host if request.client else "?", path)
        now = time.time()
        hits[key] = [t for t in hits[key] if now - t < 60]
        if len(hits[key]) >= LIMITS[path]:
            return JSONResponse({"detail": "Too many attempts. Wait a minute."}, 429)
        hits[key].append(now)
    return await call_next(request)
