# Sign-in gate — design (approved in chat 2026-11-24)

**Intent:** Banao Buzz stays free, but running any tool requires a signed-in account (Google or email + password). Growth/ownership: every user is a known account.

**Goals**
- Run actions are gated: `ToolRunner`, `DesktopWorkstation`, `MobileNativeShell`, `PlaybookStudio` (single run and stack run).
- Sign-in: Google OAuth, or email + password (sign up and sign in). After sign-in the user lands back on the page they were on.
- Tool pages stay public and indexable; only Run is gated.
- Local dev with no Supabase keys: Run is allowed (dev bypass) with a visible banner. Production with no keys: Run is blocked with a clear message.

**Non-goals:** server-side enforcement (engines run in the browser, so this is a soft gate); paid plans; Supabase project setup (done later by the owner); the master-studio UI (separate plan).

**Anti-goals:** no guest mode, no "Continue as Guest" button, no fake identity, no silent no-op when blocked.

**Constraints:** keep existing Supabase schema/RPC; usage counters stay local-first and sync when signed in; follow existing cartoon UI tokens; typecheck + all test suites stay green.

**Approaches considered:** (1) gate each Run handler through one shared hook — chosen; (2) Next middleware gating pages — rejected, hurts SEO and cannot see client session; (3) wrap tools in a `<RequireAuth>` component — rejected, hides tool UI/inputs and SEO content.

**Left to builder:** exact modal copy/layout (cartoon style), password rules beyond min length 8.
