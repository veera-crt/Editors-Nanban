import os
import shutil
import zipfile
import re
import traceback
from typing import Dict, Any, Optional
import yt_dlp
from yt_dlp.utils import download_range_func

def find_ffmpeg() -> str:
    which_path = shutil.which("ffmpeg")
    if which_path:
        return which_path
    candidates = [
        "/opt/homebrew/bin/ffmpeg",
        "/usr/local/bin/ffmpeg",
        r"C:\ffmpeg\bin\ffmpeg.exe",
        os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "bin", "ffmpeg.exe"),
    ]
    for candidate in candidates:
        if os.path.exists(candidate):
            return candidate
    return ""


FFMPEG_PATH = find_ffmpeg()


def get_ydl_base_opts() -> Dict[str, Any]:
    opts: Dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "nocheckcertificate": True,
        "geo_bypass": True,
        "ignoreerrors": True,  # Automatically skip removed, private, or unavailable videos
        "skip_unavailable_fragments": True,
        "ignore_no_formats_error": True,
        # Emulate android/web client to avoid YouTube bot-detection blocks
        "extractor_args": {
            "youtube": {
                "player_client": ["android", "web"],
                "player_skip": ["webpage", "configs"],
            }
        },
        "http_headers": {
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0.0.0 Safari/537.36"
            ),
            "Accept-Language": "en-US,en;q=0.9",
        }
    }
    if FFMPEG_PATH and os.path.exists(FFMPEG_PATH):
        opts["ffmpeg_location"] = FFMPEG_PATH
    return opts


def clean_query(input_str: str) -> str:
    s = input_str.strip()
    if s.startswith("http://") or s.startswith("https://"):
        return s
    # Search for top 5 to pick the best playable video if one is removed
    return f"ytsearch5:{s}"


def parse_timestamp(value: Optional[str]) -> Optional[float]:
    """Parse HH:MM:SS, MM:SS, or SS (with optional decimals) into seconds."""
    if value is None:
        return None
    text = value.strip()
    if not text:
        return None

    parts = text.split(":")
    if len(parts) > 3:
        raise ValueError(f"Invalid timestamp format: '{text}'. Use MM:SS or HH:MM:SS.")

    try:
        nums = [float(p) for p in parts]
    except ValueError:
        raise ValueError(f"Invalid timestamp value: '{text}'. Use numbers like 01:30.")

    if any(n < 0 for n in nums):
        raise ValueError("Timestamps cannot be negative.")

    if len(nums) == 1:
        return nums[0]
    if len(nums) == 2:
        minutes, seconds = nums
        if seconds >= 60:
            raise ValueError(f"Seconds must be under 60 in '{text}'.")
        return minutes * 60 + seconds
    hours, minutes, seconds = nums
    if minutes >= 60 or seconds >= 60:
        raise ValueError(f"Minutes and seconds must be under 60 in '{text}'.")
    return hours * 3600 + minutes * 60 + seconds


def format_seconds_tag(seconds: float, for_filename: bool = False) -> str:
    total = max(0, int(round(seconds)))
    hours = total // 3600
    minutes = (total % 3600) // 60
    secs = total % 60
    sep = "-" if for_filename else ":"
    if hours > 0:
        return f"{hours}{sep}{minutes:02d}{sep}{secs:02d}"
    return f"{minutes}{sep}{secs:02d}"


def extract_media_info(url: str) -> Dict[str, Any]:
    query = clean_query(url)
    is_search = query.startswith("ytsearch")

    opts = get_ydl_base_opts()
    opts.update({
        "extract_flat": "in_playlist",
        "skip_download": True,
        "ignoreerrors": True,
    })

    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(query, download=False)
        if not info:
            raise ValueError("No media found for the query.")

        # If search, find the first valid/available entry
        if is_search and "entries" in info:
            entries = [e for e in info.get("entries", []) if e and e.get("id")]
            if not entries:
                raise ValueError("Search returned no playable videos.")
            info = entries[0]
            is_playlist = False
        else:
            is_playlist = (
                info.get("_type") == "playlist"
                or (not is_search and "entries" in info and len(info.get("entries", [])) > 1)
            )

        entries_data = []
        if is_playlist and "entries" in info:
            for item in info.get("entries", []):
                if not item or not item.get("id"):
                    continue
                v_id = item.get("id", "")
                v_url = item.get("url") or item.get("webpage_url") or (f"https://www.youtube.com/watch?v={v_id}" if v_id else "")
                thumb = item.get("thumbnail") or (item.get("thumbnails")[-1]["url"] if item.get("thumbnails") else "")
                entries_data.append({
                    "id": v_id,
                    "url": v_url,
                    "title": item.get("title", "Untitled Video"),
                    "channel": item.get("uploader") or item.get("channel", "Unknown"),
                    "thumbnail": thumb,
                    "duration": item.get("duration"),
                    "published_date": item.get("upload_date") or item.get("release_date", "Date unavailable")
                })

        item_id = info.get("id", "")
        resolved_url = (
            info.get("webpage_url")
            or info.get("original_url")
            or (f"https://www.youtube.com/watch?v={item_id}" if item_id else url)
        )

        thumbnail = info.get("thumbnail")
        if not thumbnail and info.get("thumbnails"):
            thumbnail = info.get("thumbnails")[-1].get("url")
        if not thumbnail and entries_data:
            thumbnail = entries_data[0].get("thumbnail", "")

        return {
            "type": "playlist" if is_playlist else "video",
            "url": resolved_url,
            "title": info.get("title", "Untitled"),
            "channel": info.get("uploader") or info.get("channel", "Unknown"),
            "thumbnail": thumbnail or "",
            "duration": info.get("duration"),
            "published_date": info.get("upload_date") or info.get("release_date", "Date unavailable"),
            "entries": entries_data
        }


