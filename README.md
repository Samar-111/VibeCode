# 🧠 VibeCode – AI-Powered Web IDE

**VibeCode** is a blazing-fast, cloud-ready, AI-integrated web IDE built in the browser using **Next.js 15 (App Router)**, **WebContainers**, **Monaco Editor**, and **Google Gemini API** (with a fallback to **local Ollama LLMs**). It features real-time in-browser code execution, an interactive terminal, and a smart AI assistant sidebar.
LIVE LINK- https://vibe-code-sage.vercel.app/

---

## 🚀 Key Features

*   👤 **OAuth Authentication** – Secure login using NextAuth v5 (Auth.js) with GitHub & Google OAuth.
*   🗂️ **Dynamic Project Explorer** – Full file tree management (create, rename, delete files/directories).
*   🎨 **Interactive Dashboard** – Manage your playgrounds with real-time search and template filters (React, Next.js, Express, Hono, Vue, Angular).
*   ⚙️ **In-Browser WebContainers** – Run Node.js runtimes, install npm packages, and execute server-side or client-side code directly in your browser.
*   💻 **Embedded xterm.js Terminal** – Fully interactive shell linked directly to the WebContainer runtime.
*   🖊️ **Monaco Code Editor** – Pro-level code editing with syntax highlighting, auto-formatting, and intelligent completions.
*   🤖 **Dual-Mode AI Engine**:
    *   **Primary (Cloud)**: Powered by Google Gemini (`gemini-2.5-flash`) for instant, high-quality code completion and chat responses.
    *   **Secondary (Local)**: Automatically falls back to local Ollama (`codellama:latest`) if no cloud API key is present.
*   💡 **AI Code Completion** – Trigger code completions with `Ctrl + Space` or double `Enter`, and accept recommendations with `Tab`.
*   💬 **AI Chat Assistant** – A sidebar chat module that understands your project files and helps write, explain, or refactor code.

---

## 🧱 Tech Stack

<p align="center">
  <!-- Framework & Language -->
  <img src="https://skillicons.dev/icons?i=nextjs,typescript,javascript" />
  <!-- UI & Styling -->
  <img src="https://skillicons.dev/icons?i=tailwind,html,css" />
  <!-- Authentication & Database -->
  <img src="https://skillicons.dev/icons?i=github,mongodb" />
  <!-- Development Tools -->
  <img src="https://skillicons.dev/icons?i=nodejs,npm,prisma" />
</p>

| Layer | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router) |
| **Language** | TypeScript |
| **Database ORM** | Prisma Client (MongoDB) |
| **Authentication** | NextAuth v5 (Auth.js) |
| **AI Backend** | Google Gemini API + Ollama (Local Fallback) |
| **IDE Engine** | Monaco Editor |
| **Client Runtime** | WebContainers |
| **Terminal** | xterm.js |

---
## ScreenShots

<img width="1917" height="972" alt="Screenshot 2026-11-29 140424" src="https://github.com/user-attachments/assets/43f1f5e2-b053-40d6-88d9-c8a9d9370a01" />
<img width="1913" height="972" alt="Screenshot 2026-11-29 140437" src="https://github.com/user-attachments/assets/ae1e3087-fa30-42b3-becc-48eaadebb86b" />
<img width="1917" height="967" alt="Screenshot 2026-11-29 140506" src="https://github.com/user-attachments/assets/4f23c2e5-340e-4b22-820a-e1147d13d3f7" />


## 🏗️ System Architecture

VibeCode follows a **hybrid browser-cloud architecture** built on **Next.js 15 App Router**. Code editing, Node.js runtime execution, package installation, and terminal emulation run directly inside the user's browser via **WebContainers**, while authentication, project persistence, starter scaffolding, and AI inference are handled by Next.js server endpoints, Server Actions, and **MongoDB** via **Prisma**.

