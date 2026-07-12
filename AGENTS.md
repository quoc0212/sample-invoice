<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Project Guidelines

SimpleInvoice — a Next.js (App Router) + TypeScript invoicing app that wraps the 101 Digital sandbox APIs behind a Backend-for-Frontend (BFF) layer. See [README.md](README.md) for the full architecture write-up.

## Build and Test

- `npm run dev` — start the dev server
- `npm run lint` — eslint (must be clean)
- `npm test` — vitest unit tests (`src/lib/**/*.test.ts`)
- `npm run build` — production build + type-check. **Always run this after non-trivial edits** — it surfaces React Compiler purity errors and Tailwind v4 class warnings that editor diagnostics can report stale/cached.

## Architecture

- `src/app/api/**` — BFF route handlers. The browser only ever talks to these; they alone call `is-wso2-dev.101digital.io` / `api-neobank-dev.101digital.io`.
- `src/lib/session.ts` — cookie helpers (`applySessionCookies`, `clearSessionCookies`). Session = `access_token` + `org_token` in httpOnly/Secure/SameSite=Strict cookies, set and cleared together. **No refresh-token flow** — on a `401` from upstream, cookies are cleared and the client redirects to `/login`. Don't reintroduce silent token refresh unless explicitly asked.
- `src/lib/schemas.ts` — zod schemas shared by client forms and server-side route validation. Every API route validates input server-side, not just via the client form.
- `src/lib/invoice.ts` — `normalizeInvoice()` maps the raw invoice-service response (e.g. `status` is an array of `{key, value}` flags, not a plain string) into the flat `Invoice` type used by the UI.
- `src/proxy.ts` — route-level auth gate. Next 16 renamed the `middleware.ts` convention to `proxy.ts`; the exported function must be named `proxy`, not `middleware`.

## Conventions

- **English only** in UI copy and code comments — no Vietnamese.
- **Dark theme only** (no light/dark toggle) — see `src/app/globals.css` and the `bg-gray-900`/`bg-gray-800`/`text-gray-100` palette used across `src/app/**/page.tsx`.
- Invoices always have exactly one line item — this is an assessment requirement, not a limitation to remove.
- The invoice-service upstream path is `invoice-service` (with a hyphen) for **both** GET and POST — `invoiceservice` (no hyphen) 403s.
- React Compiler (`reactCompiler: true` in `next.config.ts`) rejects impure calls (`Date.now()`, `Math.random()`) written directly inside a component/handler body — extract them into a top-level helper function instead.
- Prefer canonical Tailwind v4 utility classes (`min-w-45`, `wrap-break-word`) over arbitrary-value brackets (`min-w-[180px]`, `break-words`).
