# InkSpace — Architecture

## 1. High-level picture

```
                ┌──────────────────────────── Vercel ────────────────────────────┐
 Browser ──────▶│ proxy.ts  (refresh session cookie, block guests from          │
 (React UI)     │            /dashboard and /admin)                             │
                │      │                                                         │
                │      ▼                                                         │
                │ Next.js App Router                                             │
                │   • Server Components  → read data (as the signed-in user)    │
                │   • Server Actions     → validate with Zod, then write data   │
                │   • Client Components  → forms, toasts, theme toggle          │
                └──────┬──────────────────────────────────────────────────────────┘
                       │  anon/publishable key + user JWT (never the service key)
                       ▼
                ┌──────────────────────────── Supabase ──────────────────────────┐
                │ Auth (email + password, password recovery)                     │
                │ PostgreSQL  ── Row Level Security on EVERY table ──            │
                │ Storage     (article-images, avatars buckets)                  │
                └────────────────────────────────────────────────────────────────┘
```

## 2. Defence in depth (three locks on the same door)

| Layer | Where | What it stops |
|---|---|---|
| 1. Proxy | `src/proxy.ts` | Guests reaching `/dashboard/*` or `/admin/*` (redirected to `/login?next=…`) |
| 2. Server check | each admin page / Server Action | A signed-in **non-admin** reaching admin screens or actions |
| 3. Row Level Security | PostgreSQL policies | Anyone calling the database directly with the public key — even if layers 1–2 had a bug |

Layer 3 is the one that truly protects the data; layers 1–2 give a good user experience.

## 3. Folder structure

```
inkspace/
├── docs/                     Architecture notes, screenshots
├── public/                   Static assets
├── supabase/
│   └── migrations/           SQL schema, RLS policies, storage, seed (Phase 2)
└── src/
    ├── app/                  Routes (App Router)
    │   ├── layout.tsx        Fonts, metadata, theme + toast providers
    │   └── globals.css       Design tokens (light/dark), Tailwind 4 theme
    ├── components/
    │   ├── ui/               Buttons, inputs, badges… (reusable primitives)
    │   ├── layout/           Navbar, footer, mobile menu
    │   ├── articles/         Cards, grids, article body, share bar
    │   ├── comments/         Comment list & form
    │   ├── dashboard/        Author dashboard pieces
    │   ├── admin/            Admin tables & moderation tools
    │   └── providers/        Theme + toast providers
    ├── fonts/                Self-hosted variable fonts (OFL licensed)
    ├── lib/
    │   ├── env.ts            Environment variable access + checks
    │   ├── utils.ts          cn(), slugify(), readingTime(), formatDate()
    │   └── supabase/
    │       ├── client.ts     Browser client
    │       ├── server.ts     Server client + server-only admin client
    │       └── proxy.ts      Session refresh + route guard logic
    ├── types/                Database types
    └── proxy.ts              Next.js 16 proxy (formerly "middleware")
```

## 4. Key decisions

- **Next.js 16 `proxy.ts`** — Next 16 renamed `middleware.ts` to `proxy.ts`; the project follows the new convention.
- **Cache Components disabled** — nearly every page reads the user's session cookie (navbar, bookmarks, comments, dashboards). Classic dynamic rendering keeps that simple and avoids prerender errors.
- **`getUser()` not `getSession()`** on the server — `getUser()` re-validates the token with Supabase Auth instead of trusting the cookie.
- **Service-role key** — only read inside `createAdminClient()` in `server.ts`, which imports `server-only`, so the build fails if it is ever pulled into browser code.
- **Self-hosted fonts** — Fraunces (headlines), Newsreader (article body), Instrument Sans (interface). No build-time dependency on Google Fonts.
- **Security headers** — `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` set in `next.config.ts`.
