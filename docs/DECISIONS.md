# Architecture & Engineering Decisions Record (`docs/DECISIONS.md`)

This document records key architectural decisions made throughout the forensic overhaul of **Banao Buzz**, following the mandate rule:
> *"If you hit a decision, choose the safest option, write the choice in `docs/DECISIONS.md` with one line of reasoning, and continue."*

---

### Decision 01: Consolidated Single-Tier Backend Architecture
- **Choice**: Deleted obsolete standalone service `apps/api`; consolidated all backend APIs and telemetry into Next.js 15 App Router endpoints backed directly by Supabase.
- **Reasoning**: Eliminates dual-maintenance drift, avoids insecure unauthenticated proxies, and leverages Supabase Row-Level Security directly from client and edge routes.

### Decision 02: Honest Launch Scoping (51 Ready Tools / 533 Hidden)
- **Choice**: Set status of exactly 51 tools to `ready` with 100% certified client-side engines, setting all other 533 catalog entries to `status: 'hidden'` until their domain engines are fully implemented.
- **Reasoning**: Strictly enforces the Prime Directive: honest and smaller beats impressive and fake; showing stubs or mock outputs to normal users destroys product credibility.

### Decision 03: Purge of Substring Slug Routing (`slug.includes`)
- **Choice**: Replaced all `slug.includes(...)` substring routing across components and engines with an exact `Map<string, ToolEngine>` lookup registry.
- **Reasoning**: Substring matching caused fatal collisions where unrelated tools (e.g. general calculators) silently defaulted to the Mortgage Calculator.

### Decision 04: Preservation of Numeric Zero via Nullish Coalescing
- **Choice**: Replaced all `parseFloat(x) || <default>` patterns with `parseNumeric(val, fallback)` using nullish coalescing (`??`).
- **Reasoning**: The logical OR operator `||` treats `0` as falsy, silently erasing user-entered values like 0% tip, 0% sales tax, or 0 down payment.

### Decision 05: Native WebCrypto Over Node.js Polyfills
- **Choice**: Built SHA-1, SHA-256, SHA-384, SHA-512, and PBKDF2 utilities using browser-native `crypto.subtle` and `crypto.getRandomValues`, avoiding Node `require('crypto')` or `Buffer`.
- **Reasoning**: WebCrypto is standard in all modern browsers and Web Workers, providing fast, hardware-accelerated crypto with zero bundler polyfill overhead.

### Decision 06: Pure TypeScript ISO/IEC 18004 QR Code Engine
- **Choice**: Implemented an authentic QR matrix generator featuring Reed-Solomon polynomial error correction over Galois Field GF(256) rather than mock pixel drawings.
- **Reasoning**: Guarantees that every generated QR code is immediately decodable by any smartphone camera or standard barcode scanner.

### Decision 07: Elimination of Aggressive Cache-Wiping Script
- **Choice**: Removed the root layout script that called `caches.keys().then(...) => delete()`, deploying a proper Serwist service worker with precaching and runtime fallback.
- **Reasoning**: Deleting caches on every page visit completely breaks offline PWA capabilities; versioned caches preserve offline utility execution.

### Decision 08: Six Collapsed User-Facing Categories
- **Choice**: Collapsed 28 internal developer domain tags into 6 clear user-facing buckets: **PDF Tools**, **Image & Photos**, **Unit & Data Converters**, **Calculators**, **Professional & Business**, and **Fun & Utilities**.
- **Reasoning**: Non-technical users think in everyday actions rather than engineering domains; internal tags remain indexed for search synonyms.

### Decision 09: Native Node.js Test Harness for CI Gates and KAT Vectors
- **Choice**: Enforced all Known-Answer Test (KAT) vectors and CI gates using native `node:test` and `node:assert/strict`.
- **Reasoning**: Executes in under 2 seconds across 347 tests without external network dependencies or headless browser download failures in isolated CI environments.
