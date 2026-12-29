from fastapi.testclient import TestClient
from main import app

c = TestClient(app)


def test_catalog_and_favorites(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", str(tmp_path / "t.db"))
    g = {"name": "Tee", "kind": "T-shirts", "gender": "Unisex", "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="}
    r = c.post("/api/auth/register", json={"name": "A", "email": "a@b.co", "password": "secret123"})
    c.headers["Authorization"] = "Bearer " + r.json()["token"]
    gid = c.post("/api/garments", json=g).json()["id"]
    assert c.get("/api/garments").json()[0]["name"] == "Tee"
    assert c.post("/api/favorites", json={"garment_id": gid}).status_code == 201
    assert c.get("/api/favorites").json() == [gid]
    assert c.delete(f"/api/garments/{gid}").status_code == 204
    assert c.get(f"/api/garments/{gid}").status_code == 404


def test_favorites_need_login(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", str(tmp_path / "t.db"))
    assert TestClient(app).get("/api/favorites").status_code == 401


def test_rejects_non_image():
    assert c.post("/api/tryon", json={"person": "x", "garment": "y"}).status_code == 401


def test_wrong_reset_code(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", str(tmp_path / "t.db"))
    r = c.post("/api/auth/reset", json={"email": "a@b.co", "code": "000000", "password": "newsecret1"})
    assert r.status_code == 400
