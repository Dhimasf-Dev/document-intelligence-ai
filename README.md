# Papertrail — AI Document Intelligence

A private document workspace built with Vue 3, NestJS, and Supabase. Includes Supabase Auth, private PDF & CSV upload, text extraction and chunk indexing, an in-browser PDF/sheet reader, page citations, streamed single-document RAG chat, structured summaries, a multi-format Document Converter (`PDF`, `TXT`, `MD`, `CSV`), conversation history, and delete confirmation modals.

## Stack

- **Web:** Vue 3, TypeScript, Vite, Vue Router, Pinia, TanStack Vue Query, PDF.js 6, `@supabase/supabase-js`.
- **API:** NestJS, `@supabase/supabase-js` (Postgres + pgvector RPC + Storage), `pdfjs-dist`, `xlsx`, `mammoth`, `pdfkit`, optional Redis + BullMQ.
- **AI provider:** SerpApi Google Gemini (`serpapi-gemini`) or OpenAI-compatible API (`AI_API_KEY`). Keys stay on the server.
- **Storage:** Private Supabase Storage bucket (`documents`) with owner-scoped paths served after ownership checks.

## Local Setup

Requirements: Node.js 20.19+ (or 22.12+), npm, and a Supabase project. (Redis is optional — without `REDIS_URL`, uploads are processed inline.)

1. Copy `.env.example` to `.env.local` at the project root and fill in your Supabase and AI keys:

   ```sh
   cp .env.example .env.local
   ```

2. Run [supabase/migrations/001_init.sql](supabase/migrations/001_init.sql) in the **Supabase SQL Editor** to create the tables, `pgvector` extension, and `match_document_chunks` RPC function.

3. Create a **private** Storage bucket named `documents` in **Supabase Dashboard → Storage**.

4. Install dependencies and start the app:

   ```sh
   npm install
   npm run dev
   ```

   Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` to the NestJS API on port `3000`.

## Scripts

- `npm run dev` — Run API and web dev servers concurrently.
- `npm run build` — Build `@adi/api` and `@adi/web`.
- `npm run typecheck -w @adi/web` — Typecheck frontend.
- `npm run format` — Format codebase with Prettier.

## API Overview

`/api/documents`, `/api/documents/:id`, `/api/documents/:id/status`, `/api/documents/:id/file`, `/api/documents/:id/pages/:page`, `/api/documents/:id/retry`, `/api/documents/:id/summary`, `/api/documents/:id/conversations`, `/api/conversations`, `/api/conversations/:id`, `/api/conversations/:id/messages/stream`, `/api/convert/:format`.