def format_bytes(bytes_num: Optional[float]) -> str:
    if not bytes_num or bytes_num <= 0:
        return "—"
    for unit in ["B/s", "KB/s", "MB/s", "GB/s"]:
        if bytes_num < 1024.0:
            return f"{bytes_num:.1f} {unit}"
        bytes_num /= 1024.0
    return f"{bytes_num:.1f} TB/s"


def clean_filename(title: str) -> str:
    return re.sub(r'[\\/*?:"<>|]', "", title).strip() or "media"


def download_media_task(
    task_id: str,
    url: str,
    media_format: str,
    quality: str,
    output_dir: str,
    tasks_store: Dict[str, Any],
    start_time: Optional[str] = None,
    end_time: Optional[str] = None,
):
    try:
        tasks_store[task_id]["status"] = "downloading"
        tasks_store[task_id]["progress"] = 5
        tasks_store[task_id]["detail"] = "Initializing download..."

        start_sec = parse_timestamp(start_time)
        end_sec = parse_timestamp(end_time)
        has_trim = start_sec is not None or end_sec is not None

        if has_trim:
            effective_start = start_sec if start_sec is not None else 0.0
            if end_sec is not None and end_sec <= effective_start:
                raise ValueError("End time must be greater than start time.")

        target = clean_query(url)
        is_search = target.startswith("ytsearch")

        # Check if playlist or single video
        check_opts = get_ydl_base_opts()
        check_opts["extract_flat"] = True
        check_opts["ignoreerrors"] = True

        with yt_dlp.YoutubeDL(check_opts) as ydl:
            probe = ydl.extract_info(target, download=False)
            if not probe:
                raise ValueError("Could not find media.")

            if is_search and "entries" in probe:
                entries = [e for e in probe.get("entries", []) if e and e.get("id")]
                if not entries:
                    raise ValueError("Search returned no playable videos.")
                probe = entries[0]
                is_playlist = False
                v_id = probe.get("id", "")
                target = f"https://www.youtube.com/watch?v={v_id}" if v_id else target
            else:
                is_playlist = (
                    probe.get("_type") == "playlist"
                    or (not is_search and "entries" in probe and len(probe.get("entries", [])) > 1)
                )

        if has_trim and not is_playlist:
            duration = probe.get("duration")
            effective_start = start_sec if start_sec is not None else 0.0
            if duration and effective_start >= float(duration):
                raise ValueError("Start time exceeds total video duration.")

        task_download_folder = os.path.join(output_dir, task_id)
        os.makedirs(task_download_folder, exist_ok=True)

        def progress_hook(d: Dict[str, Any]):
            status = d.get("status")
            if status == "downloading":
                total_bytes = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
                downloaded_bytes = d.get("downloaded_bytes") or 0
                if total_bytes > 0:
                    percent = (downloaded_bytes / total_bytes) * 100
                    tasks_store[task_id]["progress"] = min(85.0, max(5.0, round(5 + (percent * 0.8), 1)))
                speed = d.get("speed")
                tasks_store[task_id]["speed"] = format_bytes(speed)
                tasks_store[task_id]["status"] = "downloading"
                fname = os.path.basename(d.get("filename", ""))
                tasks_store[task_id]["detail"] = f"Downloading: {fname[:35]}..." if len(fname) > 35 else f"Downloading: {fname}"
            elif status == "finished":
                tasks_store[task_id]["status"] = "converting" if media_format == "mp3" else "remuxing"
                tasks_store[task_id]["progress"] = 88
                tasks_store[task_id]["detail"] = "Processing audio / video encoding..."

        def postprocessor_hook(d: Dict[str, Any]):
            if d.get("status") == "started":
                tasks_store[task_id]["status"] = "converting" if media_format == "mp3" else "remuxing"
                tasks_store[task_id]["progress"] = 90
                tasks_store[task_id]["detail"] = "Applying format post-processing..."

        ydl_opts = get_ydl_base_opts()
        ydl_opts["progress_hooks"] = [progress_hook]
        ydl_opts["postprocessor_hooks"] = [postprocessor_hook]
        ydl_opts["ignoreerrors"] = True  # Continue to next video if one is removed / violates ToS
        ydl_opts["skip_unavailable_fragments"] = True
        ydl_opts["ignore_no_formats_error"] = True

        if is_playlist:
            ydl_opts["outtmpl"] = os.path.join(task_download_folder, "%(playlist_index)02d - %(title)s.%(ext)s")
        else:
            ydl_opts["noplaylist"] = True
            if has_trim:
                s_val = start_sec if start_sec is not None else 0.0
                start_label = format_seconds_tag(s_val, for_filename=True)
                end_label = format_seconds_tag(end_sec, for_filename=True) if end_sec is not None else "end"
                clip_tag = f"[{start_label}_to_{end_label}]"
                ydl_opts["outtmpl"] = os.path.join(task_download_folder, f"%(title)s {clip_tag}.%(ext)s")

                ydl_opts["download_ranges"] = download_range_func(
                    None, [(s_val, end_sec if end_sec is not None else float("inf"))]
                )
                ydl_opts["force_keyframes_at_cuts"] = True

                disp_start = format_seconds_tag(s_val)
                disp_end = format_seconds_tag(end_sec) if end_sec is not None else "end"
                tasks_store[task_id]["progress"] = 15
                tasks_store[task_id]["detail"] = f"Downloading & trimming clip ({disp_start} – {disp_end})..."
            else:
                ydl_opts["outtmpl"] = os.path.join(task_download_folder, "%(title)s.%(ext)s")

        if media_format == "mp3":
            ydl_opts["format"] = "bestaudio/best"
            bitrate = "320" if "320" in str(quality) else ("128" if "128" in str(quality) else "192")
            ydl_opts["postprocessors"] = [{
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": bitrate,
            }]
        else:
            if "1080" in str(quality):
                fmt = "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]/best"
            elif "720" in str(quality):
                fmt = "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=720]+bestaudio/best[height<=720]/best"
            else:
                fmt = "bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best"

            ydl_opts["format"] = fmt
            ydl_opts["merge_output_format"] = "mp4"

        print(f"[TASK {task_id}] Starting download: {target} (Format: {media_format}, Playlist: {is_playlist}, Trim: {start_time}->{end_time})")
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([target])

        # Locate downloaded files in folder
        downloaded_files = [
            f for f in os.listdir(task_download_folder)
            if not f.startswith(".") and not f.endswith(".part") and not f.endswith(".ytdl")
        ]

        if not downloaded_files:
            raise RuntimeError("The requested video is unavailable or could not be trimmed.")

        if is_playlist:
            tasks_store[task_id]["status"] = "zipping"
            tasks_store[task_id]["progress"] = 95
            tasks_store[task_id]["detail"] = f"Packaging {len(downloaded_files)} playlist items into ZIP archive..."

            clean_title = clean_filename(probe.get("title", "playlist"))
            zip_filename = f"{clean_title}.zip"
            zip_path = os.path.join(output_dir, f"{task_id}_{zip_filename}")

            with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zipf:
                for file_name in downloaded_files:
                    file_path = os.path.join(task_download_folder, file_name)
                    zipf.write(file_path, arcname=file_name)

            shutil.rmtree(task_download_folder, ignore_errors=True)

            tasks_store[task_id]["file_path"] = zip_path
            tasks_store[task_id]["file_name"] = zip_filename
        else:
            single_file = downloaded_files[0]
            final_path = os.path.join(task_download_folder, single_file)
            tasks_store[task_id]["file_path"] = final_path
            tasks_store[task_id]["file_name"] = single_file

        tasks_store[task_id]["status"] = "completed"
        tasks_store[task_id]["progress"] = 100
        tasks_store[task_id]["speed"] = "Done"
        tasks_store[task_id]["detail"] = "Clip ready!" if (has_trim and not is_playlist) else "Download ready!"
        print(f"[TASK {task_id}] Successfully finished! File: {tasks_store[task_id]['file_name']}")

    except Exception as exc:
        traceback.print_exc()
        err_msg = str(exc)
        print(f"[TASK {task_id}] ERROR: {err_msg}")
        tasks_store[task_id]["status"] = "failed"
        tasks_store[task_id]["progress"] = 0
        tasks_store[task_id]["detail"] = f"Failed: {err_msg[:60]}"
        tasks_store[task_id]["error"] = err_msg
