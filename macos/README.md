# Editors Nanban — macOS Edition

**Developed by Veerapandi_cybersecurity**

A simple, local media studio for macOS to download YouTube videos (MP4), audio (MP3), custom duration clips, and full playlists (`.zip`).

---

## Quick Start (1 Step — Easiest Way)

1. Open the **`macos`** folder in Finder.
2. Double-click **`Editors Nanban.command`** *(or run `./start.sh` in Terminal)*.

> **What happens automatically:**
> - On your first run, if **Homebrew** is missing, it installs Homebrew automatically (you may be asked for your Mac login password), then installs any missing tools (`Python`, `FFmpeg`, `Node.js`), creates the virtual environment, and installs all packages.
> - Once ready, it starts the app and opens **`http://localhost:5173`** in your browser.
> - Keep the Terminal window open while using the app. Press **`Ctrl + C`** to stop it.

*(If you downloaded the ZIP from GitHub and macOS shows **"Editors Nanban.command Not Opened"**:)*
1. Click **Done** (do **not** click Move to Bin).
2. Open **System Settings → Privacy & Security**, scroll down to the Security section, and click **Open Anyway** next to `"Editors Nanban.command"`.

Or run via Terminal (`git clone` avoids browser warnings completely):
```bash
git clone https://github.com/veera-crt/Editors-Nanban.git
cd Editors-Nanban/macos
./start.sh
```
*(Or from an extracted ZIP in Downloads:)*
```bash
cd ~/Downloads/Editors-Nanban-main/macos
chmod +x "Editors Nanban.command" setup.sh start.sh
./start.sh
```

---

## How to Use

1. **Paste a Link or Search**: Enter any YouTube video URL, playlist URL, or song/video name, then click **Get Media**.
2. **Pick Format**: Choose **Video (MP4)** (`1080p`, `720p`, `Best`) or **Audio (MP3)** (`320 kbps`, `128 kbps`).
3. **Trim Clip (Optional)**: Turn on **Trim clip duration** to cut only the **Start** and **End** timestamps you need.
4. **Playlists to `.ZIP`**: Paste a playlist link to download all tracks into one `.zip` file, or click **Trim** on a single track to clip it separately.
5. **Save to Finder**: Completed files download automatically, or click **Save to Finder…** in the **Downloads** drawer to pick any folder.

---

## For Developers (Manual Setup)

If you want to run or modify the backend and frontend separately:

```bash
# Terminal 1 — Backend
cd macos/backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```bash
# Terminal 2 — Frontend
cd macos/frontend
npm install
npm run dev
```

*(Need Homebrew? Install from [brew.sh](https://brew.sh), then run `brew install python ffmpeg node`.)*

---

## Safe Download & Responsible Usage

- **100% Local**: Everything runs offline/locally on your Mac using open-source `yt-dlp` and `FFmpeg` — no ads, no third-party servers, no tracking.
- **Official Tools Only**: Only install dependencies via `brew`, `pip`, and `npm`.
- **Respect Copyright**: Download only content you own, created, or have permission to edit/reuse.
- **Keep `yt-dlp` Updated**: If YouTube changes formats, update with:
  ```bash
  cd macos/backend && source venv/bin/activate && pip install -U yt-dlp
  ```
- **Free Up Space**: Downloaded temporary files are saved in `macos/backend/downloads/` and can be deleted anytime.
