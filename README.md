# BANAO BUZZ 564 — EPHEMERAL CLIENT-SIDE PWA TOOL SUITE

An elite, installable Progressive Web App (PWA) hosting **584 free browser tools** running 100% client-side with **zero server-side data retention**.

---

## 1. Key Architectural Directives

1. **Separated Monorepo Architecture**:
   - `apps/web`: Next.js 15 App Router frontend PWA (Tailwind CSS, Lucide icons, responsive workbench).
   - `apps/api`: Decoupled backend service for user authentication hooks and rate-limited telemetry.
   - `packages/shared-types`: Common TypeScript definitions for tools, profiles, and results.
   - `packages/tool-registry`: Categorized catalog and search index for all 584 tools.
   - `packages/tool-engines`: Client-side computational algorithms (crypto, calculators, formatters, converters).
   - `supabase/migrations`: Automated SQL migrations with Row Level Security (RLS) and atomic RPC functions.

2. **Anti-AI-Slop Design Language**:
   - **Swiss Industrial Utility**: Clean, monochromatic zinc palette with sharp 1px hairline borders (`border-zinc-800`).
   - High information density, tabular typography (`font-mono tabular-nums`).
   - Zero neon gradients, zero generic purple glow blobs, zero cartoonish cards.

3. **Divergent Dual-Platform Ergonomics**:
   - **Desktop (≥ 768px)**: Multi-pane workbench with searchable tool directory, split parameter/output view, keyboard shortcuts (`Cmd+K`, `Ctrl+Enter` to run).
   - **Mobile (< 768px)**: Native-feeling thumb-friendly navigation bar, segmented touch tabs (`[Input]` vs `[Output]`), sticky bottom execution buttons, and catalog drawers.

4. **Zero-Retention Ephemeral Privacy**:
   - User inputs, uploaded files, and computed outputs exist strictly in local device RAM.
   - Database (Supabase) stores strictly: user authentication credentials and anonymous feature usage counters ("Most Used Features").

5. **Full Legal Suite**:
   - `/legal/terms`: Terms of Service.
   - `/legal/privacy`: Zero-Retention Privacy Policy.
   - `/legal/data-guarantee`: Plain-Language Ephemeral Processing Guarantee.
   - `/legal/cookies`: Cookie & Local Storage Disclosure.
   - `/legal/acceptable-use`: Acceptable Use Policy.

---

## 2. All 584 Tools Across 28 Domains

### Part 1: Core 164 Tools
- **Calculators & Units (38 Tools)**: Mortgage & Amortization, Loan Payment, Investment & Compound Growth, Retirement 4% Rule, Salary Converter, Sales Tax, BMI, Calorie/BMR, Currency Converter, etc.
- **PDF & Documents (30 Tools)**: PDF Merger, Splitter, Compressor, Text Redactor, E-Signature Pad, Text/Image Watermark, PDF to Word/Excel/Markdown, etc.
- **Image & Design (26 Tools)**: Image Compressor, Resizer, Flipper/Rotator, Color Picker, EXIF Remover, GIF Maker, HEIC/AVIF/WebP Converter, CSS Gradient/Mesh/Glassmorphism generators, etc.
- **Developer & Security (24 Tools)**: JSON Formatter/Tree Viewer, CSV to JSON, SQL Query Formatter, Minifier/Beautifier, Regex Tester, JWT Decoder, Base64, UUID, Strong Password Generator, SHA-256 Hashes, etc.
- **Audio & Video (14 Tools)**: In-Browser Video Compressor, Trimmer, GIF Converter, Tab Audio Recorder, Mic Voice Recorder, Audio Trimmer, Frame to PNG, etc.
- **Business & Creators (12 Tools)**: GST/VAT Invoice, Pay Stub Generator, Payment Receipt with PAID stamp, ATS-Friendly Resume, HTML Email Signature, QR Code & Barcode generators, etc.
- **Local AI & OCR (10 Tools)**: AI Background Remover, Tesseract OCR, Whisper Speech-to-Text, WebLLM PDF Chat, Face Blur, Depth Map, etc.
- **P2P & Interactive (10 Tools)**: WebRTC P2P File Drop, Ephemeral Scrum Poker, 2048 Offline Game, Vintage Typewriter Simulator, Hacker Typer, etc.

