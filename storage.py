"""Optional cloud backup of generated looks. Any class with save() and delete_all() can replace S3."""
import base64, os, uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from auth import current_user
from images import check_image


class S3:
    def __init__(self):
        import boto3
        self.bucket = os.environ["S3_BUCKET"]
        self.client = boto3.client("s3", endpoint_url=os.getenv("S3_ENDPOINT") or None)

    def save(self, user_id: int, data: bytes) -> str:
        key = f"looks/{user_id}/{uuid.uuid4().hex}.png"
        self.client.put_object(Bucket=self.bucket, Key=key, Body=data, ContentType="image/png")
        return self.client.generate_presigned_url("get_object", Params={"Bucket": self.bucket, "Key": key}, ExpiresIn=86400)

    def delete_all(self, user_id: int):
        for page in self.client.get_paginator("list_objects_v2").paginate(Bucket=self.bucket, Prefix=f"looks/{user_id}/"):
            for item in page.get("Contents", []):
                self.client.delete_object(Bucket=self.bucket, Key=item["Key"])


class Look(BaseModel):
    image: str = Field(max_length=16_000_000)
    _real = field_validator("image")(check_image)


router = APIRouter(prefix="/api")


@router.post("/looks")
def backup(look: Look, user=Depends(current_user)):
    if not os.getenv("S3_BUCKET"):
        raise HTTPException(503, "Cloud backup is not set up on this server")
    return {"url": S3().save(user["id"], base64.b64decode(look.image.split(",", 1)[1]))}
