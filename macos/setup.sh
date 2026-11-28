#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
echo "========================================="
echo "   Editors Nanban - macOS Auto Setup"
echo "========================================="

# Ensure Homebrew paths are loaded if already installed
if ! command -v brew >/dev/null 2>&1; then
  if [ -x "/opt/homebrew/bin/brew" ]; then
    eval "$(/opt/homebrew/bin/brew shellenv)"
  elif [ -x "/usr/local/bin/brew" ]; then
    eval "$(/usr/local/bin/brew shellenv)"
  fi
fi

# 1. Check / auto-install missing system tools via Homebrew
MISSING_BREW_PKGS=""
command -v python3 >/dev/null 2>&1 || MISSING_BREW_PKGS="$MISSING_BREW_PKGS python"
command -v node >/dev/null 2>&1 || MISSING_BREW_PKGS="$MISSING_BREW_PKGS node"
command -v ffmpeg >/dev/null 2>&1 || MISSING_BREW_PKGS="$MISSING_BREW_PKGS ffmpeg"

if [ -n "$MISSING_BREW_PKGS" ]; then
  if ! command -v brew >/dev/null 2>&1; then
    echo "-> Homebrew not found. Installing Homebrew automatically..."
    echo "   (You may be asked for your Mac login password to approve installation.)"
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

    if [ -x "/opt/homebrew/bin/brew" ]; then
      eval "$(/opt/homebrew/bin/brew shellenv)"
      grep -q '/opt/homebrew/bin/brew shellenv' ~/.zprofile 2>/dev/null || echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
    elif [ -x "/usr/local/bin/brew" ]; then
      eval "$(/usr/local/bin/brew shellenv)"
      grep -q '/usr/local/bin/brew shellenv' ~/.zprofile 2>/dev/null || echo 'eval "$(/usr/local/bin/brew shellenv)"' >> ~/.zprofile
    fi

    if ! command -v brew >/dev/null 2>&1; then
      echo "Error: Homebrew installation could not be verified. Please restart Terminal and try again."
      exit 1
    fi
  fi

  echo "-> Installing missing tools via Homebrew:$MISSING_BREW_PKGS"
  brew install $MISSING_BREW_PKGS
fi

# 2. Setup Python virtual environment & packages
if [ ! -d "$SCRIPT_DIR/backend/venv" ]; then
  echo "-> Creating Python virtual environment..."
  cd "$SCRIPT_DIR/backend"
  python3 -m venv venv
fi

echo "-> Installing/updating Python packages..."
cd "$SCRIPT_DIR/backend"
source venv/bin/activate
python3 -m pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet

# 3. Setup Node frontend packages
if [ ! -d "$SCRIPT_DIR/frontend/node_modules" ]; then
  echo "-> Installing frontend packages (this takes ~30 seconds)..."
  cd "$SCRIPT_DIR/frontend"
  npm install --loglevel=error
fi

echo ""
echo "✅ Setup complete!"