### Part 2: 210 Expansion Features
- **Data Analytics, SQL & Spreadsheets (21 Features)**: In-Browser DuckDB-Wasm SQL, Parquet Viewer, Pivot Table, CSV Deduplicator, SQLite Browser, Mock Dataset Generator, etc.
- **3D, CAD & Spatial Tools (21 Features)**: STL 3D Print Viewer, GLTF PBR Inspector, STEP CAD Viewer, SVG-to-3D Extruder, Normal Map Generator, 360° Panorama Viewer, etc.
- **Hardware & Device Diagnostics (21 Features)**: Gamepad Stick-Drift, Keyboard Ghosting, Mouse Polling Rate, Monitor Refresh Rate, Dead Pixel Checker, Web MIDI, Web Audio FFT Spectrogram, etc.
- **Security & Cryptography (21 Features)**: AES-256-GCM Encryptor, Image Steganography, IPv4/IPv6 CIDR, chmod Calculator, Cron Builder, TOTP 2FA, SSH Keypair, etc.
- **Web Design, CSS, SVG & Accessibility (21 Features)**: WCAG Contrast Checker, Color-Blindness Simulator, PWA Icon Pack Generator, SVG Optimizer, CSS Grid/Flexbox playgrounds, etc.
- **Music & Audio Production (21 Features)**: Chromatic Tuner, Metronome, Ambient Noise Generator, 8-Track Drum Machine, Polyphonic Synth, Circle of Fifths, etc.
- **Math, Science & Education (21 Features)**: LaTeX Equation Editor, 2D Graphing, Matrix Operations, Truth Table, Base-N Programmer Calc, Periodic Table, Typing Trainer, etc.
- **Reading, Writing & Fonts (21 Features)**: Offline EPUB Reader, CBZ Comic Reader, Speed-Reader, Teleprompter, Readability Grader, Font Glyph Map, Text Diff, etc.
- **Business, Finance & Productivity (21 Features)**: Freelance Quote PDF, Purchase Order, Billable Time Tracker, Local Kanban, Splitwise Expense Splitter, Unit Economics, etc.
- **Camera, QR & Micro-Apps (21 Features)**: Camera QR Scanner, Batch QR Maker, Document Deskew Scanner, Offline Whiteboard, Mermaid Flowchart Studio, Mind Map, etc.

### Part 3: 210 Deep-Niche Features
- **GIS, Maps & Geospatial (21 Features)**: Shapefile to GeoJSON, Vector Map Exporter, Haversine Distance, Elevation Profile, Sun/Moon Ephemeris, GPX Simplifier, etc.
- **Genetics, Health & Fitness Lab (21 Features)**: DNA Reverse-Complement, Codon Translator, FASTA GC% Analyzer, Punnett Square, 1RM Calculator, Running Pace & Splits, etc.
- **Photography, Cinema & Print (21 Features)**: 3D LUT Grader, Crop-Factor & FoV, Depth of Field, False-Color IRE Exposure, RGB Scopes, Print Bleed & Margin checker, etc.
- **Electronics & IoT (21 Features)**: Web Serial Terminal, Web Bluetooth GATT, 555 Timer, PCB Trace Sizer, Resistor Color Code, Li-Ion Pack Builder, etc.
- **Legal, Compliance & Open Source (21 Features)**: Open Source License Generator, NDA PDF Builder, Terms/Privacy Builder, DMCA Notice, PII Regex Scanner, etc.
- **Social Media & Creators (21 Features)**: YouTube Chapter Validator, Audiogram Waveform Video, Carousel Image Slicer, 9:16 Safe-Zone Overlay, etc.
- **Gaming & Tabletop RPGs (21 Features)**: 2D Dungeon Map Painter, RPG Character Sheet Vault, 8-Bit Chiptune SFX Synth, Conway's Game of Life, Dice Roller, etc.
- **Home, DIY & Everyday Life (21 Features)**: Plywood Cut-List Optimizer, Paint Gallon Estimator, Tile & Grout Sizer, Staircase Stringer Geometry, Sourdough Hydration, etc.
- **DevOps, Kubernetes & Git (21 Features)**: Kubernetes YAML Builder, Dockerfile Linter, Multi-Stack .gitignore, Conventional Commits, Nginx Config, SemVer Range Tester, etc.
- **Language, Linguistics & Travel (21 Features)**: Script Transliterator, Anagram Solver, Cash Drawer Tally, Multi-Calendar Date Converter, World Plug & Voltage guide, etc.

---

## 3. Getting Started

```bash
# 1. Install dependencies
pnpm install

# 2. Start local development server
pnpm dev

# 3. Open in browser
http://localhost:3000
```
