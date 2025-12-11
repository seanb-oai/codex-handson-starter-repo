from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import base64

from backend.utils import create_image, edit_image


class CreateImageRequest(BaseModel):
    prompt: str
    size: str | None = "1024x1024"


def to_data_url(image_bytes: bytes) -> str:
    encoded = base64.b64encode(image_bytes).decode("utf-8")
    return f"data:image/png;base64,{encoded}"


app = FastAPI(title="OpenAI Image Generator and Editor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok"}


@app.post("/api/create-image")
async def create_image_endpoint(payload: CreateImageRequest) -> dict:
    if not payload.prompt:
        raise HTTPException(status_code=400, detail="Prompt is required.")

    try:
        image_bytes = create_image(payload.prompt, payload.size or "1024x1024")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {"image": to_data_url(image_bytes)}


@app.post("/api/edit-image")
async def edit_image_endpoint(
    prompt: str = Form(...), image: UploadFile = File(...)
) -> dict:
    if not prompt:
        raise HTTPException(status_code=400, detail="Prompt is required.")

    contents = await image.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Image file is required.")

    try:
        edited_bytes = edit_image(prompt, contents)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {"image": to_data_url(edited_bytes)}
