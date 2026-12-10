# ExamLoom — Automated MCQ Exam Platform

**ExamLoom** transforms study documents (`.pdf`, `.docx`, `.csv`) into interactive timed MCQ exams with 4-tier automatic answer-key detection, JWT cloud accounts powered by MongoDB Atlas, drift-free timers, and diagnostic post-test analytics.

---

## 🌟 Key Architecture & Capabilities

1. **Multi-Format Document Ingestion**
   - Unified parsing pipeline supporting native PDFs (`PyMuPDF` & `pdfplumber`), Word documents (`python-docx`), and CSV sheets (`pandas`, BOM-safe + delimiter auto-detection).
   - Strict MIME and magic-bytes validation with a 20 MB file size safeguard.

2. **4-Tier Automatic Answer Detection Engine**
   - **Tier 1 — Inline Answer Markers**: Matches explicit patterns like `Answer: B`, `Ans: (c)`, `Correct Option: D`, or `Key - A` without leaking keys into option text.
   - **Tier 2 — Marked Options**: Detects checkmarks, asterisks (`*`), or `(correct)` tags on specific options.
   - **Tier 3 — Trailing Answer Key Sections & Tables**: Separates end-of-document answer keys (`1. B`, `2. C`) and solution grids so they map accurately without creating phantom questions.
   - **Tier 4 — Human-in-the-Loop Safeguard**: Surfaces an amber warning badge in the Pre-Test Preview so users can fill missing keys manually or run an unscored practice session.

3. **Cloud Persistence & JWT Authentication (MongoDB Atlas + Motor)**
   - User-scoped accounts (`POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`) with bcrypt password hashing and HS256 JWT Bearer tokens.
   - Async `motor` driver storing `users`, `exams`, and `attempts` in MongoDB Atlas with startup indexes.
   - Public landing page (`/`), Login/Signup (`/login`, `/signup`), and protected workspace routes (`/dashboard`, `/upload`, `/exams/:id/setup`, `/exams/:id/take`, `/attempts/:id/report`).

4. **Server-Authoritative, Drift-Free Exam Runner**
   - Anti-cheat design: `correct_option` is stripped on the server before sending questions to the active test runner, with persisted shuffled-option mapping (`option_map`) for accurate grading.
   - Drift-free timer: Computes `clockOffset = server_now - Date.now()` and ticks `remainingMs = expires_at - (Date.now() + clockOffset)`, preventing client clock skew or tab-sleep drift.
   - Debounced auto-save persisting selections, clear-answer (`null`), review flags, and per-question time spent.
   - Celebratory submission burst screen transitioning to full diagnostic reports.

5. **Post-Test Diagnostic Report & Analytics**
   - Executive KPI Strip: Total Score, Accuracy Rate (`Correct / Attempted`), Completion Rate, and Time Used vs. Allotted.
   - Animated radial SVG score ring and Recharts performance breakdowns.
   - Question-by-Question Review Feed with filter pills (`All`, `Wrong Only`, `Correct`, `Skipped`) and side-by-side diffs.
   - One-click exports: Print-formatted PDF Scorecard (`@media print` clean white layout) and authenticated CSV downloads.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend Core** | React 19 + TypeScript + Vite |
| **Styling & UI** | Tailwind CSS v4 (Sunset Orange & Warm Cream theme) + Radix UI Primitives + Lucide Icons |
| **Client State** | Zustand with `localStorage` persistence (`examloom_auth`, `mcq_live_exam_session`) |
| **Animations** | Framer Motion springs & transitions (`reducedMotion="user"`) |
| **Charts** | Recharts (Radial Rings & Bar Breakdown) |
| **Backend API** | Python FastAPI + Pydantic v2 + PyJWT + Passlib (`bcrypt`) |
| **Database** | MongoDB Atlas via async `motor` (`pymongo[srv]`, `dnspython`) |
| **Document Parsers** | `pymupdf`, `pdfplumber`, `python-docx`, `pandas` |

---

## 🚀 Getting Started

### 1. Prerequisites
- Python 3.10+
- Node.js 18+ and `pnpm` (or `npm`)
- A MongoDB Atlas cluster connection string (`MONGODB_URI`)

### 2. Backend Setup & Startup
```powershell
# Navigate to backend directory
cd backend

# Copy environment template and configure MONGODB_URI & JWT_SECRET_KEY
copy .env.example .env

# Install dependencies
python -m pip install -r requirements.txt

# Start FastAPI server on 127.0.0.1:8000
python run.py
```
Backend API: `http://127.0.0.1:8000`  
Interactive Swagger docs: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup & Startup
```powershell
# In a new terminal, navigate to frontend directory
cd frontend

# Install dependencies
pnpm install

# Start Vite development server
pnpm dev
```
Frontend application: `http://localhost:5173`

---

## 🧪 Automated Testing

Run the integration test suite verifying MongoDB Atlas connection, JWT signup/login, document ingestion, key detection, shuffled-option grading, and CSV export:

```powershell
python backend/tests/test_platform.py
```

Run the frontend production build and TypeScript type-checker:

```powershell
cd frontend
pnpm build
```

---

## 📂 Project Structure

```
mcq-platform/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example             # Environment variables template (MONGODB_URI, JWT_SECRET_KEY)
│   ├── app/
│   │   ├── main.py              # FastAPI app with CORS & MongoDB lifespan connection
│   │   ├── config.py            # Settings via pydantic-settings
│   │   ├── database.py          # Async Motor client & startup indexes
│   │   ├── models/              # Domain enums (SourceType, AttemptStatus)
│   │   ├── schemas/             # Pydantic schemas (auth, exam, attempt, report)
│   │   ├── routers/             # API v1 routes (auth, uploads, exams, attempts)
│   │   ├── services/            # Auth/JWT, grading & drift-free timer logic
│   │   └── parsers/             # CSV, DOCX, PDF parsers & 4-tier answer detector
│   ├── tests/
│   │   └── test_platform.py     # Async MongoDB + JWT integration test suite
│   ├── requirements.txt
│   └── run.py                   # Development server runner (127.0.0.1:8000)
│
└── frontend/
    ├── index.html               # SEO meta tags, OG/Twitter tags & JSON-LD schema
    ├── public/
    │   ├── favicon.svg          # ExamLoom Sunset Orange vector icon
    │   ├── robots.txt
    │   ├── sitemap.xml
    │   └── sample-templates/    # Sample CSV, DOCX, and PDF test documents
    └── src/
        ├── app/                 # AppShell, ExamFocusLayout, ProtectedRoute, router
        ├── features/
        │   ├── home/            # PublicNavbar & interactive HomePage
        │   ├── auth/            # Login & Sign Up pages
        │   ├── dashboard/       # Protected Exam Library & Recent Attempts
        │   ├── upload/          # UploadDropzone, ParseStepper, QuestionPreview
        │   ├── config/          # DurationPresets, ExamConfigPanel
        │   ├── exam/            # CountdownTimer, QuestionCard, QuestionPalette, SubmitModal
        │   └── report/          # ScoreHeroCard, AnalyticsCharts, QuestionReview, ExportMenu
        ├── components/ui/       # Accessible UI primitives (AmbientBackdrop, Button, Card, Badge, Dialog, Progress)
        ├── stores/              # Zustand stores (useAuthStore, useExamStore, useUploadStore)
        ├── hooks/               # useExamTimer, useExamShortcuts, useLeaveGuard
        ├── lib/                 # apiClient (Axios JWT interceptor), motionPresets
        └── types/               # TypeScript interfaces matching backend models
```
