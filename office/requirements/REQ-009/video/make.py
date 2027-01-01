#!/usr/bin/env python3
"""Generate a silent ~36 s looping walkthrough video of the HuDa app.

Reads stills from office/requirements/REQ-009/video/stills/ (786x1704, 2x)
and pipes raw RGB frames to ffmpeg to produce:
  - office/requirements/REQ-009/video/out/huda-app.mp4 (590x1278, 30 fps, H.264)
  - office/requirements/REQ-009/video/out/poster.webp (Asr screen)
"""

from __future__ import annotations

import math
import os
import subprocess
from pathlib import Path
from typing import Callable, Optional

from PIL import Image, ImageDraw, ImageFont

# Design canvas is 393x852; stills are 2x (786x1704).
DESIGN_W = 393
DESIGN_H = 852
SCALE = 2
W = DESIGN_W * SCALE  # 786
H = DESIGN_H * SCALE  # 1704

OUT_W = 590
OUT_H = 1278
FPS = 30

# Only the card band slides during prayer swipes; header & tab bar stay still.
BAND_TOP = 128 * SCALE
BAND_BOTTOM = 758 * SCALE

BASE_DIR = Path(__file__).resolve().parent
STILLS_DIR = BASE_DIR / "stills"
OUT_DIR = BASE_DIR / "out"
OUT_MP4 = OUT_DIR / "huda-app.mp4"
OUT_POSTER = OUT_DIR / "poster.webp"

# Tap positions in design px (393x852), read off the 2x stills.
POS_SET_TIME = (196, 698)
POS_LEAVE_PILL = (196, 698)
POS_TICK = (145, 586)
POS_LEAVE_SHEET_CHECK = (355, 90)
POS_HEART = (196, 420)
POS_TASBIH_BACK = (38, 80)
POS_TAB_PRAYERS = (238, 793)
POS_TAB_TASBIH = (321, 793)

# Bottom sheet top y in design px.
LEAVE_SHEET_TOP = 52


def sx(x: float) -> float:
    return x * SCALE


def sy(y: float) -> float:
    return y * SCALE


def ease_in_out(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    inv = 1.0 - t
    return 1.0 - inv * inv * inv


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/SFNSDisplay.ttf",
        "/System/Library/Fonts/HelveticaNeue.ttc",
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def load_still(name: str) -> Image.Image:
    path = STILLS_DIR / f"{name}.png"
    img = Image.open(path).convert("RGBA")
    if img.size != (W, H):
        img = img.resize((W, H), Image.Resampling.LANCZOS)
    return img


def make_rounded_top_mask(width: int, height: int, radius: int) -> Image.Image:
    mask = Image.new("L", (width, height), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, width - 1, height + radius), radius=radius, fill=255)
    return mask


