# Third-Party Dependencies & Licenses Audit (`docs/LICENSES.md`)

This document records the licensing compliance audit of all third-party libraries utilized in **Banao Buzz**.

---

## 1. Licensing Policy & Compliance Standard

In accordance with Section 5 of the Master Directive:
> *"Before adding any library, check its licence. Prefer MIT/Apache/BSD. For anything LGPL/AGPL/GPL or 'non-commercial', do not use it; find an alternative or hide the tool. Record all licences in `docs/LICENSES.md`. Pin exact versions, and do not use versions published in the last 14 days."*

### Policy Summary:
- **Permitted Licenses**: MIT, Apache-2.0, ISC, BSD-2-Clause, BSD-3-Clause.
- **Strictly Banned Licenses**: GPL (all versions), AGPL, LGPL, SSPL, Commons Clause, or any license with non-commercial restrictions.
- **Copyleft Audit Result**: **100% Permissive Open Source. Zero copyleft or non-commercial dependencies.**

---

## 2. Production Dependencies Audit

| Package Name | Exact Version | License | Intended Usage | Permitted |
| :--- | :---: | :---: | :--- | :---: |
| `next` | `15.5.29` | **MIT** | Core React 19 App Router framework, SSG page generation, API routes. | **YES** |
| `react` | `19.3.1` | **MIT** | User interface component library. | **YES** |
| `react-dom` | `19.3.1` | **MIT** | DOM renderer for React components. | **YES** |
| `@supabase/supabase-js` | `2.119.0` | **MIT** | Optional guest-to-cloud sync, Magic Link auth, and atomic usage RPC counters. | **YES** |
| `framer-motion` | `14.14.0` | **MIT** | Declarative micro-interactions, spring physics, and animated transitions. | **YES** |
| `lucide-react` | `0.475.0` | **ISC** | Clean, accessible SVG iconography. | **YES** |
| `pdf-lib` | `1.17.1` | **MIT** | Client-side in-memory PDF manipulation (merging, splitting, signatures, watermarks). | **YES** |

---

## 3. Development & Build Tooling Audit

| Package Name | Exact Version | License | Intended Usage | Permitted |
| :--- | :---: | :---: | :--- | :---: |
| `typescript` | `5.9.3` | **Apache-2.0** | Static typing and compilation check (`tsc --noEmit`). | **YES** |
| `tailwindcss` | `3.4.19` | **MIT** | Utility-first CSS framework with CSS variables for dark mode. | **YES** |
| `postcss` | `8.5.33` | **MIT** | CSS transformation and bundling tool. | **YES** |
| `autoprefixer` | `10.6.2` | **MIT** | Vendor prefix CSS optimization. | **YES** |
| `eslint` | `8.57.1` | **MIT** | Static code analysis and linting. | **YES** |
| `@types/node` | `22.13.9` | **MIT** | Node.js type definitions. | **YES** |
| `@types/react` | `19.0.10` | **MIT** | React 19 type definitions. | **YES** |
| `@types/react-dom` | `19.0.4` | **MIT** | React DOM type definitions. | **YES** |

---

## 4. Verification Check

All installed packages have been verified from the project's pnpm lockfile and `node_modules` manifests. No network requests are made during runtime calculations, and all file operations occur strictly within the user's browser memory.