```mermaid
flowchart TB
    subgraph Browser["Browser Client (React 19 + Next.js App Router)"]
        UI_Dash["Dashboard UI (app/dashboard/page.tsx)"]
        subgraph IDE["IDE Workspace (app/playground/[id]/page.tsx)"]
            Explorer["File Explorer & Tabs (Zustand: useFileExplorer)"]
            Monaco["Monaco Editor + Inline AI (useAISuggestions)"]
            ChatUI["AI Chat Side Panel (AIChatSidePanel)"]
            subgraph Sandbox["WebContainer Sandbox (@webcontainer/api)"]
                VFS["Virtual Filesystem & Node.js Runtime"]
                Term["xterm.js Terminal (TerminalComponent)"]
                Preview["Live App Preview (iframe)"]
            end
        end
    end

    subgraph Edge["Next.js Edge & HTTP Security Layer"]
        MW["Auth Middleware (middleware.ts + auth.config.ts)"]
        Headers["COOP/COEP Headers (next.config.ts)"]
    end

    subgraph Server["Next.js 15 Backend (Route Handlers & Server Actions)"]
        AuthHandler["Auth API (/api/auth/[...nextauth] + auth.ts)"]
        TemplateAPI["Template Loader (GET /api/template/[id])"]
        CompletionAPI["AI Completion (POST /api/code-completion)"]
        ChatAPI["AI Chat (POST /api/chat)"]
        Actions["Server Actions (modules/*/actions)"]
        AIGateway["Unified AI Gateway (lib/ai.ts)"]
    end

    subgraph External["External Services & Persistence"]
        OAuth["GitHub & Google OAuth 2.0"]
        Gemini["Google Gemini API (gemini-2.5-flash)"]
        Ollama["Local Ollama Fallback (codellama:latest)"]
        DB[("MongoDB Atlas / Local (Prisma ORM: lib/db.ts)")]
        Starters["Starter Templates (vibecode-starters/*)"]
    end

    UI_Dash -->|Route Auth Check| MW
    Headers -->|Enables SharedArrayBuffer| VFS
    MW -->|Session & OAuth Flow| AuthHandler

    UI_Dash -->|Playground CRUD & Stars| Actions
    Explorer -->|Save / Load Tree| Actions
    Explorer -->|Initial Scaffold| TemplateAPI
    Explorer -->|Sync Files| VFS
    Monaco -->|Completion Requests| CompletionAPI
    ChatUI -->|Chat Requests| ChatAPI
    VFS -->|Streams Shell I/O| Term
    VFS -->|server-ready URL| Preview

    AuthHandler <--> OAuth
    AuthHandler <--> DB
    Actions <--> DB
    TemplateAPI -->|Scans & serializes via os.tmpdir| Starters
    TemplateAPI -->|Reads Playground record| DB
    CompletionAPI --> AIGateway
    ChatAPI --> AIGateway
    AIGateway -->|Primary when GEMINI_API_KEY set| Gemini
    AIGateway -->|Fallback when offline / no key| Ollama
```

### Architectural Layers

1. **Client IDE & In-Browser Runtime (`app/`, `modules/playground/`, `modules/webcontainers/`)**
   * **Dashboard (`app/dashboard/page.tsx`)**: Server-rendered (`force-dynamic`) entry point feeding `ProjectListContainer`, enabling instant search, template filtering (`React`, `Next.js`, `Express`, `Vue`, `Hono`, `Angular`), star marking, and playground creation/duplication.
   * **Workspace State (`useFileExplorer` & `usePlayground`)**: A **Zustand** store (`modules/playground/hooks/useFileExplorer.tsx`) tracks open editor tabs, active files, unsaved changes, and recursive file/folder CRUD operations, while `usePlayground` coordinates loading and saving serialized project trees.
   * **Editor & Inline AI (`PlaygroundEditor` + `useAISuggestions`)**: Wraps **Monaco Editor** and captures cursor context/line position to fetch inline suggestions from `/api/code-completion`, paired with `AIChatSidePanel` (`modules/ai-chat/`) for code review, debugging, and refactoring chats.
   * **WebContainers Sandbox (`useWebContainer`, `WebContainerPreview`, `TerminalComponent`)**: Boots `@webcontainer/api` in the browser (enabled by `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` in `next.config.ts` so `SharedArrayBuffer` is available). `transformToWebContainerFormat` (`transformer.ts`) converts `TemplateFolder` JSON into WebContainer's virtual filesystem tree, runs `npm install` and `npm run start`, pipes terminal streams to **xterm.js**, and loads the resulting dev server URL inside an `<iframe>`.

2. **Edge Security & Authentication (`middleware.ts`, `auth.config.ts`, `auth.ts`, `routes.ts`)**
   * Uses a split **NextAuth v5 (Auth.js)** architecture: `auth.config.ts` keeps provider setup (GitHub with RFC 9207 `issuer` + Google OAuth) Edge-compatible for `middleware.ts`, which enforces route rules from `routes.ts` (including a local mock-user bypass when `AUTH_GITHUB_ID="dummy"`).
   * `auth.ts` configures the full Node.js runtime session handler with `PrismaAdapter(db)`, a `jwt` session strategy, automatic OAuth account linking in the `signIn` callback, and role/ID injection in `jwt` and `session` callbacks.

