"""Paint the cover photo offline with layered curved brush strokes.

After Hertzmann (1998), "Painterly rendering with curved brush strokes of multiple sizes":
each layer blurs the photo to its brush size, finds where the canvas still differs from it,
and lays a stroke there that follows the photo's forms (perpendicular to the colour gradient).
Big brushes block in the scene; small ones only go where detail is missing.

  python3 tools/paint.py public/board/cover-team.webp public/board/cover-strokes.bin [preview.png]

Writes a compact binary stroke list the site replays (src/cover.js), and optionally a preview.
"""
import struct, sys
import numpy as np
import cv2

SRC, OUT = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
W = 1280
RADII = [28, 16, 9, 5, 3]          # brush radii, coarse to fine
T = 22                              # how different (in RGB distance) a spot must be to need paint
MAX_LEN, MIN_LEN, FC = 16, 3, 0.55  # stroke length in steps, minimum, curvature smoothing
PAPER = (227, 237, 242)             # napkin, BGR
rng = np.random.default_rng(7)

img = cv2.imread(SRC, cv2.IMREAD_COLOR)
h0, w0 = img.shape[:2]
H = round(W * h0 / w0)
img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
# a little more colour, and the deepest blacks pulled toward biro navy, like the board's ink
hsv = cv2.cvtColor(img.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
hsv[..., 1] = np.clip(hsv[..., 1] * 1.22, 0, 255)
img = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
lumi = img.mean(axis=2, keepdims=True)
dark = np.clip((70 - lumi) / 70, 0, 1) * 0.45
img = img * (1 - dark) + np.array([74, 44, 38], np.float32) * dark   # BGR of #262c4a
img = np.clip(img * 1.03 + 4, 0, 255)
canvas = np.empty_like(img); canvas[:] = PAPER

strokes = []  # (layer, (b,g,r), [(x,y),...])

for li, R in enumerate(RADII):
    ref = cv2.GaussianBlur(img, (0, 0), sigmaX=max(0.6, R * 0.5))
    lum = cv2.cvtColor(ref.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    gx = cv2.Sobel(lum, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(lum, cv2.CV_32F, 0, 1, ksize=3)
    diff = np.linalg.norm(canvas - ref, axis=2)
    layer = []
    step = max(1, R)
    for y0 in range(0, H, step):
        for x0 in range(0, W, step):
            cell = diff[y0:y0 + step, x0:x0 + step]
            if cell.mean() <= T:
                continue
            iy, ix = np.unravel_index(np.argmax(cell), cell.shape)
            x, y = float(x0 + ix), float(y0 + iy)
            col = ref[int(y), int(x)].copy()
            pts = [(x, y)]
            dx0 = dy0 = 0.0
            for i in range(1, MAX_LEN):
                xi, yi = int(x), int(y)
                if i > MIN_LEN and np.linalg.norm(ref[yi, xi] - canvas[yi, xi]) < np.linalg.norm(ref[yi, xi] - col):
                    break
                gxv, gyv = gx[yi, xi], gy[yi, xi]
                if gxv * gxv + gyv * gyv < 1.0:
                    # flat area: carry on in the same direction, or pick a gentle diagonal
                    if i == 1: dx, dy = 0.7071, 0.7071
                    else: dx, dy = dx0, dy0
                else:
                    dx, dy = -gyv, gxv
                    n = (dx * dx + dy * dy) ** 0.5; dx, dy = dx / n, dy / n
                    if dx0 * dx + dy0 * dy < 0: dx, dy = -dx, -dy
                    if i > 1:
                        dx, dy = FC * dx + (1 - FC) * dx0, FC * dy + (1 - FC) * dy0
                        n = (dx * dx + dy * dy) ** 0.5 or 1; dx, dy = dx / n, dy / n
                x, y = x + R * dx, y + R * dy
                if not (0 <= x < W - 1 and 0 <= y < H - 1):
                    break
                pts.append((x, y)); dx0, dy0 = dx, dy
            layer.append((li, col, pts))
    order = rng.permutation(len(layer))
    for k in order:
        _, col, pts = layer[k]
        # a hand never repeats a colour exactly
        c = np.clip(col + rng.normal(0, 4, 3), 0, 255)
        p = np.array(pts, np.int32).reshape(-1, 1, 2)
        if len(pts) == 1:
            cv2.circle(canvas, (int(pts[0][0]), int(pts[0][1])), R, c.tolist(), -1, cv2.LINE_AA)
        else:
            cv2.polylines(canvas, [p], False, c.tolist(), thickness=2 * R, lineType=cv2.LINE_AA)
            cv2.circle(canvas, tuple(p[0, 0]), R, c.tolist(), -1, cv2.LINE_AA)
            cv2.circle(canvas, tuple(p[-1, 0]), R, c.tolist(), -1, cv2.LINE_AA)
        strokes.append((li, c, pts))
    print(f"layer {li} r={R}: {len(layer)} strokes")

# binary: magic, W, H, layer count, radii, stroke count; per stroke: layer u8, r g b u8, n u8, first (x,y) u16, then n-1 steps (dx,dy) i8
buf = bytearray(b"SEHP")
buf += struct.pack("<HHB", W, H, len(RADII)) + bytes(RADII) + struct.pack("<I", len(strokes))
for li, c, pts in strokes:
    b, g, r = [int(v) for v in c]
    buf += struct.pack("<BBBBB", li, r, g, b, len(pts))
    px, py = int(round(pts[0][0])), int(round(pts[0][1]))
    buf += struct.pack("<HH", px, py)
    for x, y in pts[1:]:   # each step is at most one brush radius, so it fits a signed byte
        nx, ny = int(round(x)), int(round(y))
        buf += struct.pack("<bb", nx - px, ny - py); px, py = nx, ny
open(OUT, "wb").write(buf)
print(f"{len(strokes)} strokes, {len(buf) / 1024:.0f} KB -> {OUT}")
if PREVIEW:
    cv2.imwrite(PREVIEW, canvas.astype(np.uint8))
