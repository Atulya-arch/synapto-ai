# Synapto AI 🧠✨

Synapto AI is a premium, next-generation AI-powered academic workspace and study assistant. Built for students and researchers, it compiles scattered lectures, textbooks, screenshots, and study guides into high-retention learning resources—including automated spaced-repetition flashcards, interactive concept quizzes, study timelines, and real-time conceptual feedback.

---

## 🌟 Key Features

### 1. 📁 Rich Note Workspaces & Uploadthing Integration
* **Interactive Workspace:** Create, edit, and search through multiple rich markdown note-taking workspaces.
* **Drag-and-Drop Uploader:** Smooth drag-and-drop dropzones integrated directly into the workspace UI, featuring native `XMLHttpRequest` upload percentage progress bars.
* **Storage Provider:** Multi-file tracking backed by Uploadthing CDN, supporting images (up to 4MB) and PDF documents (up to 8MB).
* **Strict Ownership Checks:** Every attachment upload, processing, and deletion request is authenticated against note ownership to prevent unauthorized data access.

### 2. 📄 Advanced PDF Page-by-Page Splitter & Classifier
* **Page Splitting:** Split large PDF files page-by-page using `pdfjs-dist` node rendering inside asynchronous background tasks.
* **Dynamic Classifier:** Scans pages on-the-fly and automatically classifies them:
  * **Searchable pages** ($>50$ characters of embedded text) are extracted and cleaned into formatted markdown notes.
  * **Scanned/Image-heavy pages** are rendered into high-fidelity image buffers and routed through the **Hybrid OCR Router**.

### 3. 🖼️ Multimodal Vision Processor & Hybrid OCR
* **Multimodal Extraction:** Direct transcription and analysis of screenshots, lecture slides, diagrams, and formulas.
* **Resilient Multi-Tier Vision Routing:**
  * **Gemini Flash Lite (`gemini-flash-lite-latest`):** High-speed, multimodal vision processing for document images and high-fidelity PDF reading.
  * **Groq Vision (`qwen/qwen3.8-27b`):** Fast multimodal vision fallback if Gemini is busy or rate-limited.
  * **Local Tesseract.js OCR:** Client/server local OCR fallback ensuring scanned documents and screenshots always extract text even during external API downtime.
* **Visual Diagram Extraction:** Translates tables, charts, graphs, flowcharts, and diagrams into clean markdown representations.

### 4. ⚙️ Asynchronous Processing Pipeline & Atomic Transactions
* **Timeout-Resistant Pipeline:** The server immediately returns an acknowledgment while running OCR and vision extraction in a detached background worker.
* **Atomic Transactions:** Database mutations (saving notes, awarding XP, unlocking badges, and submitting quizzes) are executed atomically via `prisma.$transaction` to eliminate race conditions.
* **Graceful Failure Handling:** If all OCR/Vision providers fail, attachments are marked with status `FAILED` and an informative diagnostic message rather than saving fake mock data.

### 5. 🎯 Secure Active Recall Interactive Quizzes
* **Server-Side Grading:** Clients submit selected answers only; scores are securely calculated server-side against database records to prevent cheating.
* **Redacted Answer Keys:** `GET /api/quiz` and quiz generation endpoints redact correct answers until the user submits their attempt.
* **Single-Award XP Protection:** Experience points (XP) for quiz attempts are strictly awarded on the first completion attempt, preventing XP replay exploits.
* **Difficulty Adjustments:** Select between **Easy**, **Medium**, and **Hard** modes.

### 6. 🗂️ Spaced Repetition Flashcards & Safe Saving
* **Adaptive Card Decks:** Automatically generate flashcard decks from study notes or create cards manually.
* **Zod-Validated Generation:** All AI-generated flashcards, quizzes, and concept notes are parsed and validated strictly with **Zod** schemas.
* **Deduplication on Save:** Intelligent deduplication prevents creating redundant flashcards and quizzes during repeated manual note saves.
* **Interactive Flip Layout:** Clean CSS 3D-card flipping animation with Easy/Medium/Hard review states.

### 7. 🤖 Global AI Study Companion & Rate Limiting
* **Persistent AI Study Chat:** Floating sidebar companion ready to explain concepts, summarize formulas, or generate study plans.
* **Quota Protection:** In-memory sliding-window rate limiters across AI endpoints prevent accidental API quota exhaustion.

### 8. 🏆 Streaks, Badges, & Gamification
* **Atomic Gamification:** User streak tracking and XP increments are executed atomically (`increment: amount`) inside database transactions.
* **Level Progression:** Dynamic XP bars, level thresholds, and celebration modals upon level-up.
* **Achievements Panel:** Unlock milestone badges and inspect achievement criteria.

