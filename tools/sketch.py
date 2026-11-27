"""Turn the cover photo into a pen drawing the site can draw live with p5.brush.

  python3 tools/sketch.py public/board/cover-team.webp public/board/cover-sketch.json [preview.png]

Writes three kinds of marks, in image coordinates (1280 wide):
  lines  — contours traced from the photo's edges, longest first (drawn with a fine pen)
  hatch  — the dark masses (the abayas, a dark laptop), as polygons to hatch
  washes — a few coloured areas (the blue chairs, the tan bag), as polygons for watercolour
"""
import json, sys
import numpy as np
import cv2

SRC, OUT = sys.argv[1], sys.argv[2]
PREVIEW = sys.argv[3] if len(sys.argv) > 3 else None
W = 1280

img = cv2.imread(SRC)
H = round(W * img.shape[0] / img.shape[1])
img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
smooth = cv2.bilateralFilter(img, 9, 60, 9)
gray = cv2.cvtColor(smooth, cv2.COLOR_BGR2GRAY)
hsv = cv2.cvtColor(smooth, cv2.COLOR_BGR2HSV)

def simplify(c, eps):
    a = cv2.approxPolyDP(c, eps, False)
    return [[int(p[0][0]), int(p[0][1])] for p in a]

def length(pts):
    a = np.array(pts, np.float32)
    return float(np.sum(np.linalg.norm(np.diff(a, axis=0), axis=1))) if len(a) > 1 else 0.0

# the drawing floats in white space: an oval vignette, a little right of centre
yy, xx = np.mgrid[0:H, 0:W]
oval = (((xx - W * 0.53) / (W * 0.50)) ** 2 + ((yy - H * 0.48) / (H * 0.56)) ** 2)
inside = (oval < 1).astype(np.uint8)
def keep(pts):
    m = np.array(pts).mean(axis=0).astype(int)
    return oval[min(H - 1, max(0, m[1])), min(W - 1, max(0, m[0]))] < 1.0

# 1. contour lines from edges
edges = cv2.Canny(gray, 40, 110, L2gradient=True)
edges = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, np.ones((2, 2), np.uint8))
cs, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
lines = []
for c in cs:
    pts = simplify(c, 1.6)
    # findContours walks both sides of a thin edge: keep the first half of a closed thin loop
    if len(pts) > 6 and np.linalg.norm(np.array(pts[0]) - np.array(pts[-1])) < 4 and cv2.contourArea(c) < 40:
        pts = pts[: len(pts) // 2 + 1]
    L = length(pts)
    # drop squiggles: short paths that wander far more than they travel (keyboard keys, noise)
    span = float(np.linalg.norm(np.array(pts[0]) - np.array(pts[-1]))) if pts else 0.0
    if L >= 45 and keep(pts) and not (L < 160 and span / L < 0.3):
        lines.append((L, pts))
lines.sort(key=lambda x: -x[0])
lines = [p for _, p in lines[:520]]

def regions(mask, min_area, eps):
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    out = []
    for c in sorted(cs, key=cv2.contourArea, reverse=True):
        if cv2.contourArea(c) < min_area:
            continue
        a = cv2.approxPolyDP(c, eps, True)
        if len(a) >= 3:
            out.append([[int(p[0][0]), int(p[0][1])] for p in a])
    return out

# 2. dark masses to hatch
dark = ((gray < 48) & (oval < 0.82)).astype(np.uint8) * 255
hatch = [{"poly": p, "angle": 38 + (i % 3) * 14} for i, p in enumerate(regions(dark, 1800, 3.0)[:18])]

# 3. coloured washes
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
def mean_color(poly):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 255)
    b, g, r = cv2.mean(img, mask=m)[:3]
    return "#%02x%02x%02x" % (int(r), int(g), int(b))
washes = []
for name, mask, area in [
    ("blue", ((h > 95) & (h < 125) & (s > 70) & (v > 70) & (oval < 1)), 900),
    ("tan", ((h > 8) & (h < 24) & (s > 80) & (v > 90) & (oval < 1)), 900),
    ("violet", ((h > 125) & (h < 150) & (s > 25) & (v > 150) & (oval < 1)), 400),
]:
    for p in regions(mask.astype(np.uint8) * 255, area, 2.5)[:6]:
        washes.append({"name": name, "poly": p, "color": mean_color(p)})

# hatch strokes: parallel lines clipped to each dark region, a little irregular like a hand
hatch_lines = []
rng = np.random.default_rng(3)
for hh in hatch:
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(hh["poly"], np.int32)], 255)
    ang = np.deg2rad(hh["angle"]); dx, dy = np.cos(ang), np.sin(ang); nx, ny = -dy, dx
    cx, cy = W / 2, H / 2
    for off in np.arange(-1500, 1500, 10.0):
        # walk along the line and keep the runs that sit inside the region
        ts = np.arange(-1500, 1500, 2.0)
        xs = cx + nx * off + dx * ts; ys = cy + ny * off + dy * ts
        ok = (xs >= 0) & (xs < W) & (ys >= 0) & (ys < H)
        inside = np.zeros_like(ok)
        inside[ok] = m[ys[ok].astype(int), xs[ok].astype(int)] > 0
        run = None
        for i, v in enumerate(inside):
            if v and run is None: run = i
            if (not v or i == len(inside) - 1) and run is not None:
                if i - run > 6:
                    j = rng.normal(0, 1.2, 4)
                    hatch_lines.append([int(xs[run] + j[0]), int(ys[run] + j[1]), int(xs[i - 1] + j[2]), int(ys[i - 1] + j[3])])
                run = None

data = {"w": W, "h": H, "lines": lines, "hatch": hatch_lines, "washes": washes}
json.dump(data, open(OUT, "w"), separators=(",", ":"))
print(f"{len(lines)} lines, {len(hatch_lines)} hatch strokes, {len(washes)} washes, {len(json.dumps(data, separators=(',', ':'))) // 1024} KB")

if PREVIEW:
    pv = np.full((H, W, 3), (230, 239, 243), np.uint8)
    for w in washes:
        ov = pv.copy(); cv2.fillPoly(ov, [np.array(w["poly"], np.int32)], tuple(int(w["color"][i:i + 2], 16) for i in (5, 3, 1)))
        pv = cv2.addWeighted(ov, 0.45, pv, 0.55, 0)
    for hh in hatch:
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(hh["poly"], np.int32)], 255)
        a = np.deg2rad(hh["angle"]); lay = np.zeros_like(pv)
        for k in range(-W - H, W + H, 11):
            x0, y0 = int(k), 0; x1, y1 = int(k + np.cos(a) * 3000), int(np.sin(a) * 3000)
            cv2.line(lay, (x0, y0), (x1, y1), (255, 255, 255), 1)
        pv[(m > 0) & (lay[..., 0] > 0)] = (60, 45, 38)
    for p in lines:
        cv2.polylines(pv, [np.array(p, np.int32)], False, (50, 40, 34), 1, cv2.LINE_AA)
    cv2.imwrite(PREVIEW, pv)
