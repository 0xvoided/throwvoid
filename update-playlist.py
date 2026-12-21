#!/usr/bin/env python3
"""Everything lives in ONE folder. Scans this folder and rewrites the lists the site reads
(playlist.js/.json, images.js/.json, covers.js/.json).
  - every .mp3            -> a song (title = file name)
  - an image named like a song (nothing's new.jpg for nothing's new.mp3) -> that song's cover
  - every other image (jpg, png, gif, webp, avif...) -> a random sketch
  - .svg files are icons and are ignored
Run it after adding or removing files:  python update-playlist.py"""
import json, pathlib, sys

try:
    sys.stdout.reconfigure(errors="replace")
except Exception:
    pass

root = pathlib.Path(__file__).resolve().parent
IMG = {".jpg", ".jpeg", ".jfif", ".pjpeg", ".png", ".gif", ".webp", ".avif", ".bmp"}

def write(base, var, data):
    text = json.dumps(data, ensure_ascii=False, indent=1)
    (root / f"{base}.json").write_text(text, encoding="utf-8")
    (root / f"{base}.js").write_text(f"window.{var} = {text};\n", encoding="utf-8")

files = sorted((p for p in root.iterdir() if p.is_file()), key=lambda p: p.name.lower())
songs = [p.name for p in files if p.suffix.lower() == ".mp3"]
stems = {pathlib.Path(s).stem.lower() for s in songs}
pics = [p for p in files if p.suffix.lower() in IMG]
covers = {p.stem: p.name for p in pics if p.stem.lower() in stems}
sketches = [p.name for p in pics if p.stem.lower() not in stems]

write("playlist", "PLAYLIST", songs)
write("images", "IMAGES", sketches)
write("covers", "COVERS", covers)
print(f"{len(songs)} song(s) -> playlist.js")
print(f"{len(sketches)} sketch(es) -> images.js")
have = {k.lower() for k in covers}
print("songs:")
for f in songs:
    print(("  [cover] " if pathlib.Path(f).stem.lower() in have else "  [none]  ") + f)
missing = [pathlib.Path(f).stem for f in songs if pathlib.Path(f).stem.lower() not in have]
if missing:
    print("add a cover for a song by naming the image like the song, e.g. " + missing[0] + ".jpg")
