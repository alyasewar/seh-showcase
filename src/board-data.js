// Everything on the board is real project material: the report figures, the
// hub screenshots, the poster, the Linear allocation and the merged pull
// requests. Dates and counts come from the repo, git and GitHub.

export const BOARD = { w: 8000, h: 6700 };

// camera stops: x, y = board point at the centre of the screen, s = zoom, r = tilt
export const STOPS = [
  { id: "all", x: 4000, y: 2600, s: "fit", r: 0 },
  { id: "c1", x: 950, y: 900, s: 0.95, r: -1.5 },
  { id: "cA1", x: 1350, y: 6000, s: 0.8, r: 1 },
  { id: "c2", x: 2420, y: 860, s: 0.95, r: 1 },
  { id: "cP", x: 3950, y: 6000, s: 0.8, r: -1 },
  { id: "cQ", x: 6600, y: 6000, s: 0.8, r: 1 },
  { id: "c3", x: 3760, y: 1000, s: 0.95, r: -1 },
  { id: "c4", x: 5150, y: 880, s: 0.95, r: 1.5 },
  { id: "c4b", x: 3200, y: 4400, s: 0.9, r: 1 },
  { id: "c5", x: 6720, y: 1120, s: 0.95, r: -1 },
  { id: "c6", x: 6500, y: 2760, s: 0.85, r: 1 },
  { id: "c7", x: 4780, y: 2780, s: 0.8, r: -1.5 },
  { id: "c8", x: 3020, y: 2760, s: 0.9, r: 1 },
  { id: "c9", x: 1250, y: 2900, s: 0.85, r: -1 },
  { id: "c10", x: 1750, y: 4330, s: 0.7, r: 1 },
  { id: "c11", x: 4600, y: 4720, s: 0.9, r: 0 },
  { id: "end", x: 4000, y: 2600, s: "fit", r: 0 },
];

// marker line through the chapters (not drawn at the moment)
export const LINE = [
  [4000, 2600, 950, 760], [950, 760, 2420, 760], [2420, 760, 3760, 900], [3760, 900, 5150, 780],
  [5150, 780, 6720, 1000], null, [6720, 1000, 6500, 2560], [6500, 2560, 4780, 2600], [4780, 2600, 3020, 2600],
  [3020, 2600, 1250, 2700], [1250, 2700, 1750, 3820], null, [1750, 3820, 4600, 4150], null,
];

