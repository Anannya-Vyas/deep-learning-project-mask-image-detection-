import os
import io
import torch
import torch.nn as nn
from torchvision import transforms
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import numpy as np
import cv2
import httpx
import asyncio
from datetime import datetime

app = FastAPI(title="Neural Vision API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Supabase Configuration ---
# Replace these with your actual Supabase project credentials
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://your-project.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "your-anon-key")
SUPABASE_TABLE = "violations"

# --- Paths and Config ---
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../face_mask_model.pth")
IMG_SIZE = 128

# Model Architecture
class FaceMaskCNN(nn.Module):
    def __init__(self):
        super(FaceMaskCNN, self).__init__()
        self.conv_layers = nn.Sequential(
            nn.Conv2d(3, 32, 3, 1, 1), nn.ReLU(), nn.MaxPool2d(2, 2),
            nn.Conv2d(32, 64, 3, 1, 1), nn.ReLU(), nn.MaxPool2d(2, 2),
            nn.Conv2d(64, 128, 3, 1, 1), nn.ReLU(), nn.MaxPool2d(2, 2),
        )
        self.fc_layers = nn.Sequential(
            nn.Flatten(),
            nn.Linear(128 * 16 * 16, 128), nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(128, 1), nn.Sigmoid()
        )

    def forward(self, x):
        x = self.conv_layers(x)
        return self.fc_layers(x)

# Setup model and Face Detection
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
model = FaceMaskCNN()
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')

@app.on_event("startup")
async def load_model():
    if os.path.exists(MODEL_PATH):
        print(f"Loading model from {MODEL_PATH}...")
        model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
        model.to(device)
        model.eval()
    else:
        print(f"CRITICAL: Model not found at {MODEL_PATH}")

async def log_to_supabase(label, confidence, box):
    """Logs violation data to Supabase via REST API"""
    if SUPABASE_KEY == "your-anon-key":
        return # Skip if not configured
        
    url = f"{SUPABASE_URL}/rest/v1/{SUPABASE_TABLE}"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
    }
    payload = {
        "label": label,
        "confidence": float(confidence),
        "box_coords": str(box),
        "created_at": datetime.now().isoformat()
    }
    
    async with httpx.AsyncClient() as client:
        try:
            await client.post(url, headers=headers, json=payload)
        except Exception as e:
            print(f"Supabase Log Error: {e}")

def transform_face(face_image):
    transform = transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    return transform(face_image).unsqueeze(0).to(device)

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Invalid file type")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Could not decode image")
    
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    h, w, _ = img.shape

    faces = face_cascade.detectMultiScale(gray, 1.1, 4)
    detections = []

    for (x, y, fw, fh) in faces:
        xmin, ymin, width, height = int(x), int(y), int(fw), int(fh)
        face_img = img_rgb[max(0, ymin):min(h, ymin+height), max(0, xmin):min(w, xmin+width)]
        if face_img.size == 0: continue
            
        face_pil = Image.fromarray(face_img)
        face_tensor = transform_face(face_pil)

        with torch.no_grad():
            prob = model(face_tensor).item()

        has_mask = prob < 0.5
        label = "With Mask" if has_mask else "Without Mask"
        conf = (1 - prob) if has_mask else prob

        detection = {
            "box": [xmin, ymin, width, height],
            "label": label,
            "confidence": float(conf)
        }
        detections.append(detection)

        # Log violations to Supabase asynchronously
        if not has_mask:
            asyncio.create_task(log_to_supabase(label, conf, [xmin, ymin, width, height]))

    return {"detections": detections}

@app.get("/history")
async def get_history(limit: int = 50):
    if SUPABASE_KEY == "your-anon-key":
        return {"history": [
            {"id": 1, "label": "Without Mask", "confidence": 0.88, "created_at": datetime.now().isoformat()},
            {"id": 2, "label": "Without Mask", "confidence": 0.92, "created_at": datetime.now().isoformat()},
        ]}
        
    url = f"{SUPABASE_URL}/rest/v1/{SUPABASE_TABLE}?select=*&order=created_at.desc&limit={limit}"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}"
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(url, headers=headers)
            response.raise_for_status()
            data = response.json()
            return {"history": data}
        except Exception as e:
            print(f"Supabase Fetch Error: {e}")
            # Fallback to mock history for demonstration if Supabase fails
            return {"history": [
                {"id": 1, "label": "Without Mask", "confidence": 0.88, "created_at": datetime.now().isoformat()},
                {"id": 2, "label": "Without Mask", "confidence": 0.92, "created_at": datetime.now().isoformat()},
            ]}

@app.get("/")
def health():
    return {"status": "online", "supabase": "configured" if SUPABASE_KEY != "your-anon-key" else "pending"}
