# SNH26 Development Log

## December 1, 2026

### Completed

Today, I set up the basic project structure. I created the React frontend using Vite and configured the Express backend. I also installed Axios, configured CORS, and created a health-check API to connect the frontend with the backend. Finally, I initialized Git, created my first commit, and pushed the project to GitHub.

### Technology Stack

- React (Vite)
- Node.js and Express.js
- Axios
- JavaScript

### Verification

Both frontend and backend are running successfully, and API communication is working as expected.

## December 5, 2026

### Completed

Fast forward to December 5, I completed the full MVP for Repathly (built for SNH-WD-01 — StateSync Web), including HttpOnly cookie authentication, MongoDB workspace persistence, IndexedDB offline-first recovery, Service Worker asset precaching, and revision-based 409 conflict resolution. Today I finished the Repathly branding pass with the downloaded PNG logo, replaced technical conflict and recovery jargon with plain user-facing labels, and configured Express to serve the production `client/dist` build with same-origin `/api` routing for Render. I also tightened production auth cookies to `SameSite=Lax; Secure` for our single-origin setup, added project disclosures and submission documentation, and committed (`ee4fbfa`) and pushed the repository to `origin main`.

### Technology Stack

- React 19 and Vite 8
- Node.js and Express 5
- MongoDB Atlas and Mongoose 9
- Axios (`withCredentials: true`)
- IndexedDB (`statesync_db`) and Service Worker
- `bcryptjs`, `jsonwebtoken`, and `cookie-parser`

### Verification

Frontend ESLint (`npm run lint`) and the production build (`npm run build`) passed with zero errors, and `node --check` passed on the backend files. Locally running the Express production server on port 5000 confirmed `/api/health`, JSON 404 responses for unknown `/api/*` routes, SPA route fallback, `/repathly-logo.png` loading, same-origin login, and both conflict-resolution actions (`Keep my changes` and `Use latest saved version`) across browser reloads; live HTTPS verification on Render remains pending deployment.