// items: type, chapter (stop id where it animates in), x, y (centre), w, rot, plus content
export const ITEMS = [
  // overview title

  // 1 · the brief
  { t: "mk", ch: "c1", x: 700, y: 420, size: 92, color: "black", text: "1 · Capstone I: the brief" },
  { t: "pin", ch: "c1", x: 640, y: 900, w: 620, rot: -3, src: "./board/02-context-diagram.webp", cap: "Capstone I context diagram" },
  { t: "note", ch: "c1", x: 1250, y: 700, w: 340, rot: 4, color: "yellow", text: "“Integrate with SYMEX without replacing it.”" },
  { t: "note", ch: "c1", x: 1300, y: 1080, w: 320, rot: -5, color: "blue", text: "8 user stories · DFDs · an ERD of 9 entities" },
  { t: "mk", ch: "c1", x: 820, y: 1380, size: 46, color: "red", text: "27 Oct → first commit: plan, handoff, research" },

  // 2 · field research
  { t: "mk", ch: "c2", x: 2300, y: 400, size: 92, color: "black", text: "3 · We went to the branch" },
  { t: "note", ch: "c2", x: 1900, y: 720, w: 280, rot: -6, color: "yellow", text: "Branch observation" },
  { t: "note", ch: "c2", x: 1960, y: 1030, w: 280, rot: 5, color: "pink", text: "Head-office visit" },
  { t: "note", ch: "c2", x: 1930, y: 1330, w: 280, rot: -3, color: "blue", text: "Staff feedback" },
  { t: "pin", ch: "c2", x: 2620, y: 860, w: 700, rot: 2, src: "./board/13-bpmn-re-kyc-as-is.webp", cap: "re-KYC as it was: paper and WhatsApp" },
  { t: "hl", ch: "c2", x: 2620, y: 1300, w: 820, text: "City Exchange will almost certainly never grant us database access." },
  { t: "mk", ch: "c2", x: 2700, y: 1430, size: 50, color: "blue", text: "→ so we built a stand-in (ADR 0002)" },

  // 3 · the name
  { t: "mk", ch: "c3", x: 3700, y: 560, size: 92, color: "black", text: "6 · What do we call it?" },
  { t: "erase", ch: "c3", x: 3760, y: 920, size: 110, wrong: "WPS Next", right: "Smart Exchange Hub", color: "blue" },
  { t: "note", ch: "c3", x: 4260, y: 1320, w: 360, rot: 3, color: "yellow", text: "PRO-262: “Smart Exchange Hub” vs “WPS Next” vs “Smart Exchange”" },

  // 4 · the cloud
  { t: "mk", ch: "c4", x: 5000, y: 380, size: 92, color: "black", text: "7 · The cloud plan" },
  { t: "erase", ch: "c4", x: 4900, y: 640, size: 64, wrong: "AWS for every layer", right: "AWS is out · 6 Nov", color: "red" },
  { t: "pin", ch: "c4", x: 5000, y: 1080, w: 620, rot: -2, src: "./board/01-system-architecture.webp", cap: "ADR 0009: hosting and databases" },
  { t: "note", ch: "c4", x: 5560, y: 760, w: 340, rot: 5, color: "pink", text: "Textract isn't in the UAE region, and it reads no Arabic." },
  { t: "note", ch: "c4", x: 5600, y: 1140, w: 340, rot: -4, color: "blue", text: "So documents are read in the browser. The ID image stays on the desk." },

  // 5 · usable, not a demo
  { t: "mk", ch: "c5", x: 6700, y: 520, size: 92, color: "black", text: "8 · A demo, or usable?" },
  { t: "erase", ch: "c5", x: 6640, y: 820, size: 64, wrong: "a browser journal", right: "one shared desk on the server", color: "blue" },
  { t: "note", ch: "c5", x: 6300, y: 1250, w: 360, rot: -4, color: "yellow", text: "Two staff on two computers saw two different desks." },
  { t: "hl", ch: "c5", x: 6980, y: 1240, w: 600, text: "3 Nov: the hub must be usable, not a demo." },
  { t: "erase", ch: "c5", x: 6900, y: 1540, size: 56, wrong: "StyleX", right: "Tailwind + shadcn (ADR 0006)", color: "red" },

  // 6 · the design, redrawn
  { t: "mk", ch: "c6", x: 6500, y: 2140, size: 92, color: "black", text: "9 · From the shelf to one list" },
  { t: "compare", ch: "c6", x: 6500, y: 2640, w: 860, rot: -1, before: "./board/real-shelf.webp", after: "./board/today-after.webp", cap: "before: the WPS shelf at the branch · after: one Today list · drag the line" },
  { t: "erase", ch: "c6", x: 6460, y: 3200, size: 54, wrong: "two looks: Studio + Desktop", right: "one look · Desktop removed 6 Nov", color: "blue" },
  { t: "pin", ch: "c6", x: 7300, y: 3260, w: 420, rot: 4, src: "./board/arabic-fonts.webp", cap: "Arabic fonts: we tried several" },

  // 7 · teamwork
  { t: "mk", ch: "c7", x: 4780, y: 2140, size: 92, color: "black", text: "10 · Six people, one board" },
  { t: "pin", ch: "c7", x: 4150, y: 2600, w: 560, rot: -3, src: "./board/real-team-1.webp", cap: "working sessions, together" },
  { t: "pin", ch: "c7", x: 4880, y: 2640, w: 470, rot: 2, src: "./board/real-meet.webp", cap: "and on Google Meet" },
  { t: "pin", ch: "c7", x: 5560, y: 2640, w: 540, rot: 3, src: "./board/real-team-2.webp", cap: "writing it up" },
  { t: "pile", ch: "c7", x: 5400, y: 3260, w: 820, h: 440, notes: ["who owns the stand-in?", "rename it? WPS Next / SEH", "AWS → out", "Textract reads no Arabic", "PR before merge!", "rewind the film 30 days", "A0 or A1?", "Today = one list", "no purple!!", "synthetic data only", "count real things, no %", "CI flaky → 3 runners", "the mentor: make it 90 seconds", "who presents what?"] },
  { t: "feed", ch: "c7", x: 4300, y: 3260, w: 860, lines: [
    ["05 Nov", "gh", "Maitha opened #76 · WPS Next threat model (PRO-222)"],
    ["06 Nov", "gh", "merged #45 · AWS is out, hosting decided (ADR 0009)"],
    ["06 Nov", "ln", "PRO-256 · five wrong Emirates ID digits lock the acknowledgement"],
    ["07 Nov", "ln", "PRO-217 · academic design diagrams and lineage"],
    ["08 Nov", "ln", "Assignment II · 94 issues · 53 done · 10 in review"],
    ["08 Nov", "ln", "PRO-259 · staff access, case forms and desk follow-up"],
    ["15 Nov", "ln", "PRO-230 · testing and accessibility evidence"],
    ["16 Nov", "ci", "browser tests split across three runners"],
    ["18 Nov", "ln", "Assignment III briefs → PRO-261 … PRO-282"],
    ["21 Nov", "ln", "PRO-275 · the 2:21 film, English and Arabic"],
    ["21 Nov", "ln", "PRO-276 · A0 poster rebuilt"],
    ["22 Nov", "ln", "PRO-279 · moderator package and validation"],
    ["11 Dec", "gh", "PRO-279 · the desktop app for Mac and Windows (#104)"],
  ] },
  { t: "note", ch: "c7", x: 4140, y: 3680, w: 230, rot: -6, color: "yellow", text: "Alya<br><small>Data Science</small>" },
  { t: "note", ch: "c7", x: 4400, y: 3720, w: 230, rot: 4, color: "pink", text: "Hessa<br><small>Security Forensics</small>" },
  { t: "note", ch: "c7", x: 4660, y: 3670, w: 230, rot: -3, color: "blue", text: "Maitha<br><small>Security Forensics</small>" },
  { t: "note", ch: "c7", x: 4920, y: 3730, w: 230, rot: 5, color: "yellow", text: "Maryam<br><small>App Development</small>" },
  { t: "note", ch: "c7", x: 5180, y: 3680, w: 230, rot: -4, color: "pink", text: "Meera<br><small>Security Forensics</small>" },
  { t: "note", ch: "c7", x: 5440, y: 3720, w: 230, rot: 3, color: "blue", text: "Sara<br><small>App Development</small>" },
  { t: "mk", ch: "c7", x: 4780, y: 3990, size: 44, color: "blue", text: "every change goes through a pull request, reviewed before it merges" },

  // 8 · the build
  { t: "mk", ch: "c8", x: 3000, y: 2140, size: 92, color: "black", text: "11 · Assignment II: the build" },
  { t: "receipt", ch: "c8", x: 2640, y: 2840, w: 540, rot: -2, lines: [
    "#22  4 Nov  Shared desk on the server, the new look",
    "#25  4 Nov  Store uploaded files with a SHA-256",
    "#45  6 Nov  AWS is out, hosting decided (ADR 0009)",
    "#51  6 Nov  Boundary check: the layer cannot import the stand-in's write logins",
    "#64  6 Nov  Five wrong codes lock the company link",
    "#66  6 Nov  A file picked before the page was ready vanished. Fixed, 20 of 20",
    "#72  6 Nov  A countersigned case's pack: three signed PDFs and a hash manifest",
    "#74  6 Nov  Read the EID's MRZ and the licence QR, as proposals only",
    "#77  6 Nov  Five wrong Emirates ID digits lock the acknowledgement",
    "#79  6 Nov  One design system, Today as the front page, honest wording",
    "#90  7 Nov  Staff access, full forms and company follow-up",
    "#95  15 Nov Reproducible testing and accessibility evidence",
  ] },
  { t: "mk", ch: "c8", x: 3380, y: 2560, size: 120, color: "blue", text: "49" },
  { t: "mk", ch: "c8", x: 3380, y: 2680, size: 40, color: "black", text: "merged pull requests" },
  { t: "mk", ch: "c8", x: 3380, y: 2860, size: 120, color: "red", text: "13" },
  { t: "mk", ch: "c8", x: 3380, y: 2980, size: 40, color: "black", text: "architecture decisions" },
  { t: "mk", ch: "c8", x: 3380, y: 3160, size: 120, color: "blue", text: "Q1→Q49" },
  { t: "mk", ch: "c8", x: 3380, y: 3280, size: 40, color: "black", text: "planning decisions, written down" },
  { t: "pin", ch: "c8", x: 3060, y: 3560, w: 420, rot: 3, src: "./board/09-use-case-diagram.webp", cap: "use cases" },

  // 9 · the film
  { t: "mk", ch: "c9", x: 1250, y: 2200, size: 84, color: "black", text: "12 · Assignment III: the film" },
  { t: "pin", ch: "c9", x: 700, y: 2620, w: 460, rot: -4, src: "./board/animatic.webp", cap: "draft 1: the comic animatic" },
  { t: "mk", ch: "c9", x: 700, y: 2930, size: 44, color: "red", text: "draft 1 · “was bad”" },
  { t: "video", ch: "c9", x: 1880, y: 3250, w: 820, rot: -1, cap: "the 90-second pitch" },
  { t: "pin", ch: "c9", x: 1300, y: 2700, w: 460, rot: 3, src: "./board/film-round1.webp", cap: "3D key frames, round 1" },
  { t: "pin", ch: "c9", x: 1880, y: 2640, w: 460, rot: -2, src: "./board/film-round5.webp", cap: "round 5" },

  // 10 · the poster
  { t: "mk", ch: "c10", x: 1750, y: 3630, size: 92, color: "black", text: "13 · The poster" },
  { t: "mk", ch: "c10", x: 1750, y: 3770, size: 44, color: "red", text: "six versions scrapped before the final A0" },
  { t: "pin", ch: "c10", x: 300, y: 3930, w: 250, rot: -4, scrap: 1, src: "./board/posters/v1.webp", cap: "28 Sep · six hurdles" },
  { t: "pin", ch: "c10", x: 600, y: 3950, w: 250, rot: 3, scrap: 1, src: "./board/posters/v2.webp", cap: "28 Sep · the gap" },
  { t: "pin", ch: "c10", x: 900, y: 3920, w: 250, rot: -2, scrap: 1, src: "./board/posters/v3.webp", cap: "28 Sep · atlas" },
  { t: "pin", ch: "c10", x: 420, y: 4500, w: 250, rot: 2, scrap: 1, src: "./board/posters/v4.webp", cap: "28 Sep · riso" },
  { t: "pin", ch: "c10", x: 760, y: 4520, w: 250, rot: -3, scrap: 1, src: "./board/posters/v5.webp", cap: "15 Nov · first A0" },
  { t: "pin", ch: "c10", x: 640, y: 4215, w: 250, rot: 2, scrap: 1, src: "./board/poster.webp", cap: "V7" },
  { t: "pin", ch: "c10", x: 1750, y: 4420, w: 1300, rot: -1, src: "./board/poster-final.webp", cap: "the final A0 poster" },

  // 11 · close
  { t: "mk", ch: "c11", x: 4600, y: 4340, size: 96, color: "blue", text: "14 · And an app anyone can install" },
  { t: "mk", ch: "c11", x: 4600, y: 4590, size: 52, color: "black", text: "Thank you, City Exchange, and Dr. Zakea Ilagure." },
  { t: "link", ch: "c11", x: 4360, y: 4840, text: "Watch the pitch →", href: "#watch", felt: "#f5b8bc" },
  { t: "link", ch: "c11", x: 4920, y: 4840, text: "Try the hub →", href: "try.html", felt: "#b8d2fa" },

  // handwriting along the thread
  { t: "mk", ch: "c2", x: 1660, y: 560, size: 44, color: "blue", rot: -8, text: "so we went to see it" },
  { t: "mk", ch: "c4", x: 4420, y: 1300, size: 44, color: "red", rot: 6, text: "first plan… then not" },
  { t: "mk", ch: "c6", x: 7350, y: 2160, size: 44, color: "blue", rot: 7, text: "again. and again." },
  { t: "mk", ch: "c8", x: 2380, y: 2260, size: 44, color: "red", rot: -6, text: "every change, reviewed" },
  { t: "mk", ch: "c9", x: 600, y: 2240, size: 44, color: "blue", rot: -5, text: "never overwrite a draft" },
  { t: "hl", ch: "c1", x: 820, y: 1520, w: 640, text: "The layer reads SYMEX. It never writes to it." },
  { t: "hl", ch: "c7", x: 4900, y: 2330, w: 560, text: "94 issues on Linear, shared by six of us." },
  { t: "hl", ch: "c9", x: 880, y: 3330, w: 480, text: "Draft 1, then a 2:21 film, then a 90-second pitch." },

  // pencil sketches by Sol, revealed by scribbling
  { t: "sketch", ch: "c1", x: 950, y: 1830, w: 620, rot: -2, src: "./board/sketch/sketch-paper-chaos.webp", cap: "how it was: paper everywhere" },
  { t: "sketch", ch: "c2", x: 2400, y: 1830, w: 620, rot: 2, src: "./board/sketch/sketch-branch-desk.webp", cap: "the teller's desk" },
  { t: "sketch", ch: "c5", x: 6500, y: 1830, w: 620, rot: -1, src: "./board/sketch/sketch-one-record.webp", cap: "one record" },
  { t: "pin", ch: "c11", x: 6250, y: 4720, w: 720, rot: 2, src: "./board/real-team-1.webp", cap: "six of us, at the table" },

  // the rest of the technical scope, from the ADRs
  { t: "mk", ch: "c4b", x: 3200, y: 3900, size: 80, color: "black", text: "7 · and the rest of the stack" },
  { t: "erase", ch: "c4b", x: 2950, y: 4090, size: 40, wrong: "Clerk for sign-in", right: "Better Auth · IDs stay in the UAE", color: "blue" },
  { t: "erase", ch: "c4b", x: 3450, y: 4290, size: 40, wrong: "SQL Server for everything", right: "Postgres + a SQL Server stand-in", color: "blue" },
  { t: "erase", ch: "c4b", x: 2950, y: 4490, size: 40, wrong: "Change Data Capture", right: "read-only views, polled", color: "blue" },
  { t: "erase", ch: "c4b", x: 3450, y: 4690, size: 40, wrong: "UAE PASS signing", right: "outside our scope", color: "red" },
  { t: "erase", ch: "c4b", x: 2950, y: 4890, size: 40, wrong: "a synthetic roster", right: "one account per person", color: "blue" },
  { t: "mk", ch: "c4b", x: 3200, y: 4990, size: 34, color: "black", text: "ADR 0003 · 0004 · 0005 · 0011 · 0013" },

  // 2 · Capstone II, Assignment I: the first hub, eight user stories
  { t: "mk", ch: "cA1", x: 1350, y: 5480, size: 84, color: "black", text: "2 · Assignment I: the first hub" },
  { t: "mk", ch: "cA1", x: 1150, y: 5610, size: 44, color: "red", text: "eight user stories, all eight built" },
  { t: "note", ch: "cA1", x: 450, y: 5880, w: 300, rot: -4, color: "yellow", text: "I1 · roles and sign-in" },
  { t: "note", ch: "cA1", x: 800, y: 5900, w: 300, rot: 3, color: "blue", text: "I2 · SYMEXONLINE transactions, captured" },
  { t: "note", ch: "cA1", x: 1150, y: 5870, w: 300, rot: -2, color: "pink", text: "I3 · Arabic and English OCR" },
  { t: "note", ch: "cA1", x: 1500, y: 5900, w: 300, rot: 4, color: "yellow", text: "I4 · WPS records, with versions" },
  { t: "note", ch: "cA1", x: 450, y: 6240, w: 300, rot: 3, color: "blue", text: "I5 · revenue and reminders" },
  { t: "note", ch: "cA1", x: 800, y: 6250, w: 300, rot: -3, color: "pink", text: "I6 · suspicious transaction flags" },
  { t: "note", ch: "cA1", x: 1150, y: 6230, w: 300, rot: 2, color: "yellow", text: "I7 · one dashboard for every branch" },
  { t: "note", ch: "cA1", x: 1500, y: 6260, w: 300, rot: -4, color: "blue", text: "I8 · energy per branch" },
  { t: "erase", ch: "cA1", x: 2150, y: 5900, size: 50, wrong: "eight modules, the whole branch", right: "one desk, done properly", color: "red" },
  { t: "hl", ch: "cA1", x: 2150, y: 6200, w: 600, text: "Stakeholder feedback: go deeper on the WPS process." },
  { t: "mk", ch: "cA1", x: 1150, y: 6520, size: 42, color: "blue", text: "→ so Assignment II rebuilt it beside SYMEX" },

  // 4 · where the time goes: re-KYC as the branch does it, each step waiting on the one before
  { t: "mk", ch: "cP", x: 3950, y: 5480, size: 92, color: "black", text: "4 · Where the time goes" },
  { t: "mk", ch: "cP", x: 3950, y: 5610, size: 40, color: "red", text: "re-KYC: every company, every year. Each step waits for the one before." },
  { t: "note", ch: "cP", x: 2950, y: 5850, w: 250, rot: -3, color: "blue", text: "1 · find the company in SYMEX, paper and chat" },
  { t: "note", ch: "cP", x: 3450, y: 5850, w: 250, rot: 2, color: "yellow", text: "2 · ask for the missing documents" },
  { t: "note", ch: "cP", x: 3950, y: 5850, w: 250, rot: -2, color: "pink", text: "3 · wait for the company to send them" },
  { t: "note", ch: "cP", x: 4450, y: 5850, w: 250, rot: 3, color: "blue", text: "4 · check the copies against the originals" },
  { t: "note", ch: "cP", x: 4950, y: 5850, w: 250, rot: -3, color: "yellow", text: "5 · type three paper forms by hand" },
  { t: "note", ch: "cP", x: 2950, y: 6230, w: 250, rot: 2, color: "pink", text: "6 · site visit" },
  { t: "note", ch: "cP", x: 3450, y: 6230, w: 250, rot: -3, color: "blue", text: "7 · the company signs" },
  { t: "note", ch: "cP", x: 3950, y: 6230, w: 250, rot: 3, color: "yellow", text: "8 · compliance review" },
  { t: "note", ch: "cP", x: 4450, y: 6230, w: 250, rot: -2, color: "pink", text: "9 · the branch manager countersigns" },
  { t: "mk", ch: "cP", x: 3700, y: 6030, size: 32, color: "red", rot: -4, text: "blocked until they reply" },
  { t: "mk", ch: "cP", x: 4700, y: 6040, size: 32, color: "red", rot: 3, text: "blurry? back to 2" },
  { t: "mk", ch: "cP", x: 3950, y: 6420, size: 32, color: "red", rot: -2, text: "returned? back to 1" },
  { t: "pin", ch: "cP", x: 4980, y: 6300, w: 420, rot: 3, src: "./board/18-bpmn-card-preparation-as-is.webp", cap: "a card: about 3 min 30 s to prepare, before the wait (branch estimate)" },
  { t: "hl", ch: "cP", x: 3500, y: 6560, w: 1100, text: "A promise lost at shift change: the company comes back 4 days later, then waits 4 more." },

  // 5 · how we cut the waiting
  { t: "mk", ch: "cQ", x: 6600, y: 5480, size: 92, color: "black", text: "5 · How we cut the waiting" },
  { t: "pin", ch: "cQ", x: 5950, y: 5980, w: 760, rot: -2, src: "./board/14-bpmn-re-kyc-to-be.webp", cap: "re-KYC with the hub" },
  { t: "erase", ch: "cQ", x: 6980, y: 5740, size: 36, wrong: "documents chased on chat", right: "the company uploads through its link", color: "blue" },
  { t: "erase", ch: "cQ", x: 6980, y: 5920, size: 36, wrong: "a promise on a sticky note", right: "a handover task with an owner", color: "blue" },
  { t: "erase", ch: "cQ", x: 6980, y: 6100, size: 36, wrong: "three forms typed by hand", right: "forms filled from confirmed fields", color: "blue" },
  { t: "erase", ch: "cQ", x: 6980, y: 6280, size: 36, wrong: "the expiry found by luck", right: "Today warns 30 days ahead", color: "blue" },
  { t: "erase", ch: "cQ", x: 6980, y: 6460, size: 36, wrong: "each card searched by hand", right: "envelopes matched by number", color: "blue" },
  { t: "hl", ch: "cQ", x: 5950, y: 6460, w: 700, text: "We did not measure the new times. We took out the waiting we could see." },

  // hand-drawn rings around the numbers that matter
  { t: "box", ch: "c8", x: 3380, y: 2552, w: 250, h: 150 },
  { t: "box", ch: "c8", x: 3380, y: 2852, w: 220, h: 150 },
];
