from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
from pathlib import Path

from app.api import auth, contacts, conversations, messages, settings, websocket
from app.core.config import settings as app_settings
from app.db.database import engine
from app.models import Base

# Setup logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(
    title="Signal Clone API",
    description="Backend API for Signal Messenger Clone with Real-Time WebSockets support",
    version="1.0.0"
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        app_settings.FRONTEND_URL,
        app_settings.FRONTEND_URL.replace("localhost", "127.0.0.1"),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Include API Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(contacts.router, prefix="/api/contacts", tags=["Contacts"])
app.include_router(conversations.router, prefix="/api/conversations", tags=["Conversations"])
app.include_router(messages.router, prefix="/api/messages", tags=["Messages"])
app.include_router(settings.router, prefix="/api/settings", tags=["Settings"])
app.include_router(websocket.router, prefix="/api", tags=["WebSockets"])

@app.get("/")
def read_root():
    return {"message": "Welcome to Signal Clone API. Everything is running smoothly."}
