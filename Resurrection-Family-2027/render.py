#!/usr/bin/env python3
import math, os, random, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W,H,FPS,SECONDS=1280,720,24,8
OUT="RESURRECTION-FAMILY-2027.mp4"
NAME_LINES=["Jeffrey & Laarnie"]
random.seed(2027)

def font(paths,size):
    for p in paths:
        if os.path.exists(p):
            try: return ImageFont.truetype(p,size)
            except: pass
    return ImageFont.load_default()
script_font=font(["/usr/share/fonts/truetype/freefont/FreeSerif.ttf","/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"],92)
name_font=font(["/usr/share/fonts/truetype/freefont/FreeSerif.ttf","/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"],52)
small_font=font(["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"],22)

# Stable burst layouts; particles animate outward with fading trails.
bursts=[]
palette=[(255,196,55),(40,190,255),(255,65,130),(170,90,255),(80,255,180),(255,110,35)]
for bx,by,delay,col in [(180,210,.2,0),(1060,190,.7,1),(350,390,1.3,2),(930,380,1.8,3),(640,140,2.5,4),(170,470,3.1,5),(1100,470,3.7,0),(640,330,4.4,1)]:
    pts=[]
    for j in range(74):
        a=2*math.pi*j/74+random.uniform(-.04,.04)
        speed=random.uniform(85,190)
        pts.append((a,speed,random.uniform(.0,1.0),random.choice(palette)))
    bursts.append((bx,by,delay,pts))

def centered(draw,text,y,f,fill,stroke=0,sc=(0,0,0)):
    box=draw.textbbox((0,0),text,font=f,stroke_width=stroke)
    x=(W-(box[2]-box[0]))/2
    draw.text((x,y),text,font=f,fill=fill,stroke_width=stroke,stroke_fill=sc)

frames=[]
for frame in range(FPS*SECONDS):
    t=frame/FPS
    im=Image.new("RGB",(W,H),(4,5,20))
    # subtle blue-violet atmospheric glow
    glow=Image.new("RGBA",(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
    for r in range(390,20,-18):
        alpha=max(1,int(9*(1-r/410)))
        gd.ellipse((W/2-r,H/2-r*.62,W/2+r,H/2+r*.62),fill=(18,30,105,alpha))
    im=Image.alpha_composite(im.convert("RGBA"),glow)
    fx=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(fx)
    # fireworks rise then bloom; fading particle tails
    for bx,by,delay,pts in bursts:
        age=t-delay
        if age<0 or age>2.4: continue
        radius=max(0,age)*1.0
        for a,speed,phase,col in pts:
            dist=speed*age
            x=bx+math.cos(a)*dist
            y=by+math.sin(a)*dist+32*age*age
            if 0<=x<W and 0<=y<H:
                fade=max(0,1-age/2.4)
                rr=max(1,int(3*fade))
                d.line((x-math.cos(a)*9,y-math.sin(a)*9,x,y),fill=(*col,int(180*fade)),width=2)
                d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=(*col,int(255*fade)))
        # rising launch trail
        if age<.55:
            lx=bx; ly=min(H,by+210-age*350)
            d.line((lx,ly+100,lx,ly),fill=(180,205,255,150),width=2)
    im=Image.alpha_composite(im,fx.filter(ImageFilter.GaussianBlur(.35)))
    # title glow and metallic lettering
    title="RESURRECTION"
    title2="FAMILY 2027"
    pulse=.75+.25*math.sin(t*4)
    layer=Image.new("RGBA",(W,H),(0,0,0,0)); ld=ImageDraw.Draw(layer)
    centered(ld,title,235,script_font,(255,225,125,255),2,(120,65,0))
    centered(ld,title2,355,font(["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],66),(255,205,65,255),2,(100,45,0))
    im=Image.alpha_composite(im,layer.filter(ImageFilter.GaussianBlur(11)))
    im=Image.alpha_composite(im,layer)
    d=ImageDraw.Draw(im)
    # shimmer sweep across title
    sx=int((t/SECONDS)*1500-120)
    d.line((sx,230,sx+180,455),fill=(255,255,220,95),width=5)
    # names
    name_y=485
    for idx,name in enumerate(NAME_LINES):
        centered(d,name,name_y+idx*60,name_font,(255,238,180,255),2,(80,35,0))
    centered(d,"GOLD • LIGHT • CELEBRATION",635,small_font,(110,190,255,220))
    frames.append(im.convert("RGB"))

# Stream frames to ffmpeg as a high-quality H.264 MP4.
cmd=["ffmpeg","-y","-f","rawvideo","-vcodec","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-an","-c:v","libx264","-preset","medium","-crf","19","-pix_fmt","yuv420p","-movflags","+faststart",OUT]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
try:
    for im in frames: p.stdin.write(im.tobytes())
finally:
    p.stdin.close()
if p.wait()!=0: raise SystemExit("ffmpeg render failed")
print(f"Rendered {OUT} ({W}x{H}, {FPS} fps, {SECONDS}s)")
