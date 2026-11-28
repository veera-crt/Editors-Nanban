import os
import uuid
import asyncio
from concurrent.futures import ThreadPoolExecutor
from typing import Dict, Any, Literal, Optional
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

from .downloader import extract_media_info, download_media_task, parse_timestamp

app = FastAPI(title="YouTube Downloader API")

# Allow requests from Vite dev server and local clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOWNLOADS_DIR = os.path.join(BASE_DIR, "downloads")
os.makedirs(DOWNLOADS_DIR, exist_ok=True)

# In-memory store for active and completed download tasks
TASKS: Dict[str, Dict[str, Any]] = {}
thread_pool = ThreadPoolExecutor(max_workers=4)


class InfoRequest(BaseModel):
    url: str


class DownloadRequest(BaseModel):
    url: str
    format: Literal["mp3", "mp4"] = "mp4"
    quality: str = "best"
    start_time: Optional[str] = None
    end_time: Optional[str] = None


@app.get("/")
def health_check():
    return {"status": "ok", "service": "YouTube Downloader API", "version": "1.0.0"}


@app.post("/api/info")
async def get_info(request: InfoRequest):
    if not request.url or not request.url.strip():
        raise HTTPException(status_code=400, detail="A valid YouTube URL or search query is required.")

    try:
        loop = asyncio.get_event_loop()
        info = await loop.run_in_executor(thread_pool, extract_media_info, request.url.strip())
        return info
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/download")
async def start_download(request: DownloadRequest, background_tasks: BackgroundTasks):
    if not request.url or not request.url.strip():
        raise HTTPException(status_code=400, detail="A valid URL is required.")

    try:
        start_sec = parse_timestamp(request.start_time)
        end_sec = parse_timestamp(request.end_time)
        if start_sec is not None and end_sec is not None and end_sec <= (start_sec or 0):
            raise ValueError("End time must be greater than start time.")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    task_id = uuid.uuid4().hex
    TASKS[task_id] = {
        "id": task_id,
        "url": request.url.strip(),
        "format": request.format,
        "quality": request.quality,
        "start_time": request.start_time,
        "end_time": request.end_time,
        "status": "queued",
        "progress": 0,
        "speed": "—",
        "detail": "Queued for clip download..." if (request.start_time or request.end_time) else "Queued for download...",
        "file_path": None,
        "file_name": None,
        "error": None
    }

    # Run the yt-dlp download in background thread
    background_tasks.add_task(
        download_media_task,
        task_id=task_id,
        url=request.url.strip(),
        media_format=request.format,
        quality=request.quality,
        output_dir=DOWNLOADS_DIR,
        tasks_store=TASKS,
        start_time=request.start_time,
        end_time=request.end_time,
    )

    return {"task_id": task_id}


@app.get("/api/progress/{task_id}")
async def get_progress(task_id: str):
    task = TASKS.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return {
        "status": task.get("status", "queued"),
        "progress": task.get("progress", 0),
        "speed": task.get("speed", "—"),
        "detail": task.get("detail", ""),
        "file_name": task.get("file_name"),
    }


@app.get("/api/file/{task_id}")
async def get_file(task_id: str):
    task = TASKS.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if task.get("status") != "completed":
        raise HTTPException(status_code=400, detail="File is not ready yet.")

    file_path = task.get("file_path")
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Downloaded file was not found on the server.")

    file_name = task.get("file_name") or os.path.basename(file_path)

    media_type = "application/zip" if file_name.endswith(".zip") else (
        "audio/mpeg" if file_name.endswith(".mp3") else "video/mp4"
    )

    return FileResponse(
        path=file_path,
        media_type=media_type,
        filename=file_name
    )
