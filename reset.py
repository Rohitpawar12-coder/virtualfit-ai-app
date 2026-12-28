import os, secrets, smtplib, time
from email.message import EmailMessage
from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel, Field
from auth import digest, scrypt
from db import query

router = APIRouter(prefix="/api/auth")


class Forgot(BaseModel):
    email: str = Field(max_length=120)


class Reset(Forgot):
    code: str = Field(max_length=6)
    password: str = Field(min_length=8, max_length=100)


def send(to: str, code: str):
    m = EmailMessage()
    m["From"], m["To"], m["Subject"] = os.environ["SMTP_USER"], to, "Your VirtualFit reset code"
    m.set_content(f"Your code is {code}. It expires in 15 minutes.")
    with smtplib.SMTP_SSL(os.environ["SMTP_HOST"], 465, timeout=20) as s:
        s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        s.send_message(m)


@router.post("/forgot")
def forgot(f: Forgot, tasks: BackgroundTasks):
    if not all(os.getenv(k) for k in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD")):
        raise HTTPException(503, "Password reset email is not set up on this server")
    email = f.email.strip().lower()
    if query("SELECT 1 FROM users WHERE email=?", (email,)):
        code = f"{secrets.randbelow(10**6):06d}"
        query("INSERT INTO resets VALUES(?,?,?,0) ON CONFLICT(email) DO UPDATE SET code=excluded.code, expires=excluded.expires, tries=0", (email, digest(code), time.time() + 900))
        tasks.add_task(send, email, code)
    return {"ok": True}  # same answer whether or not the account exists


@router.post("/reset")
def reset(r: Reset):
    email = r.email.strip().lower()
    rows = query("SELECT * FROM resets WHERE email=? AND expires>? AND tries<5", (email, time.time()))
    if not rows or rows[0]["code"] != digest(r.code):
        query("UPDATE resets SET tries=tries+1 WHERE email=?", (email,))
        raise HTTPException(400, "Wrong or expired code")
    salt = secrets.token_bytes(16)
    query("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email=?)", (email,))
    query("UPDATE users SET salt=?, hash=? WHERE email=?", (salt, scrypt(r.password, salt), email))
    query("DELETE FROM resets WHERE email=?", (email,))
    return {"ok": True}