def build_home_screen() -> tuple[Image.Image, tuple[int, int, int, int]]:
    """Draw the dark green phone home screen with 4:14 clock, blank tiles, dock, and HuDa icon."""
    # Vertical gradient #0f3a2e -> #07201a
    top_rgb = (0x0F, 0x3A, 0x2E)
    bot_rgb = (0x07, 0x20, 0x1A)
    grad = Image.new("RGB", (1, H))
    for y in range(H):
        t = y / max(1, H - 1)
        r = int(round(top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t))
        g = int(round(top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t))
        b = int(round(top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t))
        grad.putpixel((0, y), (r, g, b))
    canvas = grad.resize((W, H), Image.Resampling.NEAREST).convert("RGBA")

    # Soft subtle radial glow behind the clock area (pure ambient depth, no decorations)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-120, 40, W + 120, 680), fill=(46, 130, 102, 42))
    gd.ellipse((140, 820, W + 240, 1500), fill=(217, 184, 113, 18))
    canvas = Image.alpha_composite(canvas, glow)

    draw = ImageDraw.Draw(canvas)

    # Status bar: "4:14" left + simple signal bars & battery pill right
    status_font = load_font(30, bold=True)
    draw.text((sx(36), sy(20)), "4:14", font=status_font, fill=(245, 241, 232, 235))

    # Minimal signal bars
    bx = sx(307)
    by_base = sy(37)
    for i, bh in enumerate((6, 9, 12, 15)):
        x0 = bx + i * sx(5.5)
        draw.rounded_rectangle(
            (x0, by_base - sy(bh), x0 + sx(3.5), by_base),
            radius=2,
            fill=(245, 241, 232, 225),
        )
    # Minimal battery outline
    bat_x = sx(336)
    bat_y = sy(24)
    draw.rounded_rectangle((bat_x, bat_y, bat_x + sx(25), bat_y + sy(12)), radius=6, outline=(245, 241, 232, 190), width=2)
    draw.rounded_rectangle((bat_x + 4, bat_y + 4, bat_x + sx(21), bat_y + sy(12) - 4), radius=3, fill=(245, 241, 232, 225))
    draw.rounded_rectangle((bat_x + sx(26.5), bat_y + sy(3.5), bat_x + sx(29), bat_y + sy(8.5)), radius=2, fill=(245, 241, 232, 190))

    # Big clock "4:14"
    clock_font = load_font(148, bold=False)
    clock_text = "4:14"
    cb = draw.textbbox((0, 0), clock_text, font=clock_font)
    cw = cb[2] - cb[0]
    draw.text(((W - cw) / 2 - cb[0], sy(108) - cb[1]), clock_text, font=clock_font, fill=(250, 248, 242, 245))

    # 4-column grid of blank rounded tiles + HuDa icon at (row=2, col=1)
    tile_sz = int(sx(62))
    gap_x = int(sx(24))
    gap_y = int(sy(36))
    grid_w = 4 * tile_sz + 3 * gap_x
    grid_x0 = (W - grid_w) // 2
    grid_y0 = int(sy(266))
    radius = int(sx(15))

    huda_row, huda_col = 2, 1
    huda_box = (0, 0, 0, 0)
    label_font = load_font(24, bold=False)

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)

    for row in range(4):
        for col in range(4):
            x0 = grid_x0 + col * (tile_sz + gap_x)
            y0 = grid_y0 + row * (tile_sz + gap_y)
            x1 = x0 + tile_sz
            y1 = y0 + tile_sz
            if row == huda_row and col == huda_col:
                huda_box = (x0, y0, x1, y1)
                # Subtle shadow under HuDa icon
                od.rounded_rectangle(
                    (x0 - 2, y0 + 6, x1 + 2, y1 + 10),
                    radius=radius + 2,
                    fill=(0, 0, 0, 95),
                )
            else:
                od.rounded_rectangle(
                    (x0, y0, x1, y1),
                    radius=radius,
                    fill=(255, 255, 255, 28),
                    outline=(255, 255, 255, 20),
                    width=2,
                )

    # Bottom dock pill with 4 blank rounded tiles
    dock_pad_x = int(sx(18))
    dock_pad_y = int(sy(15))
    dock_w = grid_w + dock_pad_x * 2
    dock_h = tile_sz + dock_pad_y * 2
    dock_x0 = (W - dock_w) // 2
    dock_y0 = int(sy(730))
    od.rounded_rectangle(
        (dock_x0, dock_y0, dock_x0 + dock_w, dock_y0 + dock_h),
        radius=int(sx(28)),
        fill=(255, 255, 255, 24),
        outline=(255, 255, 255, 26),
        width=2,
    )
    for col in range(4):
        x0 = grid_x0 + col * (tile_sz + gap_x)
        y0 = dock_y0 + dock_pad_y
        od.rounded_rectangle(
            (x0, y0, x0 + tile_sz, y0 + tile_sz),
            radius=radius,
            fill=(255, 255, 255, 34),
            outline=(255, 255, 255, 22),
            width=2,
        )

    # Bottom home indicator bar
    ind_w = int(sx(134))
    ind_h = int(sy(5))
    ind_x0 = (W - ind_w) // 2
    ind_y0 = int(sy(834))
    od.rounded_rectangle((ind_x0, ind_y0, ind_x0 + ind_w, ind_y0 + ind_h), radius=ind_h, fill=(245, 241, 232, 160))

    canvas = Image.alpha_composite(canvas, overlay)

    # Place HuDa icon inside a crisp ivory rounded square with gold trim
    x0, y0, x1, y1 = huda_box
    icon_tile = Image.new("RGBA", (tile_sz, tile_sz), (0, 0, 0, 0))
    itd = ImageDraw.Draw(icon_tile)
    itd.rounded_rectangle((0, 0, tile_sz - 1, tile_sz - 1), radius=radius, fill=(251, 249, 244, 255))
    huda_icon = Image.open(STILLS_DIR / "huda-icon.webp").convert("RGBA")
    inner_sz = int(tile_sz * 0.84)
    huda_icon.thumbnail((inner_sz, inner_sz), Image.Resampling.LANCZOS)
    ix = (tile_sz - huda_icon.width) // 2
    iy = (tile_sz - huda_icon.height) // 2
    icon_tile.alpha_composite(huda_icon, (ix, iy))
    itd.rounded_rectangle((1, 1, tile_sz - 2, tile_sz - 2), radius=radius, outline=(217, 184, 113, 210), width=3)
    canvas.alpha_composite(icon_tile, (x0, y0))

    # Label "HuDa" beneath the icon
    draw = ImageDraw.Draw(canvas)
    lb = draw.textbbox((0, 0), "HuDa", font=label_font)
    lw = lb[2] - lb[0]
    lx = (x0 + x1 - lw) / 2 - lb[0]
    ly = y1 + sy(6) - lb[1]
    draw.text((lx, ly), "HuDa", font=label_font, fill=(245, 241, 232, 245))

    return canvas, huda_box


