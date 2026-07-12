# Simple Invoice

Simple Invoice is a Next.js (App Router) application for invoice management, designed around secure third-party API integration with production-minded token handling.

This README is intentionally written as a mini architecture proposal to clearly communicate technical reasoning, trade-offs, and implementation choices.

## 1. Introduction and Setup Guide

### Requirements

- Node.js 20+
- npm 10+

### Install and run

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open:

- http://localhost:3000

### Testing and linting

```bash
npm run lint   # eslint
npm test       # vitest (schemas + invoice normalization unit tests)
npm run build  # production build + type-check
```

### Environment configuration

Before running the app, copy `.env.example` to `.env.local` and fill in valid credentials.

Required variables:

- `CLIENT_ID`
- `CLIENT_SECRET`
- `AUTH_BASE_URL`
- `API_BASE_URL`

## 2. Architecture Decisions

### 2.1 BFF (Backend-for-Frontend) with Next.js Route Handlers

The most important architecture decision in this project is using a BFF layer through Next.js Route Handlers.

Instead of letting the browser call external services directly, the client only talks to internal API endpoints:

- `POST /api/auth/login`
- `GET /api/invoices`
- `POST /api/invoices/create`

Route Handlers act as the server-side gateway:

1. Receive browser requests.
2. Call external auth and invoice services.
3. Enforce token and security policies server-side.
4. Return controlled responses to the frontend.

Benefits:

- External API contracts are not exposed directly to the browser.
- Authentication, retries, logging, validation, and policy enforcement are centralized.
- The system can be extended with RBAC, audit trails, and anti-abuse controls without major UI rewrites.

### 2.2 Token security by design: hide `access_token` and `org_token` from the browser

`access_token` and `org_token` are kept entirely on the server and stored in cookies with strict security attributes:

- `HttpOnly`: frontend JavaScript cannot read tokens (mitigates token theft via XSS).
- `Secure`: cookies are sent only over HTTPS in production.
- `SameSite=Strict`: reduces CSRF risk in cross-site contexts.

This creates a clear trust boundary:

- The browser never needs direct token access.
- The frontend focuses on UX and business flow.
- Security-sensitive logic remains isolated in the server layer.

This is the key production-grade highlight of the solution.

The identity server's `access_token` has a real ~1 hour lifetime
(`expires_in: 3600`), independent of the cookie's own max-age. When it
expires, upstream calls in `/api/invoices` and `/api/invoices/create` return
`401`, the session cookies are cleared (`clearSessionCookies` in
`src/lib/session.ts`), and the client redirects the user back to `/login` to
re-authenticate. A refresh-token based silent-renewal flow was intentionally
left out to keep the token lifecycle simple and explicit; re-authenticating
is the natural next hardening step if session longevity becomes a priority.

### 2.3 Layered validation (Client -> Server)

Validation is applied in multiple layers to catch bad input early and preserve reliability:

- Client-side: schema and form-state validation for immediate feedback.
- Server-side: defensive checks before making upstream API calls.

Goal: balance user experience and robustness by never fully trusting client input.

### 2.4 Route-level auth gating and security headers

- `src/proxy.ts` (this Next.js version renamed the `middleware.ts` convention to `proxy.ts` — see deprecation notice at https://nextjs.org/docs/messages/middleware-to-proxy) redirects unauthenticated requests to `/login` and redirects authenticated users away from `/login`, based on the presence of the `access_token` cookie.
- `next.config.ts` sets baseline security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`) on every response.
- All API routes (`src/app/api/**`) validate their input server-side with `zod` schemas in `src/lib/schemas.ts`, in addition to client-side form validation.

### 2.5 Invoice list and detail

- `/` — invoice list: search (keyword), status filter, sort by field/order, and page-size/pagination controls, calling `GET /api/invoices`.
- `/invoices/[invoiceNumber]` — invoice detail ("view"), looked up via the same search API filtered by `keyword=<invoiceNumber>` (Appendix A does not expose a get-by-id endpoint).
- `/invoices/create` — invoice creation form with a single line item, per the assessment requirement.

## 3. Value-Added Contributions

### 3.1 Library choices for correctness and maintainability

- `zod`: provides explicit, composable schemas that are easy to test and evolve.
- `react-hook-form`: offers performant form state management with minimal re-renders.
- `@hookform/resolvers`: integrates schema validation cleanly into form workflows.

Practical impact:

- Fewer runtime bugs from invalid inputs.
- Faster onboarding thanks to explicit validation rules.
- Earlier detection of edge cases before requests hit upstream systems.

### 3.2 AI-assisted SDLC acceleration (Copilot/LLM)

During implementation, AI coding assistants (Copilot/LLM) were used as engineering accelerators for:

- Rapid boilerplate generation (Route Handlers, form scaffolding, typings).
- Faster iteration on repetitive patterns and refactoring proposals.
- Reduced lookup time for API usage patterns and integration structure.

Performance assessment:

- High leverage for repetitive and scaffolding-heavy tasks.
- Effective for speeding up prototype-to-hardening iterations.
- Still requires disciplined engineering review for correctness, security, and business alignment.

In short, AI was applied as a productivity multiplier, not a replacement for engineering judgment.

## 4. Testing

Unit tests (Vitest) cover the `zod` validation schemas (`src/lib/schemas.ts`) and invoice-normalization logic (`src/lib/invoice.ts`), run via `npm test`.

## 5. Quick Reviewer Notes

- BFF endpoints are located under `src/app/api`.
- Main request flow is browser -> BFF -> external services.
- Natural next hardening steps: refresh-token strategy, structured observability, and integration tests for Route Handlers.
