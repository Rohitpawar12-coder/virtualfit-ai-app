"""Try-on model adapters. To add a model, write a class with submit() and status()."""
import asyncio
import base64
import os
import tempfile
import uuid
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


class HuggingFace:
    """Free IDM-VTON Space. Non-commercial use only, tops only, daily GPU quota."""

    space = "yisol/IDM-VTON"
    jobs: dict = {}  # in memory: run a single server instance
    results: dict = {}

    def _submit(self, person: str, garment: str):
        from gradio_client import Client, handle_file

        paths = []
        for uri in (person, garment):
            head, data = uri.split(",", 1)
            with tempfile.NamedTemporaryFile(suffix="." + head[11:].split(";")[0], delete=False) as f:
                f.write(base64.b64decode(data))
                paths.append(f.name)
        client = Client(self.space, token=os.environ["HF_TOKEN"])
        job = client.submit(
            dict={"background": handle_file(paths[0]), "layers": [], "composite": None},
            garm_img=handle_file(paths[1]), garment_des="a top", is_checked=True,
            is_checked_crop=True, denoise_steps=30, seed=42, api_name="/tryon",
        )
        return job, paths

    async def submit(self, person: str, garment: str, category: str) -> str:
        if category not in ("auto", "tops"):
            raise HTTPException(400, "The free model supports tops only. Choose tops.")
        try:
            job = await asyncio.to_thread(self._submit, person, garment)
        except Exception as e:
            raise HTTPException(502, f"Free try-on service is unavailable: {str(e)[:200]}")
        job_id = uuid.uuid4().hex
        self.jobs[job_id] = job
        return job_id

    async def status(self, job_id: str) -> dict:
        if job_id in self.jobs:
            job, paths = self.jobs[job_id]
            if not job.done():
                return {"status": "processing", "image": None, "error": None}
            del self.jobs[job_id]
            for p in paths:
                os.remove(p)
            try:
                out = job.result()[0]
                path = out["path"] if isinstance(out, dict) else out
                with open(path, "rb") as f:
                    self.results[job_id] = f.read()
                os.remove(path)
            except Exception as e:
                return {"status": "failed", "image": None, "error": {"message": str(e)[:300]}}
        if job_id not in self.results:
            raise HTTPException(404, "Job not found. Try again.")
        while len(self.results) > 20:
            del self.results[next(iter(self.results))]
        base = os.getenv("RENDER_EXTERNAL_URL") or os.getenv("PUBLIC_URL", "http://localhost:8000")
        return {"status": "completed", "image": f"{base}/api/result/{job_id}", "error": None}


model = HuggingFace() if os.getenv("HF_TOKEN") else Fashn()