def draw_touch(frame: Image.Image, x: float, y: float, progress: float, radius_dp: float = 20.0) -> Image.Image:
    """Draw a soft translucent touch dot with an expanding ripple ring (progress in [0, 1])."""
    p = max(0.0, min(1.0, progress))
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx, cy = sx(x), sy(y)

    # Expanding outer ring
    ring_r = sx(radius_dp) * (0.85 + 1.35 * ease_out_cubic(p))
    ring_a = int(170 * (1.0 - p))
    if ring_a > 2:
        d.ellipse(
            (cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r),
            outline=(255, 255, 255, ring_a),
            width=4,
        )
        d.ellipse(
            (cx - ring_r - 2, cy - ring_r - 2, cx + ring_r + 2, cy + ring_r + 2),
            outline=(15, 46, 37, int(ring_a * 0.45)),
            width=2,
        )

    # Soft inner dot (presses in, then fades out)
    dot_env = math.sin(math.pi * min(1.0, p / 0.85)) if p < 0.85 else 0.0
    dot_r = sx(radius_dp) * (0.78 + 0.12 * (1.0 - p))
    dot_a = int(130 * dot_env)
    if dot_a > 2:
        d.ellipse(
            (cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r),
            fill=(255, 255, 255, dot_a),
            outline=(15, 46, 37, int(dot_a * 0.55)),
            width=3,
        )

    return Image.alpha_composite(frame, layer)


def draw_finger_drag(frame: Image.Image, x: float, y: float, alpha_scale: float = 1.0) -> Image.Image:
    """Draw a soft round finger mark during horizontal card swipe."""
    a = max(0.0, min(1.0, alpha_scale))
    if a <= 0.01:
        return frame
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx, cy = sx(x), sy(y)
    r = sx(22)
    d.ellipse(
        (cx - r - 6, cy - r - 6, cx + r + 6, cy + r + 6),
        fill=(15, 46, 37, int(45 * a)),
    )
    d.ellipse(
        (cx - r, cy - r, cx + r, cy + r),
        fill=(255, 255, 255, int(145 * a)),
        outline=(255, 255, 255, int(225 * a)),
        width=4,
    )
    return Image.alpha_composite(frame, layer)


def compose_app_zoom(home: Image.Image, app: Image.Image, huda_box: tuple[int, int, int, int], t: float, opening: bool) -> Image.Image:
    """Zoom the app screen out of (or back into) the HuDa home icon."""
    e = ease_in_out(t) if opening else (1.0 - ease_in_out(t))
    x0, y0, x1, y1 = huda_box
    cx = (x0 + x1) / 2.0
    cy = (y0 + y1) / 2.0
    start_w = float(x1 - x0)
    start_h = float(y1 - y0)

    cur_w = max(8, int(round(start_w + (W - start_w) * e)))
    cur_h = max(8, int(round(start_h + (H - start_h) * e)))
    cur_x = int(round(cx + (W / 2.0 - cx) * e - cur_w / 2.0))
    cur_y = int(round(cy + (H / 2.0 - cy) * e - cur_h / 2.0))
    rad = int(round(sx(15) * (1.0 - e)))

    out = home.copy()
    scaled = app.resize((cur_w, cur_h), Image.Resampling.BILINEAR)
    if rad > 1:
        mask = Image.new("L", (cur_w, cur_h), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, cur_w - 1, cur_h - 1), radius=rad, fill=255)
        scaled.putalpha(mask)
    if e < 0.25:
        fade = e / 0.25
        alpha = scaled.getchannel("A").point(lambda v: int(v * fade))
        scaled.putalpha(alpha)
    out.alpha_composite(scaled, (cur_x, cur_y))
    return out