3. **Backend BFF Layer — REST Route Handlers & Server Actions**
   * **REST API Endpoints (`app/api/`)**:
     * `GET /api/template/[id]` — Queries the playground's `template` type in MongoDB, locates the starter directory via `lib/template.ts` (bundled into Vercel serverless builds with `outputFileTracingIncludes` in `next.config.ts`), converts files to serialized JSON using `path-to-json.ts` via `os.tmpdir()`, validates JSON, and returns `{ success, templateJson }`.
     * `POST /api/code-completion` — Analyzes surrounding code context (`analyzeCodeContext`: detects language, framework, cursor scope, comments, and incomplete syntax patterns) and returns inline completions via `lib/ai.ts`.
     * `POST /api/chat` — Validates chat messages and the last 10 turns of conversation history, applies a coding-assistant system prompt, and returns AI responses via `lib/ai.ts`.
     * `GET/POST /api/auth/[...nextauth]` — Handles OAuth callbacks, CSRF checks, and session routes.
   * **Next.js Server Actions (`modules/*/actions/index.ts`)**:
     * `modules/dashboard/actions/index.ts` — `createPlayground`, `getAllPlaygroundForUser`, `editProjectById`, `deleteProjectById`, `duplicateProjectById`, and `toggleStarMarked`.
     * `modules/playground/actions/index.ts` — `getPlaygroundById` and `SaveUpdatedCode` (`db.templateFile.upsert`).
     * `modules/auth/actions/index.ts` — `currentUser`, `getUserById`, and `getAccountByUserId`.

4. **Dual-Mode AI Gateway (`lib/ai.ts`)**
   * Provides unified `generateText` and `generateChatResponse` functions shared by both AI endpoints.
   * Attempts cloud inference via the **Google Gemini API** (`gemini-2.5-flash` on `generativelanguage.googleapis.com/v1beta`) when `GEMINI_API_KEY` is present, and seamlessly falls back to a local **Ollama** instance (`http://localhost:11434/api/generate`, `codellama:latest`) when running offline or without an API key.

5. **Database Layer (`prisma/schema.prisma`, `lib/db.ts`)**
   * Singleton `PrismaClient` connected to **MongoDB** with 6 core models:
     * **`User` & `Account`**: Stores user identity, roles (`USER`, `ADMIN`, `PREMIUM_USER`), and linked OAuth provider tokens.
     * **`Playground`**: Stores workspace metadata (`title`, `description`, `template` enum across 6 stacks) owned by a `User`.
     * **`TemplateFile`**: Stores the entire serialized workspace directory/file tree as a `Json` document (`playgroundId` unique) for instant workspace reload.
     * **`StarMark`**: Composite-key (`userId`, `playgroundId`) join model tracking starred playgrounds.
     * **`ChatMessage`**: Model for user/assistant chat messages indexed by `userId`.

### Core Data Flow: Playground Boot & Save Cycle

1. **Load**: Navigating to `/playground/[id]` triggers `usePlayground(id)` -> `getPlaygroundById(id)`. If a saved `TemplateFile` document exists in MongoDB, it parses and mounts immediately; otherwise, the client fetches `GET /api/template/[id]` to scan the starter template from `vibecode-starters/`.
2. **Execute**: `useWebContainer` boots the browser runtime; `WebContainerPreview` transforms the JSON tree with `transformToWebContainerFormat`, mounts it into the virtual filesystem, executes `npm install` followed by `npm run start`, and renders the live app preview alongside `xterm.js`.
3. **Sync & Persist**: Saving edits (`handleSave`) writes updated file contents directly into the running WebContainer (`writeFileSync`) for hot reload and persists the updated `TemplateFolder` JSON to MongoDB via `SaveUpdatedCode`.

### Directory Structure

