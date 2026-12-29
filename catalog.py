import base64
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, field_validator
from images import check_image
from auth import current_user
from db import query

router = APIRouter(prefix="/api")
KINDS = ["Shirts", "T-shirts", "Jeans", "Dresses", "Jackets", "Hoodies", "Ethnic wear"]


class Garment(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    kind: Literal["Shirts", "T-shirts", "Jeans", "Dresses", "Jackets", "Hoodies", "Ethnic wear"]
    gender: Literal["Men", "Women", "Unisex"]
    color: str = Field("", max_length=30)
    description: str = Field("", max_length=300)
    image: str = Field(pattern=r"^data:image/(jpeg|png|webp);base64,", max_length=8_000_000)
    _real = field_validator("image")(check_image)


class Favorite(BaseModel):
    garment_id: int


# shared samples have no owner; everything else is visible only to its owner
MINE = "FROM garments g LEFT JOIN owners o ON o.garment_id=g.id WHERE (o.user_id IS NULL OR o.user_id=?)"


def one(gid: int, user: dict):
    rows = query(f"SELECT g.* {MINE} AND g.id=?", (user["id"], gid))
    if not rows:
        raise HTTPException(404, "Garment not found")
    return rows[0]


COLS = "g.id,g.name,g.kind,g.gender,g.color,g.description"


@router.get("/categories")
def categories():
    return KINDS


@router.get("/garments")
def garments(user=Depends(current_user)):
    return query(f"SELECT {COLS} {MINE} ORDER BY g.id DESC", (user["id"],))


@router.post("/garments", status_code=201)
def add(g: Garment, user=Depends(current_user)):
    gid = query("INSERT INTO garments(name,kind,gender,color,description,image) VALUES(?,?,?,?,?,?) RETURNING id", tuple(g.model_dump().values()))[0]["id"]
    query("INSERT INTO owners VALUES(?,?) ON CONFLICT(garment_id) DO UPDATE SET user_id=excluded.user_id", (gid, user["id"]))
    return {"id": gid}


@router.get("/trending")
def trending(user=Depends(current_user)):
    return query(f"SELECT {COLS} FROM garments g JOIN user_favorites f ON f.garment_id=g.id AND f.user_id=? ORDER BY g.id DESC LIMIT 6", (user["id"],))


@router.get("/garments/{gid}")
def detail(gid: int, user=Depends(current_user)):
    return one(gid, user)


@router.get("/garments/{gid}/image")
def image(gid: int, user=Depends(current_user)):
    head, data = one(gid, user)["image"].split(",", 1)
    return Response(base64.b64decode(data), media_type=head[5:].split(";")[0])


@router.delete("/garments/{gid}", status_code=204)
def remove(gid: int, user=Depends(current_user)):
    owner = query("SELECT user_id FROM owners WHERE garment_id=?", (gid,))
    if not owner or owner[0]["user_id"] != user["id"]:
        raise HTTPException(403, "Only the person who added this garment can delete it")
    query("DELETE FROM owners WHERE garment_id=?", (gid,))
    query("DELETE FROM user_favorites WHERE garment_id=?", (gid,))
    query("DELETE FROM garments WHERE id=?", (gid,))


@router.get("/favorites")
def favorites(user=Depends(current_user)):
    return [r["garment_id"] for r in query("SELECT garment_id FROM user_favorites WHERE user_id=?", (user["id"],))]


@router.post("/favorites", status_code=201)
def favorite(f: Favorite, user=Depends(current_user)):
    one(f.garment_id, user)
    query("INSERT INTO user_favorites VALUES(?,?) ON CONFLICT DO NOTHING", (user["id"], f.garment_id))
    return {"id": f.garment_id}


@router.delete("/favorites/{gid}", status_code=204)
def unfavorite(gid: int, user=Depends(current_user)):
    query("DELETE FROM user_favorites WHERE user_id=? AND garment_id=?", (user["id"], gid))
