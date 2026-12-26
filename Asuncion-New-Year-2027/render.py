#!/usr/bin/env python3
"""Render a lightweight, pre-rendered Asuncion Family New Year 2027 MP4."""
from PIL import Image, ImageDraw, ImageFont
import math, os, random, subprocess, sys

W, H = 720, 1280
FPS, SECONDS = 24, 12
TOTAL = FPS * SECONDS
OUT = "Asuncion_Family_Happy_New_Year_2027.mp4"
FRAME_DIR = "frames"
random.seed(2027)

def font_path(bold=False):
    roots = [
        "/data/data/com.termux/files/usr/share/fonts/TTF",
        "/usr/share/fonts/truetype/dejavu",
        "/usr/share/fonts/truetype/liberation",
    ]
    names = ["DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",
             "LiberationSans-Bold.ttf" if bold else "LiberationSans-Regular.ttf"]
    for root in roots:
        for name in names:
            p = os.path.join(root, name)
            if os.path.exists(p): return p
    return None

def loadfont(size, bold=False):
    p = font_path(bold)
    try: return ImageFont.truetype(p, size) if p else ImageFont.load_default()
    except Exception: return ImageFont.load_default()

def centered(draw, y, text, font, fill, stroke=0, stroke_fill=(30,12,2)):
    box = draw.textbbox((0,0), text, font=font, stroke_width=stroke)
    x = (W - (box[2]-box[0])) // 2
    draw.text((x+2,y+5), text, font=font, fill=(0,0,0), stroke_width=stroke+2, stroke_fill=(0,0,0))
    draw.text((x,y), text, font=font, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)

# Build the static midnight sky once.
base = Image.new("RGB", (W,H))
pix = base.load()
for y in range(H):
    t = y / H
    c = (int(4+5*t), int(9+7*t), int(35+23*t))
    for x in range(W): pix[x,y] = c
bd = ImageDraw.Draw(base)
for _ in range(180):
    x, y = random.randrange(W), random.randrange(H)
    r = random.choice([1,1,1,2])
    bd.ellipse((x-r,y-r,x+r,y+r), fill=(120,145,190))
# Distant city silhouette
bd.rectangle((0,850,W,940), fill=(5,8,20))
for x in range(0,W,22):
    h = random.randint(25,95)
    bd.rectangle((x,940-h,x+random.randint(10,19),940), fill=(8,13,28))
    for wy in range(946-h,936,15):
        if random.random() < .6: bd.rectangle((x+4,wy,x+7,wy+4), fill=(110,91,45))

def burst(draw, cx, cy, radius, phase, color):
    # Each burst fades in and out without any live playback computation.
    fade = max(0.0, min(1.0, phase*2.0, (1.0-phase)*2.0))
    if fade <= 0: return
    col = tuple(int(v*fade) for v in color)
    rays = 24
    for i in range(rays):
        a = 2*math.pi*i/rays
        inner = radius*.18
        outer = radius*(.75 + .25*math.sin(i*2.4))
        x1, y1 = cx+math.cos(a)*inner, cy+math.sin(a)*inner
        x2, y2 = cx+math.cos(a)*outer, cy+math.sin(a)*outer
        draw.line((x1,y1,x2,y2), fill=col, width=2)
        rr = 2
        draw.ellipse((x2-rr,y2-rr,x2+rr,y2+rr), fill=(255,235,175))

def main():
    os.makedirs(FRAME_DIR, exist_ok=True)
    bursts = [(115,260,105,1.2,(255,90,65)),(590,330,95,3.0,(90,150,255)),
              (360,190,78,4.8,(255,190,65)),(170,500,82,6.2,(185,100,255)),
              (555,540,110,8.0,(255,110,85)),(360,360,125,9.8,(255,205,90))]
    title_font = loadfont(58, True)
    year_font = loadfont(142, True)
    family_font = loadfont(49, True)
    small_font = loadfont(27, False)
    tiny_font = loadfont(19, False)

    for frame in range(TOTAL):
        t = frame/FPS
        im = base.copy()
        d = ImageDraw.Draw(im)
        # Fireworks build toward a bright finale.
        for cx,cy,rad,start,col in bursts:
            phase = (t-start)/1.5
            if 0 <= phase <= 1:
                burst(d,cx,cy,rad,phase,col)
        # Gentle drifting gold confetti.
        for i in range(65):
            x = (i*83 + frame*(1+(i%3))) % W
            y = (i*137 + frame*(3+(i%4))) % H
            d.line((x,y,x+5,y+9), fill=(210,160,65), width=2)
        # Header crown and title.
        crown_y = 105 + int(3*math.sin(t*2))
        d.polygon([(325,crown_y+26),(342,crown_y),(357,crown_y+22),(374,crown_y-2),(390,crown_y+26),(390,crown_y+39),(325,crown_y+39)], fill=(255,194,55), outline=(255,235,160))
        centered(d, 170, "Happy New Year", title_font, (255,220,120), 2)
        # Glowing gold year with subtle shimmer.
        glow = int(190 + 45*(.5+.5*math.sin(t*3)))
        centered(d, 285, "2027", year_font, (255,glow,55), 3, (105,52,8))
        # Clock motif centered below year.
        d.ellipse((303,455,417,569), fill=(17,12,10), outline=(255,207,95), width=5)
        d.ellipse((312,464,408,560), outline=(210,165,70), width=2)
        for k in range(12):
            a = 2*math.pi*k/12-math.pi/2
            x1,y1=360+43*math.cos(a),512+43*math.sin(a)
            x2,y2=360+49*math.cos(a),512+49*math.sin(a)
            d.line((x1,y1,x2,y2), fill=(255,220,150), width=2)
        d.line((360,512,360,477), fill=(255,235,180), width=4)
        d.line((360,512,387,512), fill=(255,235,180), width=3)
        d.ellipse((355,507,365,517), fill=(255,210,90))
        # Red family ribbon.
        d.polygon([(78,615),(642,615),(680,680),(642,744),(78,744),(40,680)], fill=(130,10,20), outline=(255,195,75))
        centered(d, 637, "ASUNCION FAMILY", family_font, (255,255,245), 2, (50,0,0))
        centered(d, 790, "Wishing our family", small_font, (255,225,160))
        centered(d, 832, "good health, happiness,", small_font, (255,245,220))
        centered(d, 874, "and more blessings in 2027.", small_font, (255,225,160))
        centered(d, 1085, "LOVE • JOY • TOGETHERNESS", tiny_font, (232,195,112))
        # Gold shimmer sweep along the footer.
        sx = int((t/SECONDS)*W)
        d.line((0,1170,W,1170), fill=(90,57,20), width=2)
        d.ellipse((sx-18,1158,sx+18,1182), fill=(255,215,100))
        im.save(os.path.join(FRAME_DIR, f"frame_{frame:04d}.png"), optimize=True)
        if frame % 48 == 0: print(f"Rendered {frame}/{TOTAL} frames", flush=True)

    cmd = ["ffmpeg","-y","-framerate",str(FPS),"-i",f"{FRAME_DIR}/frame_%04d.png",
           "-c:v","libx264","-preset","veryfast","-crf","20","-pix_fmt","yuv420p",
           "-r",str(FPS),"-movflags","+faststart",OUT]
    print("Encoding MP4...", flush=True)
    subprocess.run(cmd, check=True)
    print(f"Done: {os.path.abspath(OUT)}")

if __name__ == "__main__":
    main()
