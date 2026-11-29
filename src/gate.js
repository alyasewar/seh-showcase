// Exactly 3 unique collectible vintage stamps (never repeated).
// Placement is computed dynamically against live element bounds so a stamp NEVER overlaps text, buttons, or artwork.
const UNIQUE_STAMPS = [
  {
    id: "readonly",
    src: "./cover/print-readonly.webp",
    kind: "ink",
    rot: -8,
    w: 164,
    h: 124,
    opacity: 0.92,
  },
  {
    id: "airmail",
    src: "./cover/print-airmail.webp",
    kind: "postage",
    rot: 7,
    w: 152,
    h: 118,
    opacity: 0.98,
  },
  {
    id: "passed",
    src: "./cover/print-passed.webp",
    kind: "ink",
    rot: -6,
    w: 168,
    h: 98,
    opacity: 0.9,
  },
];

// Candidate anchor spots (percentage of .gate-sheet width & height) tested in order for zero collision.
const CANDIDATE_SLOTS = [
  { x: 0.10, y: 0.16 }, // upper-left margin
  { x: 0.89, y: 0.16 }, // upper-right margin
  { x: 0.89, y: 0.82 }, // lower-right corner
  { x: 0.11, y: 0.82 }, // lower-left corner
  { x: 0.54, y: 0.18 }, // upper-center corridor (wide desktop)
  { x: 0.55, y: 0.50 }, // mid-center corridor (wide desktop)
  { x: 0.52, y: 0.83 }, // lower-center corridor
  { x: 0.88, y: 0.48 }, // mid-right margin
  { x: 0.10, y: 0.50 }, // mid-left margin
];

function rectsOverlap(a, b, pad = 12) {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  );
}

function findSafeSpot(sheet, stamp, occupiedRects) {
  const sr = sheet.getBoundingClientRect();
  if (sr.width < 680) return null; // narrow mobile uses the neat collector tray below the collage

  const obstacles = [
    ...sheet.querySelectorAll(".gate-mast, .gate-foot, .gate-kicker, .gate-title, .gate-sub, .gate-sculpts, .gate-collage"),
  ].map((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left - sr.left,
      right: r.right - sr.left,
      top: r.top - sr.top,
      bottom: r.bottom - sr.top,
    };
  }).concat(occupiedRects);

  const halfW = stamp.w / 2;
  const halfH = stamp.h / 2;
  const edgePad = 14;

  for (const slot of CANDIDATE_SLOTS) {
    const cx = slot.x * sr.width;
    const cy = slot.y * sr.height;
    const box = {
      left: cx - halfW,
      right: cx + halfW,
      top: cy - halfH,
      bottom: cy + halfH,
    };
    if (box.left < edgePad || box.right > sr.width - edgePad || box.top < 62 || box.bottom > sr.height - 54) {
      continue;
    }
    const collides = obstacles.some((obs) => rectsOverlap(box, obs, 12));
    if (!collides) {
      return { cx, cy, box };
    }
  }
  return null;
}