def compose_card_swipe(
    img_from: Image.Image,
    img_to: Image.Image,
    t: float,
    direction_right: bool,
) -> Image.Image:
    """Slide only the card band (y=BAND_TOP..BAND_BOTTOM).

    direction_right=True: finger moves RIGHT, img_from exits RIGHT, img_to enters from LEFT.
    direction_right=False: finger moves LEFT, img_from exits LEFT, img_to enters from RIGHT.
    """
    e = ease_in_out(t)
    shift = int(round(W * e))
    band_h = BAND_BOTTOM - BAND_TOP

    out = img_from.copy()
    band_from = img_from.crop((0, BAND_TOP, W, BAND_BOTTOM))
    band_to = img_to.crop((0, BAND_TOP, W, BAND_BOTTOM))
    band = Image.new("RGBA", (W, band_h), (255, 255, 255, 255))

    if direction_right:
        band.paste(band_from, (shift, 0))
        band.paste(band_to, (shift - W, 0))
        finger_x = 95.0 + 210.0 * e
    else:
        band.paste(band_from, (-shift, 0))
        band.paste(band_to, (W - shift, 0))
        finger_x = 305.0 - 210.0 * e

    out.paste(band, (0, BAND_TOP))
    alpha_env = math.sin(math.pi * min(1.0, max(0.0, t)))
    out = draw_finger_drag(out, finger_x, 420.0, alpha_scale=min(1.0, alpha_env * 1.6))
    return out


