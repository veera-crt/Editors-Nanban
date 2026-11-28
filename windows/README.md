# Editors Nanban — Windows Edition

**Developed by Veerapandi_cybersecurity**

A simple, local media studio for Windows 10 & 11 to download YouTube videos (MP4), audio (MP3), custom duration clips, and full playlists (`.zip`).

---

## Quick Start (1 Step — Easiest Way)

1. Open the **`windows`** folder in File Explorer.
2. Double-click **`Editors Nanban.bat`** *(or `start.bat`)*.

> **What happens automatically:**
> - On your first run, it checks for **Python**, **Node.js**, and **FFmpeg** and installs any missing tools automatically via Windows **`winget`** (and if `winget` itself is missing on an older Windows PC, it automatically installs `winget` or falls back to **Chocolatey**).
> - It refreshes your `PATH` automatically, creates the Python virtual environment, installs all packages, starts both servers, and opens **`http://localhost:5173`** in your browser.
> - Keep the main window open while using the app. Press **any key** in that window when you want to stop everything cleanly.

*(If you downloaded the ZIP from GitHub and Windows shows **"Windows protected your PC"**:)*
1. Click **More info** on the SmartScreen popup.
2. Click **Run anyway**.

Or run via Command Prompt (`git clone` avoids browser warnings completely):
```bat
git clone https://github.com/veera-crt/Editors-Nanban.git
cd Editors-Nanban\windows
"Editors Nanban.bat"
```
*(Or from an extracted ZIP in Downloads:)*
```bat
cd %USERPROFILE%\Downloads\Editors-Nanban-main\windows
"Editors Nanban.bat"
```

---

## How to Use

1. **Paste a Link or Search**: Enter any YouTube video URL, playlist URL, or song/video name, then click **Get Media**.
2. **Pick Format**: Choose **Video (MP4)** (`1080p`, `720p`, `Best`) or **Audio (MP3)** (`320 kbps`, `128 kbps`).
3. **Trim Clip (Optional)**: Turn on **Trim clip duration** to cut only the **Start** and **End** timestamps you need.
4. **Playlists to `.ZIP`**: Paste a playlist link to download all tracks into one `.zip` file, or click **Trim** on a single track to clip it separately.
5. **Save File**: Completed files download automatically, or click **Save As…** in the **Downloads** drawer to choose any folder on your PC.

---

## For Developers (Manual Setup)

If you want to run or edit the code manually in Command Prompt (`cmd`):

### Prerequisites
- [Python 3.10+](https://www.python.org/downloads/) *(check **"Add python.exe to PATH"**)*
- [Node.js LTS](https://nodejs.org/)
- FFmpeg: run `winget install Gyan.FFmpeg`

### Run Manually
```bat
:: Terminal 1 — Backend
cd windows\backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```bat
:: Terminal 2 — Frontend
cd windows\frontend
npm install
npm run dev
```

---

## Safe Download & Responsible Usage

- **100% Local**: Everything runs locally on your PC using open-source `yt-dlp` and `FFmpeg` — no ads, no third-party converter sites, no tracking.
- **Official Tools Only**: Only install Python, Node.js, and FFmpeg from official sources (`python.org`, `nodejs.org`, `winget`).
- **Respect Copyright**: Download only content you own, created, or have permission to edit/reuse.
- **Keep `yt-dlp` Updated**: If a download fails due to YouTube updates, run:
  ```bat
  cd windows\backend && venv\Scripts\activate && pip install -U yt-dlp
  ```
- **Free Up Space**: Temporary files are stored in `windows\backend\downloads\` and can be cleared anytime.
