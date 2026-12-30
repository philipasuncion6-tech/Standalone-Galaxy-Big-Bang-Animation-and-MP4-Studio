#!/usr/bin/env python3
"""Cinematic, pre-rendered Asuncion Family New Year 2027 fireworks film."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, os, random, subprocess, colorsys
from PIL import ImageChops

W, H = 720, 1280
FPS, SECONDS = 24, 15
TOTAL = FPS * SECONDS
OUT = "Asuncion_Family_Happy_New_Year_2027.mp4"
FRAME_DIR = "frames"
random.seed(2027)

def font_path(bold=False):
    roots = ["/data/data/com.termux/files/usr/share/fonts/TTF",
             "/usr/share/fonts/truetype/dejavu",
             "/usr/share/fonts/truetype/liberation"]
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

def centered(draw, y, text, font, fill, stroke=0, outline=(30,12,2)):
    b = draw.textbbox((0,0), text, font=font, stroke_width=stroke)
    x = (W - (b[2]-b[0])) // 2
    draw.text((x+3,y+5), text, font=font, fill=(0,0,0), stroke_width=stroke+2, stroke_fill=(0,0,0))
    draw.text((x,y), text, font=font, fill=fill, stroke_width=stroke, stroke_fill=outline)

def calligraphy_font(size):
    p = os.path.join("fonts", "GreatVibes-Regular.ttf")
    try:
        return ImageFont.truetype(p, size) if os.path.exists(p) else loadfont(size, False)
    except Exception:
        return loadfont(size, False)

def animated_calligraphy(im, text, font, y, t):
    """Reveal flowing script lettering with a moving jewel-tone color slide."""
    probe = ImageDraw.Draw(im)
    bb = probe.textbbox((0, 0), text, font=font, stroke_width=1)
    tw, th = bb[2]-bb[0], bb[3]-bb[1]
    pad = 18
    mask = Image.new("L", (tw+pad*2, th+pad*2), 0)
    md = ImageDraw.Draw(mask)
    md.text((pad-bb[0], pad-bb[1]), text, font=font, fill=255,
            stroke_width=1, stroke_fill=255)
    # A moving gold halo gives the script a luminous handwritten finish.
    glow = mask.filter(ImageFilter.GaussianBlur(13))
    glow = glow.point(lambda p: int(p*0.72))
    gold = Image.new("RGBA", mask.size, (255, 177, 55, 0))
    gold.putalpha(glow)
    x0 = (W-mask.width)//2
    y0 = y + int(3*math.sin(t*2.2))
    im.alpha_composite(gold, (x0, y0))
    # Flowing spectrum: gold, rose, violet, cyan and emerald slide through the letters.
    grad = Image.new("RGBA", mask.size, (0,0,0,0))
    gd = ImageDraw.Draw(grad)
    palette = [(255,210,95),(255,105,155),(190,115,255),(75,220,255),(80,235,175),(255,210,95)]
    for xx in range(mask.width):
        q = (xx/mask.width*len(palette) + t*0.62) % len(palette)
        k = int(q); f = q-k
        a, b = palette[k], palette[(k+1)%len(palette)]
        col = tuple(int(a[j]*(1-f)+b[j]*f) for j in range(3))
        gd.line((xx,0,xx,mask.height), fill=col+(255,))
    # A bright travelling streak follows the entrance and keeps moving afterward.
    streak = int(((t*0.72) % 1.0) * mask.width)
    gd.line((streak,0,streak,mask.height), fill=(255,250,220,255), width=5)
    gd.line((streak+1,0,streak+1,mask.height), fill=(255,220,130,180), width=9)
    # Reveal from left to right during the first 1.6 seconds.
    reveal = Image.new("L", mask.size, 0)
    rd = ImageDraw.Draw(reveal)
    reveal_w = int(mask.width * min(1.0, max(0.0, t/1.6)))
    rd.rectangle((0,0,reveal_w,mask.height), fill=255)
    final_mask = ImageChops.multiply(mask, reveal)
    grad.putalpha(final_mask)
    im.alpha_composite(grad, (x0, y0))
    # Fine warm edge keeps the calligraphy crisp over the luminous blue scene.
    edge = mask.filter(ImageFilter.MaxFilter(5))
    edge = ImageChops.subtract(edge, mask).point(lambda p: int(p*0.7))
    edge_layer = Image.new("RGBA", mask.size, (255,225,155,0))
    edge_layer.putalpha(edge)
    im.alpha_composite(edge_layer, (x0, y0))

def animated_caption(im, text, font, y, t, color=(255,225,165), stroke=1, scale=1.0):
    """Animate every caption with a gentle float, luminous glow and sliding color sheen."""
    probe = ImageDraw.Draw(im)
    bb = probe.textbbox((0, 0), text, font=font, stroke_width=stroke)
    tw, th = bb[2]-bb[0], bb[3]-bb[1]
    pad = max(8, stroke+5)
    mask = Image.new("L", (tw+pad*2, th+pad*2), 0)
    md = ImageDraw.Draw(mask)
    md.text((pad-bb[0], pad-bb[1]), text, font=font, fill=255,
            stroke_width=stroke, stroke_fill=255)
    x0 = (W-mask.width)//2
    bob = int(3*math.sin(t*2.0 + y*.013))
    y0 = y + bob
    pulse = .72 + .28*(.5+.5*math.sin(t*3.1 + y*.01))
    glow = mask.filter(ImageFilter.GaussianBlur(max(3, int(5*scale))))
    glow = glow.point(lambda p: int(p*.48*pulse))
    halo = Image.new("RGBA", mask.size, (255,190,90,0))
    halo.putalpha(glow)
    im.alpha_composite(halo, (x0,y0))
    grad = Image.new("RGBA", mask.size, (0,0,0,0))
    gd = ImageDraw.Draw(grad)
    palette = [(255,225,145), (255,130,175), (185,145,255),
               (105,225,255), (120,245,190), (255,225,145)]
    shift = t*.48 + y*.0007
    for xx in range(mask.width):
        q = (xx/max(1,mask.width)*len(palette) + shift) % len(palette)
        k, frac = int(q), q-int(q)
        a, b = palette[k], palette[(k+1)%len(palette)]
        col = tuple(int(a[j]*(1-frac)+b[j]*frac) for j in range(3))
        gd.line((xx,0,xx,mask.height), fill=col+(255,))
    # A narrow moving highlight gives the lettering a continuous shimmer.
    sx = int(((t*.32 + .12) % 1.0)*mask.width)
    gd.line((sx,0,sx,mask.height), fill=(255,255,235,255), width=max(2,int(3*scale)))
    grad.putalpha(ImageChops.multiply(mask, mask))
    im.alpha_composite(grad, (x0,y0))
    # Crisp warm outline keeps small captions readable over fireworks.
    outline = Image.new("RGBA", mask.size, (255,235,185,0))
    outline.putalpha(mask.point(lambda p: int(p*.22)))
    im.alpha_composite(outline, (x0,y0))

def fit_calligraphy(text, max_width, preferred=32, minimum=20):
    """Choose a script size that keeps each complete family name inside safe margins."""
    for size in range(preferred, minimum-1, -1):
        font = calligraphy_font(size)
        box = font.getbbox(text)
        if box[2]-box[0] <= max_width:
            return font
    return calligraphy_font(minimum)

def glow_name_segment(im, text, font, x, y, t, color, glow_color=None):
    """Draw a specified-color name with a pulsing halo and moving highlight."""
    glow_color = glow_color or color
    probe = ImageDraw.Draw(im)
    bb = probe.textbbox((0,0), text, font=font, stroke_width=1)
    tw, th = bb[2]-bb[0], bb[3]-bb[1]
    pad = 16
    mask = Image.new("L",(tw+pad*2,th+pad*2),0)
    md = ImageDraw.Draw(mask)
    md.text((pad-bb[0],pad-bb[1]),text,font=font,fill=255,stroke_width=1,stroke_fill=255)
    bob = int(2*math.sin(t*2.4))
    x0, y0 = int(x), int(y+bob)
    pulse = .72 + .28*(.5+.5*math.sin(t*3.2))
    halo = mask.filter(ImageFilter.GaussianBlur(12)).point(lambda p:int(p*.78*pulse))
    layer = Image.new("RGBA",mask.size,tuple(glow_color)+(0,))
    layer.putalpha(halo)
    im.alpha_composite(layer,(x0,y0))
    face = Image.new("RGBA",mask.size,tuple(color)+(0,))
    face.putalpha(mask)
    im.alpha_composite(face,(x0,y0))
    # Gold-white travelling glint, clipped to the lettering.
    glint = Image.new("RGBA",mask.size,(0,0,0,0))
    gd = ImageDraw.Draw(glint)
    sx = int(((t*.42+.15)%1.0)*mask.width)
    gd.rectangle((sx-5,0,sx+5,mask.height),fill=(255,255,220,105))
    glint.putalpha(ImageChops.multiply(glint.getchannel("A"),mask))
    im.alpha_composite(glint,(x0,y0))
    return tw, th

def draw_yellow_tulip(im, x, y, t, scale=1.0):
    """Small animated golden-yellow tulip ornament with stem and leaves."""
    d = ImageDraw.Draw(im)
    sway = 2*math.sin(t*2.1+x*.02)
    cx = x + sway
    top = y
    # stem and two leaves
    d.line((cx,top+18*scale,cx,top+55*scale),fill=(95,205,125,255),width=max(2,int(3*scale)))
    d.ellipse((cx-18*scale,top+34*scale,cx-2*scale,top+43*scale),fill=(75,190,105,245))
    d.ellipse((cx+1*scale,top+41*scale,cx+19*scale,top+50*scale),fill=(95,215,115,245))
    # tulip cup petals, warm yellow with a luminous center
    d.ellipse((cx-12*scale,top+3*scale,cx-2*scale,top+25*scale),fill=(255,205,35,255))
    d.ellipse((cx-5*scale,top, cx+6*scale,top+25*scale),fill=(255,232,75,255))
    d.ellipse((cx+2*scale,top+3*scale,cx+13*scale,top+25*scale),fill=(255,190,20,255))
    d.arc((cx-13*scale,top+3*scale,cx+14*scale,top+27*scale),0,180,fill=(255,248,165,255),width=max(1,int(2*scale)))

def family_couple_signature(im, t, bold_font, script_font):
    """Animated PaFi & Mavi yellow-tulip signature followed by gold ShaWin calligraphy."""
    left = "PaFi ♥ Mavi &"
    heart = "♥"
    left_bb = ImageDraw.Draw(im).textbbox((0,0),left,font=bold_font,stroke_width=1)
    heart_bb = ImageDraw.Draw(im).textbbox((0,0),heart,font=bold_font)
    script_bb = ImageDraw.Draw(im).textbbox((0,0),"ShaWin",font=script_font,stroke_width=1)
    left_w = left_bb[2]-left_bb[0]
    heart_w = heart_bb[2]-heart_bb[0]
    script_w = script_bb[2]-script_bb[0]
    gap = 7
    total = left_w + gap + heart_w + 3 + script_w + gap + heart_w
    x = (W-total)//2
    y = 902
    glow_name_segment(im,left,bold_font,x,y,t,(255,225,65),(255,190,20))
    x2 = x+left_w+gap
    glow_name_segment(im,heart,bold_font,x2,y+2,t,(255,105,165),(255,80,140))
    x3 = x2+heart_w+3
    glow_name_segment(im,"ShaWin",script_font,x3,y-13,t,(255,220,125),(255,165,35))
    x4 = x3+script_w+gap
    glow_name_segment(im,heart,bold_font,x4,y+2,t,(255,105,165),(255,80,140))
    # Yellow tulips frame PaFi & Mavi without crowding the lettering.
    draw_yellow_tulip(im,x-23,y+3,t,.78)
    draw_yellow_tulip(im,x+left_w+4,y+4,t,.62)


def vertical_family_side_label(im, text, side, t, color, glow_color):
    """Animated vertical edge label; rotated lettering stays inside the side safe zone."""
    font = loadfont(25, True)
    probe = ImageDraw.Draw(im)
    bb = probe.textbbox((0,0), text, font=font, stroke_width=1)
    tw, th = bb[2]-bb[0], bb[3]-bb[1]
    pad = 18
    mask = Image.new("L", (tw+pad*2, th+pad*2), 0)
    md = ImageDraw.Draw(mask)
    md.text((pad-bb[0], pad-bb[1]), text, font=font, fill=255,
            stroke_width=1, stroke_fill=255)
    pulse = .72 + .28*(.5+.5*math.sin(t*3.0 + (0 if side=="left" else 1.2)))
    halo = mask.filter(ImageFilter.GaussianBlur(10)).point(lambda p:int(p*.78*pulse))
    layer = Image.new("RGBA", mask.size, tuple(glow_color)+(0,))
    layer.putalpha(halo)
    angle = 90 if side=="left" else -90
    x = 8 if side=="left" else W-mask.height-8
    y = (H-mask.width)//2
    im.alpha_composite(layer.rotate(angle, expand=True), (x,y))
    face = Image.new("RGBA", mask.size, tuple(color)+(0,))
    face.putalpha(mask)
    glint = Image.new("RGBA", mask.size, (0,0,0,0))
    gd = ImageDraw.Draw(glint)
    sx = int(((t*.34 + (.12 if side=="left" else .48)) % 1.0)*mask.width)
    gd.rectangle((sx-5,0,sx+5,mask.height), fill=(255,255,235,135))
    glint.putalpha(ImageChops.multiply(glint.getchannel("A"), mask))
    face = Image.alpha_composite(face, glint)
    rotated = face.rotate(angle, expand=True)
    im.alpha_composite(rotated, (8 if side=="left" else W-rotated.width-8,
                                 (H-rotated.height)//2))


def rolling_family_names(im, t):
    """Neon-blue animated nameplate with luminous gold lettering and a travelling glint."""
    names = [
        ("Philip & Jennifer ♥ James", (255,190,70)),
        ("Jeff & Larnz ♥♥", (90,220,255)),
        ("Kenneth & Joy ♥ Hannah ♥", (100,235,175)),
        ("Febe ♥♥♥ Arsenia", (235,130,255)),
        ("Lenard & Princess", (255,170,95)),
        ("Buboy & Jeremy", (90,225,255)),
        ("Marites & Bebe", (255,125,185)),
        ("Liit & Gwen & fam", (170,145,255)),
        ("Jefoy & family", (110,240,175)),
        ("Kuya Dennis & fam", (255,215,105)),
    ]
    slot = 1.4
    p = t % (slot * len(names))
    idx = int(p // slot)
    local = p - idx*slot
    fade_in = min(1.0, local/.30)
    fade_out = min(1.0, max(0.0, (slot-local)/.38))
    alpha = int(255*fade_in*fade_out)
    # Smooth upward entrance and slight horizontal drift make the name feel alive.
    travel = min(1.0, local/.42)
    y = int(1077 + (1.0-travel)*38 - travel*7)
    label, accent = names[idx]
    font = loadfont(32, True)
    probe = ImageDraw.Draw(im)
    bb = probe.textbbox((0,0), label, font=font, stroke_width=2)
    tw, th = bb[2]-bb[0], bb[3]-bb[1]
    while tw > 610 and getattr(font, "size", 32) > 20:
        font = loadfont(font.size-1, True)
        bb = probe.textbbox((0,0), label, font=font, stroke_width=2)
        tw, th = bb[2]-bb[0], bb[3]-bb[1]
    pad_x, pad_y = 25, 13
    bw, bh = tw+pad_x*2, th+pad_y*2
    slide = int((1.0-travel)*48)
    x = (W-bw)//2 + slide
    # Deep translucent blue glass plate with an animated electric-blue double rim.
    panel = Image.new("RGBA", (W,H), (0,0,0,0))
    pd = ImageDraw.Draw(panel)
    pulse = .72 + .28*(.5+.5*math.sin(t*4.0))
    pd.rounded_rectangle((x,y,x+bw,y+bh), radius=bh//2,
        fill=(2,17,52,int(alpha*.86)),
        outline=(35,185,255,int(alpha*pulse)), width=3)
    pd.rounded_rectangle((x+5,y+5,x+bw-5,y+bh-5), radius=max(8,bh//2-5),
        outline=(85,215,255,int(alpha*.48)), width=1)
    im.alpha_composite(panel)
    # Broad cyan neon halo behind the actual letterforms.
    mask = Image.new("L",(tw+20,th+20),0)
    md = ImageDraw.Draw(mask)
    md.text((10-bb[0],10-bb[1]),label,font=font,fill=255,stroke_width=2,stroke_fill=255)
    glow = mask.filter(ImageFilter.GaussianBlur(12)).point(lambda v:int(v*.92*alpha/255*pulse))
    halo = Image.new("RGBA",mask.size,(25,165,255,0))
    halo.putalpha(glow)
    tx = x+(bw-tw)//2-10
    ty = y+pad_y-bb[1]-10
    im.alpha_composite(halo,(tx,ty))
    # Gold-white face, blue neon outline, with a moving white highlight clipped to the text.
    lettering = Image.new("RGBA",mask.size,(0,0,0,0))
    ld = ImageDraw.Draw(lettering)
    ld.text((10-bb[0],10-bb[1]),label,font=font,
        fill=(255,224,145,alpha),stroke_width=2,
        stroke_fill=(65,195,255,int(alpha*.98)))
    shine = Image.new("RGBA",mask.size,(0,0,0,0))
    sd = ImageDraw.Draw(shine)
    sx = int(((t*.55+.08)%1.0)*mask.width)
    sd.rectangle((sx-7,0,sx+7,mask.height),fill=(255,255,245,int(alpha*.85)))
    shine.putalpha(ImageChops.multiply(shine.getchannel("A"),mask))
    lettering = Image.alpha_composite(lettering,shine)
    im.alpha_composite(lettering,(tx,ty))
    # Small moving cyan sparks travel along the panel's top and bottom edges.
    spark_x = x + int(((t*.75)%1.0)*bw)
    sd2 = ImageDraw.Draw(im)
    sd2.ellipse((spark_x-3,y-4,spark_x+3,y+2),fill=(160,245,255,alpha))
    sd2.ellipse((spark_x-2,y+bh-1,spark_x+2,y+bh+3),fill=(90,205,255,int(alpha*.8)))

def family_credit_slide(im, t, header_font, name_font):
    """Slowly fade separate, safely fitted family-name lines into the New Year film."""
    slides = [
        ("Jennifer F Asuncion", "Philip Asuncion"),
        ("Laarnie F Resurrection", "Jeff Resurrection"),
        ("Kenneth A Fontilar", "Noli Joy Fontilar"),
        ("Febe Fontilar", "James Asuncion"),
        ("Hannah Fontilar", ""),
    ]
    start = 6.0
    duration = 1.8
    if t < start:
        return
    elapsed = t - start
    index = min(len(slides)-1, int(elapsed / duration))
    local = elapsed - index * duration
    fade = max(0.0, min(1.0, local / 0.42, (duration-local) / 0.42))
    layer = Image.new("RGBA", (W,H), (0,0,0,0))
    header = fit_calligraphy("FONTILAR FAMILY", 560, 38, 26)
    animated_calligraphy(layer, "FONTILAR FAMILY", header, 790, t)
    first, second = slides[index]
    first_font = fit_calligraphy(first, 560, 32, 20)
    animated_calligraphy(layer, first, first_font, 850, t + index*0.17)
    if second:
        second_font = fit_calligraphy(second, 560, 32, 20)
        animated_calligraphy(layer, second, second_font, 910, t + index*0.17 + 0.25)
    alpha = layer.getchannel("A").point(lambda p: int(p*fade))
    layer.putalpha(alpha)
    im.alpha_composite(layer)


def make_background():
    """Deep luminous electric-blue New Year backdrop with cyan atmospheric glow."""
    im = Image.new("RGB",(W,H))
    px = im.load()
    cx, cy = W*0.5, H*0.43
    maxr = math.sqrt(cx*cx + (H*0.72)**2)
    for y in range(H):
        for x in range(W):
            # Layered midnight-to-electric-blue gradient with a broad radiant center.
            r = math.sqrt((x-cx)**2 + (y-cy)**2) / maxr
            glow = max(0.0, 1.0-r)
            horizon = max(0.0, 1.0-abs(y-H*.48)/(H*.72))
            wave = .5 + .5*math.sin(x*.012 + y*.004)
            blue = int(28 + 72*glow + 28*horizon + 10*wave)
            green = int(7 + 24*glow + 10*horizon)
            red = int(2 + 9*glow)
            px[x,y] = (min(28,red), min(75,green), min(150,blue))
    # Broad cyan-blue light bloom, softened so captions remain crisp.
    bloom = Image.new("RGBA",(W,H),(0,0,0,0))
    bd = ImageDraw.Draw(bloom)
    for radius, alpha in [(330,18),(250,20),(165,18)]:
        bd.ellipse((W//2-radius,430-radius,W//2+radius,430+radius),
                   fill=(25,135,255,alpha))
    bloom = bloom.filter(ImageFilter.GaussianBlur(70))
    im = Image.alpha_composite(im.convert("RGBA"),bloom).convert("RGB")
    d=ImageDraw.Draw(im)
    # Fine stars and a subtle Milky Way arc.
    for _ in range(260):
        x,y=random.randrange(W),random.randrange(900)
        r=random.choice((1,1,1,2))
        d.ellipse((x-r,y-r,x+r,y+r),fill=random.choice(((95,130,190),(155,170,205),(210,190,145))))
    for i in range(85):
        x=random.randrange(40,680); y=int(390+110*math.sin(x/105))+random.randrange(-90,90)
        d.ellipse((x,y,x+2,y+2),fill=(65,80,130))
    # Colorful layered skyline: illuminated glass towers, neon crowns and varied windows.
    # No opaque horizontal ground band: let the electric-blue gradient continue behind the skyline.
    tower_palette=[(10,42,88),(12,58,105),(20,36,78),(24,52,92),(18,66,92),(35,42,95)]
    window_palette=[(255,205,90),(75,220,255),(255,115,155),(145,125,255),(105,245,190)]
    for idx,x in enumerate(range(-5,W,19)):
        h=random.randint(62,105); w=random.randint(11,18); baseline=1060; top=baseline-h
        body=random.choice(tower_palette)
        d.rectangle((x,top,x+w,baseline),fill=body,outline=(35,105,155))
        d.line((x+2,top+3,x+w-2,top+3),fill=random.choice(window_palette),width=2)
        for wy in range(top+12,baseline-10,15):
            for wx in range(x+3,x+w-2,6):
                if random.random()<.76:
                    d.rectangle((wx,wy,wx+2,wy+5),fill=random.choice(window_palette))
        if idx%4==0:
            d.line((x+w//2,top-12,x+w//2,top),fill=(80,220,255),width=2)
            d.ellipse((x+w//2-2,top-15,x+w//2+2,top-11),fill=(120,235,255))
    return im

def glow_dot(layer, x, y, radius, color, alpha=255):
    d=ImageDraw.Draw(layer)
    c=tuple(color)+(alpha,)
    d.ellipse((x-radius,y-radius,x+radius,y+radius),fill=c)

def firework(layer, cx, cy, radius, age, color, seed):
    """Rich aerial shell: hot flash, dense radial comets, willow tails and glitter falloff."""
    if age < 0 or age > 2.8:
        return
    rng = random.Random(seed)
    d = ImageDraw.Draw(layer)
    fade = max(0.0, min(1.0, (2.8-age)/1.05))
    if age < .16:
        flash = int(220*(1-age/.16))
        d.ellipse((cx-18,cy-18,cx+18,cy+18), fill=(255,250,225,flash))
        d.ellipse((cx-34,cy-34,cx+34,cy+34), outline=(255,235,185,int(flash*.45)), width=3)
    # Layered chrysanthemum shell: varied velocities, gravity, drag and ember tails.
    count = 220
    progress = min(1.0, age/.66)
    style = seed % 3
    for i in range(count):
        ang = 2*math.pi*i/count + rng.uniform(-.022,.022)
        if style == 0:
            speed = radius*rng.uniform(.72,1.10)
        elif style == 1:
            speed = radius*rng.uniform(.58,1.16)
        else:
            speed = radius*rng.uniform(.48,1.18)
        drag = math.exp(-age*(.24 if style == 1 else .42))
        vx = math.cos(ang)*speed*drag
        vy = math.sin(ang)*speed*drag
        drift = rng.uniform(-8,8)
        px = cx + vx*progress + drift*age
        py = cy + vy*progress + (62 if style == 1 else 43)*age*age
        tail = max(.02, 1.0-age/2.8)
        tx = px-math.cos(ang)*speed*.16*tail
        ty = py-math.sin(ang)*speed*.16*tail-5*tail
        alpha = int(238*fade)
        core = tuple(max(0,min(255,int(v*fade))) for v in color)
        d.line((tx,ty,px,py), fill=core+(alpha,), width=2 if i%5 else 3)
        rr = 1 if i%4 else 2
        d.ellipse((px-rr-2,py-rr-2,px+rr+2,py+rr+2), fill=core+(int(55*fade),))
        d.ellipse((px-rr,py-rr,px+rr,py+rr), fill=(255, min(255,int(238*fade+15)), min(255,int(185*fade+60)), alpha))
        if i%2 == 0 and age > .22:
            gx = px + math.sin(i*1.73+age*2.4)*(4+age*5)
            gy = py + 8 + age*17
            d.line((px,py,gx,gy), fill=core+(int(125*fade),), width=1)
            if i%6 == 0:
                d.ellipse((gx-1,gy-1,gx+1,gy+1), fill=(255,244,210,int(225*fade)))
    # Secondary inner ring gives the burst depth instead of a flat star shape.
    if age < 1.45:
        inner_fade = int(190*max(0,(1.45-age)/1.0))
        for i in range(38):
            ang = 2*math.pi*i/38 + .06
            rr = radius*.43*min(1,age/.55)
            px = cx+math.cos(ang)*rr
            py = cy+math.sin(ang)*rr+24*age*age
            d.ellipse((px-2,py-2,px+2,py+2), fill=(255,245,215,inner_fade))
    halo = Image.new("RGBA", layer.size, (0,0,0,0))
    hd = ImageDraw.Draw(halo)
    hr = max(4,int(radius*.23*progress))
    hd.ellipse((cx-hr,cy-hr,cx+hr,cy+hr), fill=tuple(color)+(int(85*fade),))
    layer.alpha_composite(halo.filter(ImageFilter.GaussianBlur(22)))

def draw_firework_rocket(layer, cx, cy, start, t, color):
    """Draw a rising shell with a bright head, fading sparks and a curved smoke trail."""
    lead = t - (start - .82)
    if lead < 0 or lead > .82:
        return
    u = lead / .82
    x = cx + 10*math.sin(u*math.pi*1.4)
    y = cy + 310*(1-u)
    d = ImageDraw.Draw(layer)
    for k in range(15):
        f = k/15
        sx = x - 2*math.sin(u*5+k*.22) - f*2
        sy = y + f*72
        a = int(175*(1-f)*(1-u*.35))
        d.ellipse((sx-2,sy-2,sx+2,sy+2), fill=(255,190,105,a))
    d.ellipse((x-5,y-5,x+5,y+5), fill=(255,250,220,255))
    d.ellipse((x-10,y-10,x+10,y+10), outline=tuple(color)+(150,), width=2)

def draw_comet(layer, x, y, t, color, phase):
    d=ImageDraw.Draw(layer)
    length=145
    x0=x-(t-phase)*180
    y0=y+(t-phase)*90
    for k in range(18):
        f=k/18
        xx=x0-f*length
        yy=y0-f*length*.45
        a=int(190*(1-f))
        d.ellipse((xx-3,yy-3,xx+3,yy+3),fill=color+(a,))
    d.ellipse((x0-7,y0-7,x0+7,y0+7),fill=(255,245,210,255))


def synthesize_firework_audio(path):
    """Create synchronized cinematic firework SFX: rising whistles, deep booms and sparkling crackles."""
    import wave
    from array import array
    import sys
    sr = 44100
    n = sr * SECONDS
    mix = [0.0] * n
    events = [(cx, start, col) for cx, cy, rad, start, col in [
      (105,270,115,1.1,(255,75,95)),(590,300,120,1.7,(80,170,255)),
      (350,190,92,2.6,(255,190,65)),(190,480,105,4.1,(185,100,255)),
      (550,520,125,5.0,(70,230,200)),(360,300,130,6.4,(255,115,65)),
      (95,620,100,8.0,(255,205,75)),(620,650,115,8.4,(120,160,255)),
      (360,245,190,10.7,(255,190,75)),(170,430,130,11.3,(255,80,135)),
      (545,430,135,11.6,(80,210,255)),(360,330,245,12.5,(255,215,105)),
      (120,560,145,13.0,(190,115,255)),(600,560,150,13.0,(100,235,205))]]
    rng = random.Random(20271227)
    for x, start, col in events:
        begin = max(0, int((start-.48)*sr))
        finish = min(n, int((start+1.75)*sr))
        pan = .72 + .28*(x/W)
        for i in range(begin, finish):
            rel = i/sr - start
            v = 0.0
            # Short ascending launch whistle just before each aerial burst.
            if -.48 <= rel < 0:
                u = (rel+.48)/.48
                env = math.sin(math.pi*u)**1.3
                freq = 430 + 950*u
                v += .075*env*math.sin(2*math.pi*freq*rel)
            if rel >= 0:
                # Deep, rounded report with a short sub-bass tail.
                boom_env = math.exp(-rel*4.2)
                v += .42*boom_env*math.sin(2*math.pi*(58+8*math.exp(-rel*5))*rel)
                v += .18*math.exp(-rel*7.0)*math.sin(2*math.pi*112*rel)
                # Broadband explosive rush and glittering crackle.
                noise_env = math.exp(-rel*2.7) * min(1.0, rel*22)
                v += .19*noise_env*rng.uniform(-1,1)
                # Small random spark pops continue after the main burst.
                if rng.random() < .012*math.exp(-rel*1.1):
                    v += rng.choice((-1,1))*rng.uniform(.12,.34)*math.exp(-rel*.7)
            mix[i] += v * (0.88 if x < W/2 else 1.0)
    peak = max(0.001, max(abs(v) for v in mix))
    samples = array('h', (int(max(-1,min(1,v/peak*.88))*32767) for v in mix))
    if sys.byteorder != "little":
        samples.byteswap()
    with wave.open(path, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sr)
        wav.writeframes(samples.tobytes())
    print("Created synchronized fireworks sound effects: " + path, flush=True)

def main():
    os.makedirs(FRAME_DIR,exist_ok=True)
    base=make_background()
    # Timed, staggered bursts: jewel colors and a huge gold finale.
    bursts=[
      (105,270,115,1.1,(255,75,95)),(590,300,120,1.7,(80,170,255)),
      (350,190,92,2.6,(255,190,65)),(190,480,105,4.1,(185,100,255)),
      (550,520,125,5.0,(70,230,200)),(360,300,130,6.4,(255,115,65)),
      (95,620,100,8.0,(255,205,75)),(620,650,115,8.4,(120,160,255)),
      (360,245,190,10.7,(255,190,75)),(170,430,130,11.3,(255,80,135)),
      (545,430,135,11.6,(80,210,255)),(360,330,245,12.5,(255,215,105)),
      (120,560,145,13.0,(190,115,255)),(600,560,150,13.0,(100,235,205))]
    title=loadfont(56,True); year=loadfont(150,True)
    family=loadfont(30,True); script=calligraphy_font(112); credit_header=calligraphy_font(42); credit_name=calligraphy_font(32); small=loadfont(19)
    family_heading=loadfont(36,True)
    couple_font=loadfont(27,True)
    shawin_script=calligraphy_font(58)
    for frame in range(TOTAL):
        t=frame/FPS
        # RGBA overlay keeps every effect pre-rendered into the frame.
        fx=Image.new("RGBA",(W,H),(0,0,0,0))
        for i,(cx,cy,rad,start,col) in enumerate(bursts):
            draw_firework_rocket(fx,cx,cy,start,t,col)
            firework(fx,cx,cy,rad,t-start,col,2027+i*19)
        # Three diagonal comet launches during the build-up.
        for phase,x,y,col in [(3.1,260,330,(255,90,80)),(5.8,470,410,(90,180,255)),(9.2,360,260,(255,205,85))]:
            if phase<=t<=phase+1.05: draw_comet(fx,x,y,t,col,phase)
        # Floating gold dust, with varied paths and twinkle.
        fd=ImageDraw.Draw(fx)
        for i in range(105):
            x=(i*71+frame*(1+i%4))%W
            y=(i*113+frame*(2+i%3))%H
            tw=.45+.55*(.5+.5*math.sin(t*5+i))
            r=1 if i%4 else 2
            fd.ellipse((x-r,y-r,x+r,y+r),fill=(255,205,100,int(170*tw)))
        im=Image.alpha_composite(base.convert("RGBA"),fx)
        d=ImageDraw.Draw(im)
        # Animated ornamental frame and radiant halo behind the year.
        pulse=.5+.5*math.sin(t*2.4)
        d.arc((58,110,662,820),190,350,fill=(160,int(125+70*pulse),55,210),width=3)
        d.arc((80,130,640,800),12,168,fill=(110,100,165,150),width=2)
        # Crown emblem.
        cy=98+int(4*math.sin(t*2))
        d.polygon([(319,cy+36),(332,cy+5),(351,cy+29),(369,cy),(388,cy+36),(388,cy+53),(319,cy+53)],
                  fill=(255,195,55,255),outline=(255,240,170,255))
        animated_caption(im,"Happy New Year",title,165,t,(255,225,145),2,1.15)
        # Shimmering oversized year.
        shimmer=int(190+55*(.5+.5*math.sin(t*4)))
        animated_caption(im,"2027",year,270,t,(255,shimmer,65),4,1.8)
        # Jewel-tone luminous clock with animated second hand and no black face.
        clock_glow=Image.new("RGBA",(W,H),(0,0,0,0))
        cg=ImageDraw.Draw(clock_glow)
        cg.ellipse((294,449,426,581),fill=(35,190,255,90))
        clock_glow=clock_glow.filter(ImageFilter.GaussianBlur(15))
        im=Image.alpha_composite(im,clock_glow)
        d=ImageDraw.Draw(im)
        d.ellipse((300,455,420,575),fill=(22,78,135,235),outline=(255,220,120,255),width=5)
        d.ellipse((310,465,410,565),outline=(75,225,255,255),width=3)
        rim_colors=[(255,105,145),(255,205,90),(100,235,205),(85,190,255),(190,125,255),(255,105,145)]
        for j in range(6):
            d.arc((304,459,416,571),start=j*60,end=(j+1)*60-3,fill=rim_colors[j],width=5)
        for k in range(12):
            a=2*math.pi*k/12-math.pi/2
            tick=(255,220,125,255) if k%3==0 else (130,235,255,255)
            d.line((360+43*math.cos(a),515+43*math.sin(a),360+49*math.cos(a),515+49*math.sin(a)),fill=tick,width=2)
        a=(t/SECONDS)*2*math.pi-math.pi/2
        d.line((360,515,360+36*math.cos(a),515+36*math.sin(a)),fill=(255,120,175,255),width=3)
        d.line((360,515,360+23*math.cos(a+1.1),515+23*math.sin(a+1.1)),fill=(100,245,220,255),width=2)
        d.ellipse((355,510,365,520),fill=(255,230,135,255),outline=(255,255,255,255))
        # New Fontilar and Resurrection heading; original Asuncion colors remain unchanged.
        animated_caption(im,"Fontilar & Resurrection",family_heading,610,t,(255,205,125),2,1.0)
        # Move the Asuncion and Family lettering lower.
        animated_calligraphy(im, "Asuncion", script, 700, t)
        d=ImageDraw.Draw(im)
        animated_caption(im,"F A M I L Y",family,840,t,(255,235,190),1,1.0)
        family_couple_signature(im,t,couple_font,shawin_script)
        # Vertical animated family labels along opposite safe edges.
        vertical_family_side_label(im, "NORCIO FAMILY", "left", t, (105,235,255), (25,150,255))
        vertical_family_side_label(im, "CABANTING FAMILY", "right", t, (255,205,125), (255,105,185))
        # Continuously rotating, individually colored family-name slide below the skyline.
        rolling_family_names(im, t)
        # Soft edge vignette, preserving text brightness.
        im.convert("RGB").save(os.path.join(FRAME_DIR,f"frame_{frame:04d}.png"),optimize=True)
        if frame%60==0: print(f"Rendered {frame}/{TOTAL} frames",flush=True)
    cmd=["ffmpeg","-y","-framerate",str(FPS),"-i",f"{FRAME_DIR}/frame_%04d.png",
         "-c:v","libx264","-preset","veryfast","-crf","19","-pix_fmt","yuv420p",
         "-r",str(FPS),"-movflags","+faststart",OUT]
    print("Encoding MP4...",flush=True)
    subprocess.run(cmd,check=True)
    audio_path = "fireworks_sfx.wav"
    mux_path = "Asuncion_Family_Happy_New_Year_2027_with_audio.mp4"
    synthesize_firework_audio(audio_path)
    subprocess.run(["ffmpeg","-y","-i",OUT,"-i",audio_path,
                    "-map","0:v:0","-map","1:a:0","-c:v","copy",
                    "-c:a","aac","-b:a","192k","-shortest",
                    "-movflags","+faststart",mux_path],check=True)
    os.replace(mux_path, OUT)
    print("Done with synchronized fireworks audio: "+os.path.abspath(OUT),flush=True)

if __name__=="__main__": main()