```text
VibeCode/
├── app/
│   ├── (root)/                  # Landing page and layout
│   ├── (auth)/auth/sign-in/     # OAuth sign-in page
│   ├── dashboard/               # Dynamic playground management dashboard
│   ├── playground/[id]/         # Split-pane IDE workspace page
│   └── api/
│       ├── auth/[...nextauth]/  # NextAuth v5 route handlers
│       ├── chat/                # AI chat REST endpoint (POST)
│       ├── code-completion/     # AI inline code completion REST endpoint (POST)
│       └── template/[id]/       # Starter template JSON generator (GET)
├── modules/
│   ├── ai-chat/                 # AI chat sidebar panel UI
│   ├── auth/                    # Auth actions, hooks, and sign-in/user UI
│   ├── dashboard/               # Dashboard actions, search/filter container, modals
│   ├── home/                    # Landing header and footer
│   ├── playground/              # Monaco editor, file tree explorer, Zustand store, hooks
│   └── webcontainers/           # WebContainer lifecycle hooks, JSON transformer, xterm.js terminal
├── components/
│   ├── providers/               # Next-themes provider
│   └── ui/                      # ShadCN / Radix UI primitives
├── lib/
│   ├── ai.ts                    # Unified Gemini + Ollama fallback client
│   ├── db.ts                    # Singleton PrismaClient
│   ├── template.ts              # Template enum-to-directory mapping
│   └── utils.ts                 # Classname utilities
├── prisma/schema.prisma         # MongoDB schema & models
├── vibecode-starters/           # Scaffold templates (react-ts, nextjs-new, express-simple, vue, hono, angular)
├── auth.ts & auth.config.ts     # NextAuth v5 Node + Edge-split configuration
├── middleware.ts & routes.ts    # Route protection & auth redirect rules
└── next.config.ts               # COOP/COEP headers & Vercel output file tracing
```

---

## 🛠️ Getting Started (Local Development)

### 1. Clone the Repository
```bash
git clone https://github.com/Samar-111/VibeCode.git
cd VibeCode
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Local Environment
Create a `.env.local` file in the root directory:
```env
DATABASE_URL="mongodb://127.0.0.1:27017/vibecode?replicaSet=rs0"
AUTH_SECRET="your_generate_secret_phrase"

# GitHub OAuth
AUTH_GITHUB_ID="your_github_client_id"
# GitHub Client Secret
AUTH_GITHUB_SECRET="your_github_client_secret"

# Google OAuth (Optional)
AUTH_GOOGLE_ID="your_google_client_id"
# Google Client Secret
AUTH_GOOGLE_SECRET="your_google_client_secret"

# Google Gemini API (Optional, falls back to Ollama if omitted)
GEMINI_API_KEY="your_gemini_api_key"
```

### 4. Push Database Schema
Ensure MongoDB is running locally, then push the Prisma schema:
```bash
npx prisma db push
```

### 5. Run the App
```bash
npm run dev
```
Open `http://localhost:3000` to access the editor.

---

## ☁️ Production Deployment (Vercel)

### 1. MongoDB Atlas Setup
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Go to **Network Access** and add `0.0.0.0/0` to allow Vercel to connect.
3. Obtain your connection string. Make sure to specify a database name (e.g. `/vibecode`) in the path:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/vibecode?retryWrites=true&w=majority`

### 2. Register OAuth Apps
*   **GitHub**: Go to Developer Settings -> OAuth Apps. Set Homepage to your Vercel URL and authorization callback to `https://<your-vercel-domain>/api/auth/callback/github`.
*   **Google**: Go to Google Cloud Console -> Credentials. Set Javascript origins to your Vercel URL and redirect URIs to `https://<your-vercel-domain>/api/auth/callback/google`.

### 3. Configure Vercel Environment Variables
Add the following keys under **Project Settings -> Environment Variables** on Vercel:
*   `DATABASE_URL` (Your MongoDB Atlas URL)
*   `AUTH_SECRET` (A secure random string for AuthJS encryption)
*   `AUTH_GITHUB_ID` & `AUTH_GITHUB_SECRET` (GitHub credentials)
*   `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` (Google credentials, optional)
*   `GEMINI_API_KEY` (Your Gemini API Key, optional)

*Note: In NextAuth v5, `AUTH_URL` and `NEXTAUTH_URL` are not needed on Vercel as they are automatically resolved.*

### 4. Deploy and Push Schema
Run the database sync against your MongoDB Atlas cluster from your terminal:
```bash
# Temporarily paste your Atlas url in your local .env, then run:
npx prisma db push
```

Deploy your changes to Vercel. Next.js will build, package the starter templates via file-tracing rules, and launch your application!

---

## ⌨️ IDE Keyboard Shortcuts

*   `Ctrl + Space` / `Double Enter`: Request AI inline code suggestion.
*   `Tab`: Accept the inline code suggestion.

---

## 📄 License
This project is licensed under the [MIT License]