export function initGate(gate, { reduce }) {
  gate.inert = false;   // a previous release leaves the cover inert; showing it again must make it usable
  const outside = [...document.body.children].filter((element) => element !== gate && element instanceof HTMLElement && !element.inert);
  outside.forEach((element) => { element.inert = true; });
  const heading = gate.querySelector("h1");
  const focusables = [...gate.querySelectorAll("[data-gate-stamper], .gate-choice")];
  heading.focus({ preventScroll: true });

  // Preload the 3 unique vintage stamp images so every click renders instantaneously.
  UNIQUE_STAMPS.forEach(({ src }) => {
    const pre = new Image();
    pre.src = src;
  });

  const keepFocusOnCover = (event) => {
    if (event.key !== "Tab" || !focusables.length) return;
    const current = focusables.indexOf(event.target);
    const next = current < 0
      ? (event.shiftKey ? focusables.length - 1 : 0)
      : (current + (event.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
    event.preventDefault();
    focusables[next].focus();
  };
  gate.addEventListener("keydown", keepFocusOnCover);

  const sheet = gate.querySelector(".gate-sheet");
  const stamper = gate.querySelector("[data-gate-stamper]");
  const stampImg = stamper?.querySelector(".gate-stamp-img");
  const stampHint = gate.querySelector("[data-stamp-hint]");
  const printsLayer = gate.querySelector("[data-gate-prints]");
  const trayLayer = gate.querySelector("[data-gate-tray]");

  let stampedCount = 0;

  const renderStamps = (animateLatest = false) => {
    if (!printsLayer || !trayLayer || !sheet) return;
    printsLayer.innerHTML = "";
    trayLayer.innerHTML = "";

    const occupied = [];
    for (let i = 0; i < stampedCount; i += 1) {
      const mark = UNIQUE_STAMPS[i];
      const spot = findSafeSpot(sheet, mark, occupied);

      const node = document.createElement("div");
      node.className = `gate-inkprint gate-inkprint-${mark.kind}`;
      node.style.setProperty("--pr", `${mark.rot}deg`);
      node.style.setProperty("--ps", `${mark.w}px`);
      node.style.setProperty("--po", String(mark.opacity));

      const img = document.createElement("img");
      img.src = mark.src;
      img.alt = "";
      img.decoding = "async";
      node.appendChild(img);

      if (spot) {
        occupied.push(spot.box);
        node.style.setProperty("--px", `${Math.round(spot.cx)}px`);
        node.style.setProperty("--py", `${Math.round(spot.cy)}px`);
        printsLayer.appendChild(node);
      } else {
        trayLayer.appendChild(node);
      }

      if (animateLatest && i === stampedCount - 1 && !reduce) {
        node.animate(
          [
            { opacity: 0, scale: "1.26" },
            { opacity: 1, scale: "1" },
          ],
          { duration: 230, easing: "cubic-bezier(0.22, 1.35, 0.5, 1)", fill: "backwards" },
        );
      }
    }
  };

  const pressStamp = () => {
    if (!reduce && stampImg) {
      stampImg.animate(
        [
          { transform: "rotate(-8deg) translateY(0) scale(1)" },
          { transform: "rotate(4deg) translateY(10px) scale(0.92, 0.88)", offset: 0.35 },
          { transform: "rotate(-10deg) translateY(-4px) scale(1.04)", offset: 0.72 },
          { transform: "rotate(-8deg) translateY(0) scale(1)" },
        ],
        { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }

    if (stampedCount < UNIQUE_STAMPS.length) {
      stampedCount += 1;
      renderStamps(true);
    } else {
      // All 3 unique stamps are already placed — next press clears them cleanly so you can stamp fresh!
      stampedCount = 0;
      renderStamps(false);
    }

    if (stampHint) {
      if (stampedCount === 0) stampHint.textContent = "press to stamp!";
      else if (stampedCount < UNIQUE_STAMPS.length) stampHint.textContent = `stamped! (${stampedCount}/3)`;
      else stampHint.textContent = "all 3 stamped · click to clear";
    }
  };

  const onResize = () => {
    if (stampedCount > 0) renderStamps(false);
  };

  stamper?.addEventListener("click", pressStamp);
  window.addEventListener("resize", onResize);

  // Crisp one-shot print-poster entrance; plays once, then rests completely still.
  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
  const pop = "cubic-bezier(0.25, 1.4, 0.5, 1)";
  const entrance = [];
  if (!reduce) {
    const push = (selector, keyframes, options) => {
      gate.querySelectorAll(selector).forEach((el, i) => {
        const delay = typeof options.delay === "function" ? options.delay(i) : (options.delay || 0);
        entrance.push(el.animate(keyframes, { ...options, delay, fill: "backwards" }));
      });
    };

    push(".gate-kicker, .gate-top-row, .gate-bottom-row, .gate-sub", [
      { opacity: 0, translate: "-14px 0" },
      { opacity: 1, translate: "0 0" },
    ], { duration: 420, delay: (i) => 40 + i * 65, easing: ease });

    push(".gate-hub-plate", [
      { opacity: 0, scale: "0.86" },
      { opacity: 1, scale: "1" },
    ], { duration: 360, delay: 190, easing: pop });

    push(".gate-collage", [
      { opacity: 0, scale: "0.94", translate: "0 14px" },
      { opacity: 1, scale: "1", translate: "0 0" },
    ], { duration: 500, delay: 140, easing: ease });

    push(".gate-choice", [
      { opacity: 0, scale: "0.86" },
      { opacity: 1, scale: "1" },
    ], { duration: 360, delay: (i) => 240 + i * 65, easing: pop });
  }

  return () => {
    gate.removeEventListener("keydown", keepFocusOnCover);
    stamper?.removeEventListener("click", pressStamp);
    window.removeEventListener("resize", onResize);
    entrance.forEach((animation) => animation.cancel());
    outside.forEach((element) => { element.inert = false; });
    gate.inert = true;
  };
}
