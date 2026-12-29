import hashlib, hmac, os, secrets, time
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
import db
from db import query

router = APIRouter(prefix="/api/auth")
digest = lambda t: hashlib.sha256(t.encode()).hexdigest()
scrypt = lambda pw, salt: hashlib.scrypt(pw.encode(), salt=salt, n=2**14, r=8, p=1)


class Login(BaseModel):
    email: str = Field(pattern=r"^\s*[^@\s]+@[^@\s]+\.[^@\s]+\s*$", max_length=120)
    password: str = Field(min_length=8, max_length=100)


class Register(Login):
    name: str = Field(min_length=1, max_length=60)


class Profile(BaseModel):
    name: str = Field(min_length=1, max_length=60)


def current_user(authorization: str = Header("")):
    token = authorization.removeprefix("Bearer ")
    rows = query("SELECT u.id,u.name,u.email FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>?", (digest(token), time.time()))
    if not rows:
        raise HTTPException(401, "Please log in first")
    return rows[0]


def session(user_id: int):
    token = secrets.token_urlsafe(32)
    query("INSERT INTO sessions VALUES(?,?,?)", (digest(token), user_id, time.time() + 30 * 86400))
    return {"token": token}


@router.post("/register", status_code=201)
def register(r: Register):
    salt = secrets.token_bytes(16)
    try:
        uid = query("INSERT INTO users(name,email,salt,hash) VALUES(?,?,?,?) RETURNING id", (r.name, r.email.strip().lower(), salt, scrypt(r.password, salt)))[0]["id"]
    except db.duplicate:
        raise HTTPException(409, "This email is already registered")
    return session(uid)


@router.post("/login")
def login(r: Login):
    rows = query("SELECT * FROM users WHERE email=?", (r.email.strip().lower(),))
    if not rows or not hmac.compare_digest(rows[0]["hash"], scrypt(r.password, rows[0]["salt"])):
        raise HTTPException(401, "Wrong email or password")
    return session(rows[0]["id"])


@router.post("/logout", status_code=204)
def logout(authorization: str = Header("")):
    query("DELETE FROM sessions WHERE token=?", (digest(authorization.removeprefix("Bearer ")),))


@router.get("/me")
def me(user=Depends(current_user)):
    return user


@router.patch("/me")
def update(p: Profile, user=Depends(current_user)):
    query("UPDATE users SET name=? WHERE id=?", (p.name, user["id"]))
    return {**user, "name": p.name}


@router.delete("/me", status_code=204)
def delete(user=Depends(current_user)):
    if os.getenv("S3_BUCKET"):
        from storage import S3
        S3().delete_all(user["id"])
    query("DELETE FROM garments WHERE id IN (SELECT garment_id FROM owners WHERE user_id=?)", (user["id"],))
    query("DELETE FROM owners WHERE user_id=?", (user["id"],))
    for table, col in (("sessions", "user_id"), ("user_favorites", "user_id"), ("users", "id")):
        query(f"DELETE FROM {table} WHERE {col}=?", (user["id"],))