---

## 🛠️ Technology Stack

* **Frontend:** Next.js 16.2.10 (App Router), React 19, TypeScript (Strict Mode)
* **Development Engine:** Webpack compiler mode (optimized for Tailwind CSS v4 stability)
* **Styling & Design System:** Tailwind CSS 4, custom HSL variable themes, glassmorphism panels, responsive layouts, 3D card flips, skeleton shimmers.
* **Database & ORM:** Prisma ORM with Neon PostgreSQL serverless database.
* **Storage Service:** Uploadthing API.
* **Authentication:** NextAuth.js with JWT session strategy and global TypeScript module augmentation (`next-auth.d.ts`).
* **AI Engines:**
  * **Groq:** `openai/gpt-oss-120b` (Text generation) & `qwen/qwen3.8-27b` (Vision analysis)
  * **Google Gemini:** `gemini-flash-lite-latest` (Multimodal vision & text)
  * **Local OCR:** `tesseract.js` (Offline text recognition)

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have **Node.js (v18+)** and **npm** installed on your system.

### 2. Clone the Repository
```bash
git clone https://github.com/Atulya-arch/synapto-ai.git
cd synapto-ai
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Setup Environment Variables
Create a `.env` file in the root directory and configure the following variables:
```env
# Database Connection (Neon PostgreSQL)
DATABASE_URL="postgresql://<user>:<password>@<host>/<database>?sslmode=require"

# NextAuth Configuration
NEXTAUTH_SECRET="your-super-secret-key-change-in-production"
NEXTAUTH_URL="http://localhost:3000"

# AI & Multimodal Credentials
GROK_API_KEY="your-groq-api-key"
GEMINI_API_KEY="your-gemini-api-key"

# Storage Uploadthing Token
UPLOADTHING_TOKEN="your-uploadthing-token"
```

### 5. Initialize Database Schema
Generate the Prisma Client and push the schema migration to PostgreSQL:
```bash
npx prisma generate
npx prisma db push
```

### 6. Start Development Server
Run the local dev server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 📂 Project Structure

```
synapto-ai/
├── prisma/                  # Database schema mapping
│   └── schema.prisma
├── public/                  # Static assets and icons
├── src/
│   ├── app/                 # Next.js App Router (pages and API routes)
│   │   ├── api/             # API Endpoints (notes, quizzes, flashcards, auth)
│   │   ├── dashboard/       # Dashboard workspace screens (notes, quiz, flashcards, tasks)
│   │   ├── globals.css      # Design system variables & custom utilities
│   │   └── page.tsx         # Main interactive landing page
│   ├── components/          # Reusable UI component templates
│   │   ├── NotesClient.tsx  # Workspace editor and attachment management
│   │   ├── QuizClient.tsx   # Interactive MCQ engine with server-side grading
│   │   ├── Sidebar.tsx      # Sidebar tracker & XP progression bars
│   │   └── GlobalChat.tsx   # Persistent AI chat assistant widget
│   ├── lib/                 # Core engine helpers
│   │   ├── ai-control.ts    # Rate limiting & quota guardrails
│   │   ├── auth.ts          # Centralized NextAuth configuration
│   │   ├── grok.ts          # Groq text generator & Zod response validator
│   │   ├── ocr-router.ts    # Hybrid Tesseract / Vision OCR routing
│   │   ├── pdf-splitter.ts  # PDF rendering & page classification
│   │   ├── pipeline.ts      # Asynchronous document processing pipeline
│   │   ├── prisma.ts        # Prisma client singleton
│   │   ├── streak.ts        # Atomic streak and achievement updates
│   │   ├── vision-processor.ts # Gemini / Groq multimodal vision controller
│   │   └── xp.ts            # Atomic XP increment helper
│   ├── types/               # Type declarations & NextAuth augmentation
│   │   └── next-auth.d.ts
│   └── proxy.ts             # Auth security middleware router
├── next.config.ts           # Next.js bundler exclusions & configuration
├── tsconfig.json            # TypeScript settings
└── package.json             # Dependencies and build scripts
```

---

## 🔒 Security & Quality Assurance

* **Type Safety:** Full TypeScript strict-mode compliance with zero type assertions (`as any`) in authentication contexts.
* **Server-Side Grading:** Prevents client-side manipulation of test scores and XP rewards.
* **Atomic DB Isolation:** All critical multi-step database mutations use `prisma.$transaction`.
* **Fail-Fast Security:** In production mode, missing `NEXTAUTH_SECRET` triggers an immediate fatal startup error to prevent insecure deployments.
