# Final Submission Checklist — Repathly (SNH-WD-01: StateSync Web)

Checklist aligned with **SNH'26** official rules (`https://snh.hiringspectov.com/rules/`) and **Web Development Track SNH-WD-01 — StateSync Web** (`https://snh.hiringspectov.com/tracks/web-dev/`).

---

## 1. Eligibility & Originality
- [x] **Individual Participation**: Built as an individual entry (no team members).
- [x] **Originality**: Core application architecture, IndexedDB pending-snapshot persistence, atomic MongoDB revision-checked sync, Service Worker precaching plugin, and conflict resolution UI built specifically for SNH'26.
- [x] **Participant Understanding**: Participant can explain every module, API contract, concurrency guard, and failure mode to the jury.

## 2. Third-Party Disclosures, Copyright & Licenses
- [x] **Third-Party Disclosures**: Complete inventory of runtime libraries, dev tools, MongoDB Atlas, starter assets, and development-time AI tools documented in `docs/THIRD-PARTY-DISCLOSURES.md`.
- [x] **AI Tool Disclosure**: Explicitly disclosed **Google Antigravity with Gemini 4 Hydrogen** and **ChatGPT GPT-6** as development-time assistance (zero runtime AI).
- [x] **Licenses & Secrets**: All dependencies use permissive open-source licenses (MIT / BSD-2-Clause). `.env` secrets are excluded via `.gitignore`, with `server/.env.example` provided.

## 3. Repository & Live Deployment Accessibility
- [ ] **GitHub Repository Accessible**: Ensure all final changes are committed and pushed to your public GitHub repository before the deadline (December 6, 2026) and verify the repo URL opens in an incognito browser.
- [ ] **Clean README**: Add/verify root `README.md` with setup instructions, architecture overview, environment variables, and links to `docs/MVP-SCOPE.md` and `docs/THIRD-PARTY-DISCLOSURES.md`.
- [ ] **Live Application Accessible**: Deploy `client/` (e.g., Vercel/Netlify) and `server/` (e.g., Render/Railway) with production `VITE_API_BASE_URL`, `CLIENT_ORIGIN`, `MONGODB_URI`, and `JWT_SECRET` (with `NODE_ENV=production` so `Secure` + `SameSite=none` cookies work cross-origin over HTTPS).
- [ ] **Live Verification**: Verify login, workspace creation, offline refresh recovery, cloud sync, and conflict resolution on the live HTTPS URL.

## 4. Presentation Deck (PPT) Structure
Ensure the submission deck follows the official SNH'26 5-part structure:
- [ ] **1. Basic Information**: Full Name, Track Name (`Track 2 — Web Development`), Challenge ID (`SNH-WD-01 — StateSync Web`), Project Title (`Repathly`).
- [ ] **2. Problem & Context**: Workflow context loss across devices, offline dropouts, and browser refreshes; target users (scholarship applicants).
- [ ] **3. Solution Overview**: Architecture diagram (`React + Vite + IndexedDB + Service Worker` <-> `Express + JWT Cookie Auth + Mongoose/MongoDB`), key technologies, and what was built during SNH'26.
- [ ] **4. Web Development Technical Checklist**:
  - Frontend: React 19, Vite 8, Axios (`withCredentials`), IndexedDB (`statesync_db`), custom Service Worker (`sw.js`).
  - Backend: Node.js, Express 5, Mongoose 9, MongoDB Atlas.
  - Auth & Ownership: `bcryptjs` + `jsonwebtoken` in HttpOnly cookies; server-verified `ownerId`.
  - Sync & Concurrency: Pending-snapshot strategy + atomic `findOneAndUpdate` revision check (`409 Conflict`).
- [ ] **5. Impact & Demo Summary**: Value proposition, key differentiators (user-friendly conflict resolution without data loss), and step-by-step jury demo flow.

## 5. Five-Minute Demo Video
Record a clear, <= 5-minute demo video covering:
- [ ] **0:00–0:45**: Problem statement (SNH-WD-01: StateSync Web) & Repathly architecture overview.
- [ ] **0:45–1:45**: Sign in, create/open Scholarship Application workspace, and live progress tracking.
- [ ] **1:45–3:00**: Go offline (DevTools `Offline`), edit fields, **refresh the browser offline** (Service Worker + IndexedDB recovery), and jump to **Resume Work**.
- [ ] **3:00–3:30**: Reconnect network and show automatic cloud synchronization.
- [ ] **3:30–4:45**: Two-device/session edit -> `"Changes found on another device"` (`409`) -> side-by-side comparison -> **Use latest saved version** / **Keep my changes** -> refresh persistence.
- [ ] **4:45–5:00**: Cross-device restoration summary and closing.

## 6. Submission Fields, Backup & Confirmation
- [ ] **Submission Portal Fields**: Double-check GitHub URL, Live App URL, PPT file, Demo Video link (public/unlisted), Project Title, and Track (`SNH-WD-01`).
- [ ] **Backup Copy**: Keep local backup copies of the PPT, demo video, and `.env` configuration.
- [ ] **Submission Confirmation**: Submit before **December 6, 2026** and save the confirmation receipt/screenshot.
