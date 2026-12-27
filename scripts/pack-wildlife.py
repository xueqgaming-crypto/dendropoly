"""Pack validated Blender frames into an optional species atlas.
python3 scripts/pack-wildlife.py deer frames/deer
Requires Pillow. Writes src/wildlife-deer.webp, consumed by the normal bundle.
"""
import json, pathlib, re, sys
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[1]
species, folder=sys.argv[1:]; folder=pathlib.Path(folder)
table=json.loads(re.search(r"const wildlifeFrames=(\{[^\n]+\})",(root/"src/fauna.js").read_text()).group(1))
atlas=Image.new("RGBA",(2048,2048))
for row, frames in enumerate(table[species]):
    for i,(x,y,w,h) in enumerate(frames):
        with Image.open(folder/f"{row}-{i}.png") as source:
            img=source.convert("RGBA")
            if img.size!=(w*2,h*2): raise ValueError(f"Incorrect frame size {row}-{i}: {img.size}")
            alpha=img.getchannel("A")
            if not alpha.getbbox() or sum(alpha.histogram()[33:])<w*h*4*.008: raise ValueError(f"Empty frame {row}-{i}")
            atlas.paste(img,(x*2,y*2))
dest=root/"src"/f"wildlife-{species}.webp"
tmp=dest.with_suffix(".tmp")
atlas.save(tmp,format="WEBP",quality=92,method=6,exact=True)
if tmp.stat().st_size>2_000_000:
    tmp.unlink();raise ValueError("Atlas exceeds 2 MB per species budget")
tmp.replace(dest)
print(dest,dest.stat().st_size)
