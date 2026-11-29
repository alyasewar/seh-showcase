# Smart Exchange Hub · poster-day showcase

The napkin board for the Capstone II poster day (1 Dec 2026): a scroll-walked board of how six of us built
Smart Exchange Hub, a film, a product page, and a wall where visitors draw and vote. All data is synthetic.

- `index.html` + `src/board.js` the board (GSAP timeline camera; phones get a light, swipe-paged mode)
- `src/gate.js` the cover · `src/cinema.js` the film · `src/wall.js` + `src/live.js` the wall and live counters
- `src/ink.js` the markers (perfect-freehand) · Highlighters ink on quotes · Scritto rolling numbers
- `public/product/` a static copy of the product landing page (no staff hub)
- `api/` the wall's Neon Function (drawings, votes, counts; no personal data)

Run: `npm ci && npm run dev`. Deploys to GitHub Pages on push to `main`.
