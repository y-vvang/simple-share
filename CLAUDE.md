# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm run dev` — dev server (Turbopack; output goes to `.next/dev`, separate from build output)
- `npm run check` — the verification command: wipe `.next`, `next typegen` (regenerates the globally available `PageProps` / `LayoutProps` / `RouteContext` types), ESLint, `tsc --noEmit`. There is no test suite. (`rimraf` is a globally installed package on this machine; `npm run` scripts execute under `cmd.exe`, so keep them Windows-safe.)
- `npm run lint` — ESLint only (flat config in `eslint.config.mjs`; `next lint` no longer exists and `next build` never lints)
- `npm run build` / `npm run start`
- `npm run db:push` — apply `src/lib/db/schema.ts` to the database: `src/lib/db/prepush.ts` → `drizzle-kit push` → `src/lib/db/postpush.ts`, all loading `.env.local`. drizzle-kit cannot manage triggers — put trigger DDL in the prepush (drop) / postpush (recreate) hooks.

## The app

Ultra-lightweight (极轻量) file sharing with two modes:

1. **Cloud upload** — file stored in the database, streamed end to end in fixed-size chunks.
2. **Hardcoded (base64)** — file content base64-encoded into the URL fragment of a `/h#…` link; the viewer decodes it fully client-side, nothing is stored server-side.

### Routes

- `/` — upload panel + hardcode panel + credential file-listing panel
- `/file/{credential}/{index}` — server-rendered file card; inline preview for image/video/audio (fullscreen-capable) and `text/*` (mono `pre`), QR card, download / open-in-new-window buttons
- `/file/{credential}/{index}/raw` — streamed file bytes (`?dl=1` switches `Content-Disposition` to attachment)
- `/h` — hardcode viewer (client-side hash decode; media preview, `text/*` mono preview, QR card)
- `/admin` — admin operations: enter `DELETE_SECRET_TOKEN` + credential → list (public data) / delete files
- `/api/upload` (POST, raw body = file, query: credential/name) · `/api/quota` (GET) · `/api/files` (GET — public per-credential listing) · `/api/admin/files` (DELETE only, `x-admin-token` header)

### Key design decisions

- **Streaming**: files live in `file_chunks` rows of `constants.upload.chunkBytes` (1MB). Upload reads `request.body` incrementally into one reusable buffer, inserting a chunk row each time it fills; download pulls one chunk per `ReadableStream` pull. The file is never fully buffered in memory in either direction.
- **Quota**: `credential_usage.used_bytes` is maintained by triggers on `files` insert/delete (prepush drops, postpush recreates them — drizzle-kit cannot manage triggers). The upload route pre-checks the cap, then re-checks the trigger-maintained total after streaming to settle concurrent uploads.
- **Ordinals**: the `{index}` in `/file/{c}/{i}` is claimed atomically from `credential_usage.last_seq` (insert … onConflictDoUpdate … returning). `last_seq` only grows: deleted ordinals leave gaps, so a shared URL never comes to point at different content.
- **Failure = delete the row**: any mid-upload error (Content-Length mismatch, client abort, over cap) deletes the `files` row — the delete trigger rolls `used_bytes` back and cascades chunk cleanup. Deletion in the admin route relies on the same trigger.
- **Public listing**: `/api/files` is unauthenticated by design — anyone entering a credential sees its filenames/sizes/ordinals; only deletion is privileged (admin page + token). `FileTable` is the shared table used by both the home listing panel and the admin page.
- **QR**: one `QrCard` client component (QR rendered from the qrcode-generator module matrix, PNG via canvas / SVG via Blob download, module pixel size from `constants.qr.modulePx`). On `/file` and `/h` it encodes the page URL itself; over `constants.qr.maxUrlLength` it degrades to a hint.

## Architecture

- Next.js 16 App Router, all TypeScript, `src/app` + `src/lib`, alias `@/*` → `src/*`.
- Data layer in `src/lib/db/`: `index.ts` creates the libsql client from `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` and exports the Drizzle instance plus `c(column)` → `sql.raw(column.name)` (use it to reference column names inside hand-written trigger SQL). Production database is Turso Cloud; local development uses sqlite3 via a libsql `file:` URL in `.env.local`.
- Env vars (`.env.local`, see `.env.example`): `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `DELETE_SECRET_TOKEN`.
- React Compiler is enabled (`reactCompiler: true` in `next.config.ts`) — manual `useMemo`/`useCallback` memoization is unnecessary.
- `robots.ts` disallows all user agents — share links are meant to stay unlisted.
- ESLint: unused identifiers warn, and are ignored when prefixed with `_`.

## Styling (DESIGN.md)

- Tailwind CSS v4. Arbitrary values (`x-[value]`) are banned except lengths and pure numbers — express any other value through the theme (`@theme` in `globals.css`) or CSS variables.
- Minimalist BBS / bulletin-board aesthetic. Light mode only; no dark mode.
- Palette: `#FFFFFF`, `#000000`, `#999999`, `#0E90D2` (accent), `#BFBFBF`, `#A0A0A0`; background image `public/bg.png` (already wired in `globals.css`).

## Next.js 16 differences (verified against the bundled docs)

- `params` / `searchParams` props and `cookies()` / `headers()` are Promises — `await` them. Type route props with the typegen'd globals `PageProps<'/route'>` and `RouteContext<'/route'>` instead of hand-written types.
- Turbopack is the default bundler for dev and build; a `webpack` key in `next.config.ts` fails the build.
- `middleware.ts` is deprecated → `proxy.ts`, and proxy runs on the Node.js runtime only (no edge).
- Route Handlers use plain Web `Request`/`Response`. `GET` handlers are not cached by default; `use cache` cannot appear directly inside a handler body — extract it to a helper function.
- `serverRuntimeConfig` / `publicRuntimeConfig` are removed — use environment variables (`NEXT_PUBLIC_` prefix for client-readable values).
