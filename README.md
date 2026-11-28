# Editors Nanban

**Developed by Veerapandi_cybersecurity**

A fast, clean, local media studio to fetch, trim, and export YouTube videos (MP4), audio (MP3), custom duration clips, and full playlists (`.zip`) right on your own computer.

---

## Quick Start (Recommended — via Terminal / Command Prompt)

First run installs everything automatically and opens **`http://localhost:5173`** in your browser.

### macOS
```bash
git clone https://github.com/veera-crt/Editors-Nanban.git
cd Editors-Nanban/macos
./start.sh
```
*(Or double-click **`macos/Editors Nanban.command`** in Finder.)*

### Windows 10 / 11
```bat
git clone https://github.com/veera-crt/Editors-Nanban.git
cd Editors-Nanban\windows
"Editors Nanban.bat"
```
*(Or double-click **`windows\Editors Nanban.bat`** in File Explorer.)*

---

## Downloaded the GitHub ZIP Instead?

| Device | Folder | Guide |
| :--- | :--- | :--- |
| **macOS** | [`macos/`](./macos) | **[macos/README.md](./macos/README.md)** |
| **Windows 10/11** | [`windows/`](./windows) | **[windows/README.md](./windows/README.md)** |

### If macOS shows `"Editors Nanban.command" Not Opened`
When downloading a ZIP from a browser, macOS blocks unverified scripts until you approve them once:
1. Click **Done** *(do **not** click Move to Bin)*.
2. Open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to `"Editors Nanban.command"`.

Or run directly in Terminal from your Downloads folder:
```bash
cd ~/Downloads/Editors-Nanban-main/macos
chmod +x "Editors Nanban.command" setup.sh start.sh
./start.sh
```

### If Windows shows `"Windows protected your PC"`
When downloading a ZIP from a browser, Microsoft Defender SmartScreen may flag `.bat` scripts until you approve them once:
1. Click **More info** on the popup.
2. Click **Run anyway**.

Or run directly in Command Prompt (`cmd`) from your Downloads folder:
```bat
cd %USERPROFILE%\Downloads\Editors-Nanban-main\windows
"Editors Nanban.bat"
```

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
