# Editors Nanban

**Developed by Veerapandi_cybersecurity**

A fast, clean, local media studio to fetch, trim, and export YouTube videos (MP4), audio (MP3), custom duration clips, and full playlists (`.zip`) right on your own computer.

---

## 1-Step Start (Choose Your Device)

| Device | Folder | How to Start | Guide |
| :--- | :--- | :--- | :--- |
| **macOS** | [`macos/`](./macos) | Double-click **`Editors Nanban.command`** *(or run `./start.sh`)* | **[macos/README.md](./macos/README.md)** |
| **Windows 10/11** | [`windows/`](./windows) | Double-click **`Editors Nanban.bat`** *(or `start.bat`)* | **[windows/README.md](./windows/README.md)** |

First run installs everything automatically and opens **`http://localhost:5173`** in your browser.

---

## Key Features

- **Video & Audio Formats**: Export **MP4** (`1080p`, `720p`, `Best`) or **MP3** (`320 kbps`, `128 kbps`).
- **Optional Clip Trimmer**: Pick exact **Start** and **End** timestamps (sliders or `MM:SS`) to export only the clip you need.
- **Playlist to `.ZIP`**: Bundle an entire playlist into one `.zip` file (automatically skips deleted/unavailable videos) or trim individual tracks separately.
- **Save Anywhere**: Automatically downloads and lets you pick the save location in **Finder** (macOS) or **File Explorer** (Windows).

---

## Safe Download & Responsible Usage

1. **100% Local Processing**: Runs strictly on your own computer using open-source `yt-dlp` and `FFmpeg` — zero third-party websites, ads, or tracking.
2. **Official Packages Only**: Install dependencies only via `brew`, `winget`, `pip`, and `npm`.
3. **Personal & Authorized Use**: Only download content you own, created, or have permission to edit/reuse (such as Creative Commons or royalty-free media).
4. **Update `yt-dlp` Anytime**: If YouTube changes its stream formats, run `pip install -U yt-dlp` inside your backend virtual environment.
