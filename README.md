# Banao Buzz — 100% Free & Private In-Browser Tools

An open-source, installable Progressive Web App (PWA) hosting **free in-browser utilities** that run directly on your device with **zero server uploads of your private files or inputs**.

---

## 1. Core Philosophy & Transparency

- **Runs on your device:** Calculations, text conversions, PDF manipulations, and image processing happen client-side in your browser's local memory. Your files and calculation inputs are never transmitted to external cloud servers.
- **Honest metrics:** No exaggerated tool counts or phantom frameworks. The catalog is a curated **161 ready tools** — every one fully implemented, tested against known answers, and running with no fake stubs — organised into 8 demand-led categories. Long-tail tools that nobody searches for were removed rather than padded out; unfinished entries stay hidden.
- **Free account, private files:** Every tool is free. A free account (Google, or email + password) is required to run a tool; browsing tool pages is open. Your files and inputs never leave your device. Favourites, recents, theme and local usage counters are stored in `localStorage`.
- **Transparent authentication:** Sign-in runs on Supabase. For signed-in users, Supabase stores strictly: email address, user ID, and an atomic usage counter (`tool_id`, `category_id`, `usage_count`, `last_used_at`). Users can permanently delete their profile and usage data at any time.

---

## 2. Monorepo Architecture

```text
banao-buzz-564/
├── apps/
│   └── web/                   # Next.js 15 App Router frontend PWA (React 19, Tailwind CSS)
├── packages/
│   ├── shared-types/          # Canonical TypeScript interfaces (ToolItem, FieldSpec, ResultView)
│   ├── tool-registry/         # 6 user-facing categories & smart typo-tolerant search
│   └── tool-engines/          # Client-side engines (calculators, converters, PDF, crypto, QR)
├── supabase/
│   └── migrations/            # Unified SQL migrations, RLS policies, and atomic RPC functions
├── tests/                     # Playwright offline verification tests
└── scripts/                   # Automated 100-customer stress audit and verification suites
```

---

## 3. The 6 User-Facing Categories

1. **PDF & Documents**: Merge PDFs, compress documents, stamp watermarks, and generate digital signatures locally using `pdf-lib`.
2. **Image & Design**: In-browser image compression, canvas color palettes, contrast ratio verification, and photo tools.
3. **Converters**: Multi-unit converter (length, mass, volume, temperature, data, speed, time, energy), case converter, UTF-8 Base64, and CSV to JSON.
4. **Calculators**: Mortgage and loan payment calculators with full amortization schedules, percentage calculators, compound growth, and clinical BMI.
5. **Professional & Code**: GST/VAT invoice and receipt generators (PDF), JSON formatter, SQL query formatter, regex tester, and strong password generator.
6. **Fun & Lifestyle**: Countdown timers, pomodoro cycles, vintage typewriter sound simulator, and 2048 offline puzzle game.

*Legal Notice: Document templates (such as Non-Disclosure Agreements, Privacy Policy templates, and Invoices) are provided for self-help and drafting convenience only and do not constitute formal legal advice.*

---

## 4. Local Storage & Privacy Disclosure

| Storage Key | Location | Purpose |
| :--- | :--- | :--- |
| `banao_usage_v1` | `localStorage` | Personal execution counts (device copy). |
| `banao_favourites_v1` | `localStorage` | Tool slugs pinned as favourites. |
| `banao_recents_v1` | `localStorage` | Recently accessed tools for quick navigation. |
| `banao_theme_v1` | `localStorage` | Color theme preference (`light`, `dark`, `system`). |
| `banao_supabase_auth_token`| `localStorage` | Supabase session JWT (only when logged in). |

---

## 5. Development & Verification

### Prerequisites
- Node.js `>= 22.0.0`
- pnpm `>= 9.0.0`

### Setup & Run
```bash
# 1. Install dependencies
pnpm install

# 2. Start local development server
pnpm dev

# 3. Open in your browser
http://localhost:3000
```

### Auth setup (when you connect Supabase)
Without keys, `pnpm dev` runs tools with a visible "Dev mode" banner (local bypass only). A production build without keys blocks Run with "Sign-in isn't set up yet."
1. Create a Supabase project; run the SQL in `supabase/migrations/` in order.
2. Put `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_APP_URL` in `apps/web/.env.local` and in Vercel.
3. Supabase → Authentication → Providers: enable Email (confirm email on) and Google (needs a Google Cloud OAuth client).
4. Supabase → Authentication → URL Configuration: add your site URL and `http://localhost:3000/**` to the redirect allow-list.
5. Replace the built-in email sender with a custom SMTP provider before launch (the default allows only a few emails per hour).

### Verification Pipeline
```bash
# Run all unit/contract suites (Phase 1–9, link integrity, and 100-customer stress audit)
pnpm test

# Run strict TypeScript typechecking
pnpm typecheck

# Run production Next.js build
pnpm build
# (for e2e, build with the test flag: NEXT_PUBLIC_E2E_AUTH_BYPASS=1 pnpm build)

# Run real-browser E2E tests (requires a prior build; installs Chromium once)
npx playwright install chromium
pnpm test:e2e
```

---

## 6. License

Banao Buzz is not released under an open-source licence: all rights are reserved. The third-party libraries it uses keep their own licences, listed in [docs/LICENSES.md](docs/LICENSES.md).
