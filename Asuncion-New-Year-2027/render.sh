#!/data/data/com.termux/files/usr/bin/bash
set -e
pkg install -y python ffmpeg
python -m pip install --upgrade pillow
python render.py
