# VyaapaarMitra AI

**Tagline:** Your Business. Your Language. Your AI Partner.  
**Philosophy:** We don't build dashboards. We build decisions.

## Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React, QRCode.react, jsPDF
- **Backend:** Express (`server.ts`) with Vite middleware, Firebase RS256 ID token verification, deterministic analytics engine (`server/analytics.ts`), and `@google/genai` (`gemini-4-hydrogen`) server-side endpoints (`server/gemini.ts`)
- **Database & Auth:** Firebase Authentication + Cloud Firestore (15 isolated collections with hardened `firestore.rules`)

## Environment Variables (`.env.example`)
- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser)
- `APP_URL`: Hosted application URL

## Backend REST API Endpoints
- `GET /api/health` — Service health status
- `GET /api/auth/profile` — Fetch authenticated user's Firestore profile via verified ID token
- `POST /api/analytics/summary` — Computes sales, expenses, profit, inventory valuation, Business Health Score, Vyapaar CTS, Dukan Raksha risks, Expiry Saver, and Demand Forecasts
- `POST /api/simulations/what-if` — Non-mutating What-If Business Simulator
- `POST /api/suppliers/compare` — Supplier Fairness Checker (landed cost comparison)
- `POST /api/schemes/match` — Verified Government of India MSME scheme matcher
- `POST /api/ai/extract-transaction` — Multilingual voice/text transaction extraction (Gemini)
- `POST /api/ai/copilot` — Context-grounded AI Business Copilot (English, Kannada, Hindi)
- `POST /api/ai/verify-payment` — Fake Payment Shield screenshot evidence checker (Gemini Vision)
- `POST /api/ai/receipt-to-transaction` — Photo-to-Transaction bill/khata extraction (Gemini Vision)
- `POST /api/ai/weekly-report` — Multilingual Weekly Business Story narrative generator

## Setup & Deployment
1. Install dependencies: `npm install`
2. Configure `GEMINI_API_KEY` in environment secrets and Firebase project via `firebase-applet-config.json`.
3. Note on Auth Providers: Google Sign-In works immediately. To use Email/Password or Mobile Phone OTP login, enable those providers in **Firebase Console -> Authentication -> Sign-in method**.
4. Development server: `npm run dev` (runs on port `3000`)
5. Production build & start: `npm run build` followed by `npm start`
