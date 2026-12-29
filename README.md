# Smart Exchange Hub

**One shared record for every company a UAE exchange house pays salaries for.** Our Capstone project at the Higher Colleges of Technology (CIS 4923), built by six students for the salary desk of City Exchange.

[**Open the project board**](https://alyasewar.github.io/seh-showcase/) · [Watch the 90-second pitch](https://alyasewar.github.io/seh-showcase/film/pitch.mp4) · [Try it on Mac or Windows](https://alyasewar.github.io/seh-showcase/try.html) · [Read the guide](https://alyasewar.github.io/smart-exchange-hub-guide/)

[![The cover of the project board: the title Smart Exchange Hub beside a folder, an envelope and a rubber stamp](docs/cover.jpg)](https://alyasewar.github.io/seh-showcase/)

## The problem

In the UAE, companies must pay salaries through the **Wages Protection System (WPS)**, often at an exchange house. The exchange house has to know each company: its licence, its owners' IDs, its signatures, and a fresh check every year (re-KYC).

We visited a City Exchange branch and its head office. Documents arrived by WhatsApp and on paper. Nobody was warned before a licence expired. A promise made to a company in the morning was written in a notebook and lost by the evening shift.

The core system, SYMEX, had to stay as it was. We could not change it, and we did not expect to get access to its database.

## What we built

A workspace for staff that sits **beside** SYMEX. It reads from it and never writes to it.

![The Today page: late work, companies due for a check, charges owed and cards at the branch, above one list of tasks](public/try/roles/teller.webp)

| Before | With the hub |
|---|---|
| Licences and IDs sent by WhatsApp, with no way to tell which copy is current | The company uploads through its own link. Every file is a new version with a SHA-256 fingerprint |
| An expired licence found by luck | **Today** warns staff 30 days ahead |
| Promises in a notebook | A handover task with an owner and a due time |
| Three forms typed by hand | Forms filled from fields that staff have confirmed |
| No record of who approved what | Four approval steps, and an audit log that is only ever added to |

## How it works

```mermaid
flowchart LR
  S[("SYMEX stand-in<br/>SQL Server")] -->|"4 read-only views,<br/>every 5 minutes"| C[Connector]
  C --> P[("Hub database<br/>PostgreSQL")]
  P <--> H["Smart Exchange Hub<br/>Next.js"]
  H <--> T["Staff<br/>password + authenticator"]
  H <--> K["Company<br/>link + one-time code"]
  H <--> W["Worker<br/>confirms a card by QR"]
```

- **It cannot write to SYMEX.** The connector's database login can read four views and nothing else. A test asks SQL Server what that login may do, and fails if anyone widens it.
- **Nobody approves their own work.** A case goes through preparation, the company's signature, compliance and a countersignature. The server refuses if the person who prepared it tries to approve it.
- **It would rather leave a blank than guess.** The document reader checks the check digits on an Emirates ID. If they don't add up, the field stays empty for a person to fill.
- **Two people can't overwrite each other.** Every action locks the record, applies the rules and saves an event together.

Built with Next.js, React, TypeScript, PostgreSQL, Prisma, SQL Server, Better Auth, Tailwind CSS, Docker and Electron.

## How we tested it

| What we checked | Result |
|---|---|
| Automated tests: unit, integration, browser and accessibility | 345 passed, 0 failed |
| Reading 10 made-up ID and licence photos | 22 of 30 fields right, 8 left blank, **0 wrong** |
| The approval and card rules, checked in every possible order with TLA+ | 9 of 9 checks behaved as expected |
| Browser tests on GitHub, before and after splitting them across machines | From 1 of 6 runs passing to 6 of 6 |

## What it is not

- **It is a student prototype.** City Exchange does not use it. Running it there is planned, not done.
- **All data is made up:** every company, person, ID and document. The SYMEX it reads is our own stand-in.
- **We claim no time saved.** We have not yet held a timed session with staff, so we have nothing to measure it with.
- **It does not pay salaries or take money.** That stays in SYMEX.

## The team

| | |
|---|---|
| **Alya** | Data science, co-leader. Testing, validation and deployment |
| **Meera** | Security forensics, co-leader. Company background |
| **Hessa** | Security forensics. Planning, cost and risk |
| **Maitha** | Security forensics. Problem, impact and objectives |
| **Maryam** | App development. System design |
| **Sara** | App development. Requirements, technologies and the demo |

The second part is what each of us presented. We shared the project itself, and changes were reviewed in pull requests. Thank you to City Exchange and to our supervisor, Dr. Zakea Ilagure.

## What is in this repository

This is the **project board** we showed on poster day, not the hub's own code, which is private. The board is one large drawing you walk through by scrolling: the first brief, the branch visit, the ideas we dropped, the build, the film and the poster. Visitors could draw on a wall and vote.

| Where | What |
|---|---|
| `index.html`, `src/board.js`, `src/board-data.js` | The board and everything pinned to it |
| `src/gate.js`, `src/cinema.js` | The cover and the film |
| `src/wall.js`, `src/live.js`, `api/` | The visitors' wall and its small server |
| `try.html` | Download and setup for Mac and Windows |
| `public/product/` | A copy of the hub's own front page |

```sh
npm ci
npm run dev
```

It goes live on GitHub Pages with every push to `main`. Made with [Vite](https://vite.dev), [GSAP](https://gsap.com), [perfect-freehand](https://github.com/steveruizok/perfect-freehand) and [Rough.js](https://roughjs.com).
