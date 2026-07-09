# Synapto AI 🧠✨

Synapto AI is a premium, next-generation AI-powered academic workspace and study assistant. Built for students and researchers, it compiles scattered lectures, textbooks, screenshots, and study guides into high-retention learning resources—including automated spaced-repetition flashcards, interactive concept quizzes, study timelines, and real-time conceptual feedback.

---

## 🌟 Key Features

### 1. 📁 Rich Note Workspaces & Uploadthing Integration
* **Interactive Workspace:** Create, edit, and search through multiple rich markdown note-taking workspaces.
* **Drag-and-Drop Uploader:** Smooth drag-and-drop dropzones integrated directly into the workspace UI, featuring native `XMLHttpRequest` upload percentage progress bars.
* **Storage Provider:** Multi-file tracking backed by Uploadthing CDN, supporting images (up to 4MB) and PDF documents (up to 8MB).

### 2. 📄 Advanced PDF Page-by-Page Splitter & Classifier
* **Page Splitting:** Split large PDF files page-by-page using `pdfjs-dist` legacy node rendering inside background tasks.
* **Dynamic Classifier:** Scans pages on-the-fly and automatically classifies them:
  * **Searchable pages** ($>50$ characters of embedded text) are routed to LLMs for clean markdown formatting.
  * **Scanned/Image-heavy pages** are routed to the **Hybrid OCR Router** to run visual character recognition.

### 3. 🖼️ Multimodal Vision Processor
* **Multimodal Extraction:** Direct transcription of screenshots, lecture slides, diagrams, and formulas.
* **Three-Tier Vision Routing:**
  * **Gemini 2.0 Flash:** Native multimodal processing for images and high-fidelity PDF reading.
  * **Groq Vision (Llama-4-Scout / Llama-3.2-Vision):** Automatically falls back to Groq for image inputs if Gemini key is busy or restricted.
  * **Local Tesseract.js:** Runs local client-side OCR for simple, text-based scanned documents.
* **Diagram descriptions:** Translates tables, charts, graphs, flowcharts, and diagrams into clean markdown representations.

### 4. ⚙️ Asynchronous Processing Pipeline & Atomic Transactions
* **Timeout-Resistant:** The server instantly initiates a background pipeline and returns an immediate response to the client to avoid timeouts on large documents.
* **Atomic Transactions:** Cleans raw text, appends it to study notes, generates 5 spaced-repetition flashcards, and builds 3 quiz questions inside a single transactional database write using **Prisma Transactions**.

### 5. 🎯 Active Recall Interactive Quizzes
* **AI Quiz Compiler:** Instantly compile custom multiple-choice quizzes matching the note topics.
* **Difficulty Adjustments:** Select between **Easy**, **Medium**, and **Hard** modes.
* **Performance Logs:** Compiles score metrics, saves quiz history logs, and displays detailed score analytics panels.

### 6. 🗂️ Spaced Repetition Flashcards
* **Adaptive Card decks:** Generate flashcard decks from study notes or add cards manually.
* **Interactive Flip layout:** Clean CSS 3D-card flipping animation.
* **Review statuses:** Mark card difficulty as Easy, Medium, or Hard to optimize study rotations.

### 7. 🤖 Global AI Study Companion
* **Floating Chat Assistant:** A persistent study widget on the side of the dashboard, always ready to discuss notes, explain formulas, or offer study suggestions.

### 8. 🏆 Streaks, Badges, & Gamification
* **Streaks & Progress:** Track daily log-in streaks, earn experience points (XP), and level up with a visually striking custom celebration screen.
* **Achievements panel:** Unlock achievements and inspect custom description badges inside interactive UI modals.

---

## 🛠️ Technology Stack

* **Frontend:** Next.js 16.2.10 (App Router), React 19, TypeScript
* **Development Build System:** Turbopack
* **Styling & Design System:** Tailwind CSS 4, custom HSL variable themes, glassmorphism design variables, responsive layouts, 3D card flips, skeleton shimmers.
* **Database & ORM:** Prisma ORM with Neon PostgreSQL database server.
* **Storage Service:** Uploadthing API.
* **Authentication:** NextAuth.js credentials routing.
* **AI Engines:** xAI (Grok 2), Groq (Llama 3.3, Llama 4 Scout), Google Gemini Developer API (Gemini 2.0 Flash).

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
# Database Connection
DATABASE_URL="your-postgresql-neon-connection-string"

# NextAuth Configuration
NEXTAUTH_SECRET="your-super-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# AI & Multimodal Credentials
GROK_API_KEY="your-groq-or-xai-api-key"
GEMINI_API_KEY="your-gemini-api-key"

# Storage Uploadthing Token
UPLOADTHING_TOKEN="your-uploadthing-app-token"
```

### 5. Initialize Database Schema
Generate the Prisma Client and push the schema migration to Neon PostgreSQL:
```bash
npx prisma generate
npx prisma db push
```

### 6. Start Development Server
Run the local dev server using Next.js with Turbopack:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) on your web browser to check the workspace.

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
│   │   ├── dashboard/       # Dashboard workspace screens
│   │   ├── globals.css      # Design system variables & custom utilities
│   │   └── page.tsx         # Main interactive landing page
│   ├── components/          # Reusable UI component templates
│   │   ├── NotesClient.tsx  # Drag-and-drop workspace uploader
│   │   ├── QuizClient.tsx   # Interactive MCQ engine
│   │   ├── Sidebar.tsx      # Sidebar tracker & XP progression bars
│   │   └── GlobalChat.tsx   # Persistent AI chat assistant widget
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Core engine helpers (vision, splitters, pipelines)
│   │   ├── pdf-splitter.ts  # pdfjs-dist page parsing logic
│   │   ├── pipeline.ts      # Asynchronous transactional pipeline
│   │   ├── vision-processor.ts # Gemini/Groq vision controller
│   │   └── grok.ts          # Groq text generator layer
│   ├── utils/               # Common helper utilities
│   └── proxy.ts             # Auth security middleware router
├── next.config.ts           # Next.js bundler exclusions & root configuration
├── tsconfig.json            # TypeScript settings
└── package.json             # Workspace dependencies
```

---

## 🔒 Security & Middleware
Protected routes under `/dashboard/:path*` are fully guarded by standard auth middleware configured inside `src/proxy.ts`, denying access to unauthenticated requests.