def compose_sheet_slide(
    behind: Image.Image,
    sheet_full: Image.Image,
    sheet_top_dp: int,
    t: float,
    opening: bool,
) -> Image.Image:
    """Slide a bottom sheet up (or down) while crossfading the background to dimmed."""
    e = ease_in_out(t) if opening else (1.0 - ease_in_out(t))
    top_y = int(sy(sheet_top_dp))
    sheet_h = H - top_y
    rad = int(sx(28))

    # Dim behind by blending with sheet_full's own dimmed upper area (matches exact final frame).
    bg_target = sheet_full.crop((0, 0, W, top_y))
    bg_base = behind.crop((0, 0, W, top_y))
    bg_blend = Image.blend(bg_base, bg_target, e)

    out = Image.blend(behind, sheet_full, e * 0.25)
    out.paste(bg_blend, (0, 0))

    # Also darken the lower background area under the sliding sheet
    dim_layer = Image.new("RGBA", (W, H), (8, 27, 22, int(95 * e)))
    out = Image.alpha_composite(out, dim_layer)

    # Restore exact top blended background above the sheet top for crispness
    out.paste(bg_blend, (0, 0))

    # Slide the sheet crop from H -> top_y
    cur_y = int(round(H - sheet_h * e))
    if cur_y < H:
        sheet_crop = sheet_full.crop((0, top_y, W, H)).copy()
        mask = make_rounded_top_mask(W, sheet_h, rad)
        sheet_crop.putalpha(mask)
        out.alpha_composite(sheet_crop, (0, cur_y))
    return out


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # Load all stills used in the walkthrough
    stills = {
        name: load_still(name)
        for name in (
            "asr-ask",
            "asr-ask-reminded",
            "dhuhr-ask",
            "fajr-missed",
            "tahajjud-missed",
            "asr-leave-soon",
            "leave-time",
            "asr-done-masjid",
            "maghrib-set",
            "schedule",
        )
    }
    tasbih_stills = [load_still(f"tasbih-{n}") for n in range(34)]

    home, huda_box = build_home_screen()
    huda_center_dp = (
        (huda_box[0] + huda_box[2]) / (2.0 * SCALE),
        (huda_box[1] + huda_box[3]) / (2.0 * SCALE),
    )

    # Save poster.webp (the Asr screen at 590x1278)
    poster = stills["asr-ask"].convert("RGB").resize((OUT_W, OUT_H), Image.Resampling.LANCZOS)
    poster.save(OUT_POSTER, format="WEBP", quality=88)

    # Build frame emitter piped straight to ffmpeg
    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{W}x{H}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-an",
        "-vf",
        f"scale={OUT_W}:{OUT_H}:flags=lanczos",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "slow",
        "-crf",
        "24",
        "-movflags",
        "+faststart",
        str(OUT_MP4),
    ]

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    pipe = proc.stdin
    frame_count = 0

    def emit(img: Image.Image) -> None:
        nonlocal frame_count
        pipe.write(img.convert("RGB").tobytes())
        frame_count += 1

    def hold(img: Image.Image, seconds: float) -> None:
        n = max(1, int(round(seconds * FPS)))
        raw = img.convert("RGB").tobytes()
        nonlocal frame_count
        for _ in range(n):
            pipe.write(raw)
            frame_count += 1

    def tap(img: Image.Image, pos: tuple[float, float], seconds: float = 0.4, radius_dp: float = 20.0) -> None:
        n = max(1, int(round(seconds * FPS)))
        for i in range(n):
            p = i / max(1, n - 1)
            emit(draw_touch(img, pos[0], pos[1], p, radius_dp=radius_dp))

    def crossfade(a: Image.Image, b: Image.Image, seconds: float = 0.3) -> None:
        n = max(1, int(round(seconds * FPS)))
        for i in range(n):
            t = ease_in_out((i + 1) / n)
            emit(Image.blend(a, b, t))

    def animate(seconds: float, fn: Callable[[float], Image.Image]) -> None:
        n = max(1, int(round(seconds * FPS)))
        for i in range(n):
            t = (i + 1) / n
            emit(fn(t))

    # 1. Home screen, tap HuDa icon -> asr-ask (hold 2 s)
    hold(home, 1.2)
    tap(home, huda_center_dp, seconds=0.4, radius_dp=24.0)
    animate(0.4, lambda t: compose_app_zoom(home, stills["asr-ask"], huda_box, t, opening=True))
    hold(stills["asr-ask"], 2.0)

    # 2. Swipe right to earlier cards: asr-ask -> dhuhr-ask -> fajr-missed (2 s) -> tahajjud-missed (1.6 s)
    animate(0.45, lambda t: compose_card_swipe(stills["asr-ask"], stills["dhuhr-ask"], t, direction_right=True))
    hold(stills["dhuhr-ask"], 1.2)
    animate(0.45, lambda t: compose_card_swipe(stills["dhuhr-ask"], stills["fajr-missed"], t, direction_right=True))
    hold(stills["fajr-missed"], 2.0)
    animate(0.45, lambda t: compose_card_swipe(stills["fajr-missed"], stills["tahajjud-missed"], t, direction_right=True))
    hold(stills["tahajjud-missed"], 1.6)

    # 3. Three quick swipes back (finger LEFT) -> asr-ask
    animate(0.28, lambda t: compose_card_swipe(stills["tahajjud-missed"], stills["fajr-missed"], t, direction_right=False))
    hold(stills["fajr-missed"], 0.14)
    animate(0.28, lambda t: compose_card_swipe(stills["fajr-missed"], stills["dhuhr-ask"], t, direction_right=False))
    hold(stills["dhuhr-ask"], 0.14)
    animate(0.28, lambda t: compose_card_swipe(stills["dhuhr-ask"], stills["asr-ask"], t, direction_right=False))
    hold(stills["asr-ask"], 0.9)

    # 4. Set the time -> asr-leave-soon -> leave-time sheet -> tick closes it -> asr-leave-soon -> asr-ask-reminded
    tap(stills["asr-ask"], POS_SET_TIME, seconds=0.4, radius_dp=18.0)
    crossfade(stills["asr-ask"], stills["asr-leave-soon"], seconds=0.25)
    hold(stills["asr-leave-soon"], 1.6)
    tap(stills["asr-leave-soon"], POS_LEAVE_PILL, seconds=0.4, radius_dp=18.0)
    animate(
        0.38,
        lambda t: compose_sheet_slide(stills["asr-leave-soon"], stills["leave-time"], LEAVE_SHEET_TOP, t, opening=True),
    )
    hold(stills["leave-time"], 2.5)
    tap(stills["leave-time"], POS_LEAVE_SHEET_CHECK, seconds=0.4, radius_dp=19.0)
    animate(
        0.34,
        lambda t: compose_sheet_slide(stills["asr-leave-soon"], stills["leave-time"], LEAVE_SHEET_TOP, t, opening=False),
    )
    hold(stills["asr-leave-soon"], 0.55)
    crossfade(stills["asr-leave-soon"], stills["asr-ask-reminded"], seconds=0.3)
    hold(stills["asr-ask-reminded"], 0.6)

    # 5. Tap the tick on asr-ask-reminded -> crossfade straight to asr-done-masjid (hold 2 s)
    tap(stills["asr-ask-reminded"], POS_TICK, seconds=0.4, radius_dp=20.0)
    crossfade(stills["asr-ask-reminded"], stills["asr-done-masjid"], seconds=0.3)
    hold(stills["asr-done-masjid"], 2.0)

    # 6. Swipe to the NEXT card maghrib-set (finger LEFT, new card enters from the right), hold 2 s
    animate(0.45, lambda t: compose_card_swipe(stills["asr-done-masjid"], stills["maghrib-set"], t, direction_right=False))
    hold(stills["maghrib-set"], 2.0)

    # 7. Tap Tasbih tab on maghrib-set -> tasbih-0 (1 s), 3 slow taps (-1, -2, -3), fast 4..33 (~2.5 s)
    tap(stills["maghrib-set"], POS_TAB_TASBIH, seconds=0.4, radius_dp=18.0)
    crossfade(stills["maghrib-set"], tasbih_stills[0], seconds=0.3)
    hold(tasbih_stills[0], 1.0)
    for n in (1, 2, 3):
        tap(tasbih_stills[n - 1], POS_HEART, seconds=0.36, radius_dp=24.0)
        crossfade(tasbih_stills[n - 1], tasbih_stills[n], seconds=0.14)
        hold(tasbih_stills[n], 0.45)

    # Fast run through every still 4..33 over 2.50 s (75 frames) with soft crossfades and periodic touch marks
    fast_total_frames = 75
    ripple_len = 10
    ripple_starts = {0, 15, 30, 45, 60}
    active_ripple_start: Optional[int] = None
    step_idx = 0
    for count in range(4, 34):
        n_frames = 2 if (count % 2 == 0) else 3  # 15*2 + 15*3 = 75 frames = 2.50 s
        prev_img = tasbih_stills[count - 1]
        cur_img = tasbih_stills[count]
        for f in range(n_frames):
            if step_idx in ripple_starts:
                active_ripple_start = step_idx
            alpha = (f + 1) / n_frames
            frame = Image.blend(prev_img, cur_img, ease_in_out(alpha)) if alpha < 1.0 else cur_img
            if active_ripple_start is not None:
                rp = (step_idx - active_ripple_start) / max(1, ripple_len - 1)
                if rp <= 1.0:
                    frame = draw_touch(frame, POS_HEART[0], POS_HEART[1], rp, radius_dp=24.0)
                else:
                    active_ripple_start = None
            emit(frame)
            step_idx += 1
    assert step_idx == fast_total_frames
    hold(tasbih_stills[33], 1.5)

    # 8. Tasbih back button -> maghrib-set, tap Prayers tab -> schedule (2.5 s)
    tap(tasbih_stills[33], POS_TASBIH_BACK, seconds=0.4, radius_dp=18.0)
    crossfade(tasbih_stills[33], stills["maghrib-set"], seconds=0.3)
    hold(stills["maghrib-set"], 0.25)
    tap(stills["maghrib-set"], POS_TAB_PRAYERS, seconds=0.4, radius_dp=18.0)
    crossfade(stills["maghrib-set"], stills["schedule"], seconds=0.3)
    hold(stills["schedule"], 2.5)

    # 9. No Quran screen; return from schedule to the home screen so the loop joins cleanly
    animate(0.45, lambda t: compose_app_zoom(home, stills["schedule"], huda_box, t, opening=False))
    hold(home, 0.55)

    pipe.close()
    ret = proc.wait()
    if ret != 0:
        raise SystemExit(f"ffmpeg exited with status {ret}")

    duration = frame_count / FPS
    mp4_bytes = OUT_MP4.stat().st_size
    poster_bytes = OUT_POSTER.stat().st_size
    print(f"Frames: {frame_count} ({duration:.2f} s @ {FPS} fps)")
    print(f"MP4:    {OUT_MP4} ({mp4_bytes / (1024 * 1024):.2f} MB)")
    print(f"Poster: {OUT_POSTER} ({poster_bytes / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
