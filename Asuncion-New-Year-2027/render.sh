#!/data/data/com.termux/files/usr/bin/bash
set -e
pkg install -y python ffmpeg
python -m pip install --upgrade pillow
mkdir -p fonts
curl -fL --retry 3 https://raw.githubusercontent.com/google/fonts/main/ofl/greatvibes/GreatVibes-Regular.ttf -o fonts/GreatVibes-Regular.ttf
python render.py
