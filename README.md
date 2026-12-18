# SyncDoc - Collaborative Document Engine with AST Conflict Resolution

MVP collaborative document editor built with MERN + Yjs (CRDT) for real-time sync and AST-based document storage.

## Stack
- **Frontend:** React, TypeScript, Vite, Yjs, y-websocket
- **Backend:** Node.js, Express, MongoDB/Mongoose, ws, Yjs, DOMPurify
- **Realtime:** WebSocket + Yjs CRDT matrix for conflict-free concurrent edits

## Features (MVP)
- Document list/create/open
- Block-based collaborative editor (paragraph/code/heading blocks)
- Real-time multi-user sync via Yjs (no destructive overwrites)
- Presence + cursor/block editing indicators
- AST document model stored in MongoDB with nested node validation
- Export AST to sanitized HTML (print/PDF-ready) with XSS protection
- Basic API tests (Jest + Supertest)

## Project Structure
```text
frontend/   # React + TS client
backend/    # Express + WS + Mongo + Yjs server
```

## Prerequisites
- Node.js 20+
- MongoDB running locally (or Atlas URI)

## Setup
### 1) Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Backend runs on `http://localhost:4000` (API) and `ws://localhost:4000/collab` (Yjs sync).

### 2) Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

## Environment
### backend/.env
```env
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/syncdoc
CLIENT_ORIGIN=http://localhost:5173
```

### frontend/.env
```env
VITE_API_URL=http://localhost:4000
VITE_WS_URL=ws://localhost:4000/collab
```

## Scripts
### Backend
- `npm run dev` - start API + WS server with ts-node-dev
- `npm run build` - typecheck/build
- `npm start` - run built server
- `npm test` - run Jest/Supertest tests

### Frontend
- `npm run dev` - Vite dev server
- `npm run build` - typecheck + production build
- `npm run preview` - preview build

## API (MVP)
- `GET /api/health`
- `GET /api/documents`
- `POST /api/documents` `{ title }`
- `GET /api/documents/:id`
- `PUT /api/documents/:id` `{ title?, nodes? }`
- `GET /api/documents/:id/export/html`

## Notes
- Yjs handles conflict-free merges for concurrent edits.
- Mongo stores the structural AST snapshot for persistence/export.
- Export sanitizes HTML via DOMPurify to block XSS fragments.
- No secrets committed; use `.env` files.

## Week Mapping (MVP alignment)
- Week 1: Nested AST schema + pre-save validation + editor foundations
- Week 2: Yjs WebSocket sync + presence/cursors
- Week 3: AST-to-HTML export + block-level editing updates
- Week 4: Sanitization hardening, tests, polish
# rec
