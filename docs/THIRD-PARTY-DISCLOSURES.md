# Third-Party Disclosures — Repathly (SNH-WD-01: StateSync Web)

This document discloses all third-party frameworks, libraries, runtime services, assets, and development-time AI tools used in **Repathly** (built for **SNH-WD-01 — StateSync Web**), based on `client/package.json`, `server/package.json`, lockfiles, and source files.

---

## 1. Runtime vs. Development-Time AI Distinction

- **Runtime AI Integrations**: **None.** Repathly does not call any LLM, inference API, embedding model, or AI service at runtime. All application logic, state persistence, and conflict resolution are deterministic JavaScript executing in the browser and Node.js/Express.
- **Development-Time AI Assistance** (used strictly during software engineering, planning, and debugging):
  - **Google Antigravity with Gemini 4 Hydrogen**: Used for AI-assisted development, codebase auditing, implementation of frontend/backend modules, IndexedDB/Service Worker integration, and automated verification.
  - **ChatGPT GPT-6**: Used for planning, technical guidance, debugging, and code review.
  - *Ownership & Responsibility*: All architecture decisions, security boundaries, and submitted code were reviewed, tested, and verified by the individual participant in accordance with SNH'26 rules.

---

## 2. Frontend Dependencies (`client/package.json`)

| Package | Version | Purpose | License |
| :--- | :--- | :--- | :--- |
| `react` | `^19.3.1` | UI component library | MIT |
| `react-dom` | `^19.3.1` | React DOM renderer | MIT |
| `axios` | `^1.21.1` | HTTP client (`client/src/api/axios.js` with `withCredentials: true`) | MIT |

### Frontend Dev / Build Tooling (`client/package.json` `devDependencies`)
| Package | Version | Purpose | License |
| :--- | :--- | :--- | :--- |
| `vite` | `^8.4.0` | Build tool & dev/preview server | MIT |
| `@vitejs/plugin-react` | `^6.3.0` | React Fast Refresh & JSX transform | MIT |
| `eslint` | `^10.15.0` | JavaScript/JSX linter | MIT |
| `@eslint/js` | `^10.0.1` | ESLint recommended JS rules | MIT |
| `eslint-plugin-react-hooks` | `^7.1.1` | React Hooks & Compiler lint rules | MIT |
| `eslint-plugin-react-refresh` | `^0.5.8` | Vite React Refresh lint rule | MIT |
| `globals` | `^17.14.0` | Browser global definitions for ESLint | MIT |
| `@types/react` / `@types/react-dom` | `^19.3.0` | Editor type-hint packages (project uses JS/JSX only) | MIT |

- **Browser Web APIs Used (Native, No External Library)**:
  - `window.indexedDB` (`statesync_db` local-first persistence in `client/src/db/indexedDb.js`)
  - Service Worker API (`client/public/sw.js` + `client/src/main.jsx` for offline app-shell caching)
  - `navigator.onLine` and `online`/`offline` window events

---

## 3. Backend Dependencies (`server/package.json`)

| Package | Version | Purpose | License |
| :--- | :--- | :--- | :--- |
| `express` | `^5.3.0` | HTTP server and REST routing | MIT |
| `mongoose` | `^9.13.2` | MongoDB ODM, schemas, and atomic `findOneAndUpdate` | MIT |
| `bcryptjs` | `^3.0.3` | Password hashing and verification | MIT |
| `jsonwebtoken` | `^9.0.3` | JWT signing and verification for HttpOnly cookie auth | MIT |
| `cookie-parser` | `^1.4.7` | Parsing HttpOnly authentication cookies | MIT |
| `cors` | `^2.8.6` | Cross-Origin Resource Sharing (`credentials: true`) | MIT |
| `dotenv` | `^18.0.10` | Loading environment variables from `.env` | BSD-2-Clause |

### Backend Dev Tooling
| Package | Version | Purpose | License |
| :--- | :--- | :--- | :--- |
| `nodemon` | `^3.1.14` | Development file-watching server restarter | MIT |

---

## 4. Cloud Services, APIs & Datasets

- **MongoDB Atlas**: Cloud-hosted MongoDB database used to store `User` and `Workspace` collections via `MONGODB_URI` in `server/.env` (never committed).
- **External REST APIs**: None. All API endpoints (`/api/health`, `/api/auth/*`, `/api/workspaces/*`) are first-party Express routes in `server/`.
- **Datasets**: None. The scholarship application demonstration uses user-entered form data only (no external datasets).

---

## 5. Fonts, Icons & Static Assets

- **Fonts**: System UI font stack (`--font-sans` and `--font-mono` in `client/src/index.css`). No external font CDNs (such as Google Fonts) or font packages are loaded.
- **Custom Brand Assets**:
  - `client/public/repathly-logo.png` — custom Repathly PNG logo mark (`1254 × 1254`, RGBA) used in `client/src/components/BrandMark.jsx` and `client/index.html` favicon/app-icon links.
- **Starter Assets**:
  - `client/public/favicon.svg`, `client/public/icons.svg`, `client/src/assets/hero.png`, `client/src/assets/react.svg`, `client/src/assets/vite.svg` — standard Vite + React template starter assets (MIT).
  - No third-party icon libraries (e.g., Lucide, FontAwesome) are used.

---

## 6. Deployment Configuration Status

- Single-origin production serving is configured in `server/src/server.js` (serving `client/dist/` alongside `/api/*` for Render). No `vercel.json`, `render.yaml`, or `Dockerfile` manifests are committed.
- Local configuration template is provided in `server/.env.example` (`MONGODB_URI`, `JWT_SECRET`, `PORT=5000`, `CLIENT_ORIGIN=http://localhost:5173`).
