"""Minimal photo-recognition adapter skeleton (no model bundled).

Run:  pip install fastapi uvicorn python-multipart
      uvicorn photo_adapter.example:app --host 127.0.0.1 --port 8000
Then enter http://localhost:8000/analyze in the dashboard.

Replace `recognize()` with a local ONNX model or a BYOK vision-model call.
API keys belong in environment variables on this server, never in the repo
or in browser code.
"""
from fastapi import FastAPI, UploadFile
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="NutriScope photo adapter")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:8080"],
                   allow_methods=["POST"], allow_headers=["*"])

def recognize(image_bytes: bytes) -> list[dict]:
    # TODO: local model / vision API. Return candidates, not final truth:
    # [{"name": "米饭", "foodId": "rice", "grams": 200, "confidence": 0.9}]
    return []

@app.post("/analyze")
async def analyze(image: UploadFile):
    data = await image.read()
    return {"items": recognize(data)}
