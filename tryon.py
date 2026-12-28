"""Try-on model adapters. To add a model, write a class with submit() and status()."""
import os
import httpx
from fastapi import HTTPException


class Fashn:
    url = "https://api.fashn.ai/v1"

    async def _call(self, method: str, path: str, **kw):
        key = os.getenv("FASHN_API_KEY")
        if not key:
            raise HTTPException(503, "Server has no FASHN_API_KEY. Add it to backend/.env")
        try:
            async with httpx.AsyncClient(timeout=60) as c:
                r = await c.request(method, self.url + path, headers={"Authorization": f"Bearer {key}"}, **kw)
        except httpx.HTTPError:
            raise HTTPException(502, "Could not reach the try-on service")
        if r.is_error:
            raise HTTPException(502, f"Try-on service error {r.status_code}: {r.text[:200]}")
        return r.json()

    async def submit(self, person: str, garment: str, category: str) -> str:
        inputs = {"model_image": person, "garment_image": garment, "category": category}
        data = await self._call("POST", "/run", json={"model_name": "tryon-v1.6", "inputs": inputs})
        return data["id"]

    async def status(self, job_id: str) -> dict:
        d = await self._call("GET", f"/status/{job_id}")
        return {"status": d["status"], "image": (d.get("output") or [None])[0], "error": d.get("error")}


model = Fashn()
