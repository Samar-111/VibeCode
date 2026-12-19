import type { TemplateFolder } from "./path-to-json";

export const DEMO_WORKSPACE_LIMITS = {
  MAX_FILES: 25,
  MAX_FILE_BYTES: 100 * 1024,
  MAX_TOTAL_BYTES: 512 * 1024,
} as const;

const DEMO_PACKAGE_JSON = `{
  "name": "vibecode-demo-starter",
  "version": "1.0.0",
  "private": true,
  "description": "Interactive full-stack Node.js demo workspace in VibeCode",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {}
}
`;

const DEMO_SERVER_JS = `const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

const tasks = [
  { id: 1, title: "Explore the Monaco code editor", done: true },
  { id: 2, title: "Edit public/index.html or server.js and press Ctrl+S", done: false },
  { id: 3, title: "Run ls or node -v in the WebContainer terminal", done: false }
];

let nextId = 4;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function serveStaticFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, \`http://localhost:\${PORT}\`);

  if (url.pathname === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, {
      status: "ok",
      runtime: "WebContainer Node.js",
      uptimeSeconds: Math.round(process.uptime())
    });
  }

  if (url.pathname === "/api/tasks" && req.method === "GET") {
    return sendJson(res, 200, { tasks });
  }

  if (url.pathname === "/api/tasks" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}");
        const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
        if (!title) {
          return sendJson(res, 400, { error: "Task title is required" });
        }
        const created = { id: nextId++, title: title.slice(0, 120), done: false };
        tasks.unshift(created);
        return sendJson(res, 201, { task: created });
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON body" });
      }
    });
    return;
  }

  if (url.pathname.startsWith("/api/tasks/") && req.method === "PATCH") {
    const id = Number(url.pathname.split("/").pop());
    const task = tasks.find((item) => item.id === id);
    if (!task) {
      return sendJson(res, 404, { error: "Task not found" });
    }
    task.done = !task.done;
    return sendJson(res, 200, { task });
  }

  const target = url.pathname === "/" ? "/index.html" : url.pathname;
  const safePath = path.normalize(target).replace(/^(\\.\\.(\\/|\\\\|$))+/, "");
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  serveStaticFile(res, fullPath);
});

server.listen(PORT, () => {
  console.log(\`VibeCode Demo App running on http://localhost:\${PORT}\`);
});
`;

const DEMO_INDEX_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>VibeCode Interactive Demo</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <main class="container">
      <header class="hero">
        <span class="badge">Live WebContainer Sandbox</span>
        <h1>VibeCode Demo App</h1>
        <p>
          Running a real Node.js HTTP backend and interactive frontend inside your browser.
          Edit any file in the editor, save with <strong>Ctrl+S</strong>, and hit Refresh!
        </p>
      </header>

      <section class="card">
        <div class="card-header">
          <h2>Interactive Task Board</h2>
          <span id="server-status" class="status">Checking API...</span>
        </div>

        <form id="task-form" class="task-form">
          <input
            id="task-input"
            type="text"
            placeholder="Add a new task to the Node.js API..."
            maxlength="120"
            required
          />
          <button type="submit">Add Task</button>
        </form>

        <ul id="task-list" class="task-list"></ul>
      </section>
    </main>

    <script src="/app.js"></script>
  </body>
</html>
`;

const DEMO_STYLES_CSS = `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: Inter, system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at top, #1f1218 0%, #09090b 65%);
  color: #f4f4f5;
  min-height: 100vh;
  padding: 2rem 1rem;
}

.container {
  max-width: 680px;
  margin: 0 auto;
}

.hero {
  text-align: center;
  margin-bottom: 2rem;
}

.badge {
  display: inline-block;
  padding: 0.3rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #fda4af;
  background: rgba(233, 63, 63, 0.14);
  border: 1px solid rgba(233, 63, 63, 0.35);
  margin-bottom: 0.75rem;
}

h1 {
  font-size: 2.25rem;
  font-weight: 800;
  background: linear-gradient(90deg, #fb7185, #ef4444, #f472b6);
  -webkit-background-clip: text;
  color: transparent;
  margin-bottom: 0.75rem;
}

.hero p {
  color: #a1a1aa;
  line-height: 1.6;
  font-size: 0.95rem;
}

.card {
  background: rgba(24, 24, 27, 0.85);
  border: 1px solid #27272a;
  border-radius: 1rem;
  padding: 1.5rem;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
  gap: 0.75rem;
}

.card-header h2 {
  font-size: 1.1rem;
  font-weight: 600;
}

.status {
  font-size: 0.75rem;
  padding: 0.25rem 0.6rem;
  border-radius: 9999px;
  background: rgba(34, 197, 94, 0.12);
  color: #4ade80;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

.task-form {
  display: flex;
  gap: 0.6rem;
  margin-bottom: 1.25rem;
}

.task-form input {
  flex: 1;
  background: #09090b;
  border: 1px solid #3f3f46;
  color: #fafafa;
  border-radius: 0.5rem;
  padding: 0.65rem 0.85rem;
  font-size: 0.9rem;
}

.task-form input:focus {
  outline: none;
  border-color: #e93f3f;
}

.task-form button {
  background: #e93f3f;
  color: white;
  border: none;
  border-radius: 0.5rem;
  padding: 0.65rem 1rem;
  font-weight: 600;
  cursor: pointer;
}

.task-form button:hover {
  background: #dc2626;
}

.task-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.task-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 0.9rem;
  background: #18181b;
  border: 1px solid #27272a;
  border-radius: 0.6rem;
  cursor: pointer;
  transition: border-color 0.2s;
}

.task-item:hover {
  border-color: #52525b;
}

.task-item.done span {
  text-decoration: line-through;
  color: #71717a;
}
`;

const DEMO_APP_JS = `const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const statusEl = document.getElementById("server-status");

async function checkHealth() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    statusEl.textContent = data.runtime + " • Online";
  } catch {
    statusEl.textContent = "Offline";
  }
}

async function loadTasks() {
  const res = await fetch("/api/tasks");
  const data = await res.json();
  renderTasks(data.tasks || []);
}

function renderTasks(tasks) {
  taskList.innerHTML = "";
  tasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.done ? " done" : "");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(task.done);

    const text = document.createElement("span");
    text.textContent = task.title;

    li.appendChild(checkbox);
    li.appendChild(text);

    li.addEventListener("click", async () => {
      await fetch("/api/tasks/" + task.id, { method: "PATCH" });
      await loadTasks();
    });

    taskList.appendChild(li);
  });
}

taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;

  await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title })
  });

  taskInput.value = "";
  await loadTasks();
});

checkHealth();
loadTasks();
`;

const DEMO_README_MD = `# VibeCode Demo Starter

Welcome to **VibeCode Guest Demo Mode**!

## Try these steps:
1. Open \`public/index.html\` or \`public/styles.css\` in the File Explorer.
2. Make a change in the Monaco Editor and press **Ctrl + S** to sync with WebContainer.
3. Click the **Refresh** button in the Preview toolbar to see your update live.
4. Create new files or folders from the **+** menu in the File Explorer.
5. Run commands like \`node -v\` or \`ls\` in the embedded Terminal below.

> Changes in Demo Mode are stored locally in your browser. Sign up anytime to save projects permanently to your account.
`;

export function createDefaultDemoTemplate(): TemplateFolder {
  return {
    folderName: "Root",
    items: [
      {
        folderName: "public",
        items: [
          {
            filename: "index",
            fileExtension: "html",
            content: DEMO_INDEX_HTML,
          },
          {
            filename: "styles",
            fileExtension: "css",
            content: DEMO_STYLES_CSS,
          },
          {
            filename: "app",
            fileExtension: "js",
            content: DEMO_APP_JS,
          },
        ],
      },
      {
        filename: "server",
        fileExtension: "js",
        content: DEMO_SERVER_JS,
      },
      {
        filename: "package",
        fileExtension: "json",
        content: DEMO_PACKAGE_JSON,
      },
      {
        filename: "README",
        fileExtension: "md",
        content: DEMO_README_MD,
      },
    ],
  };
}
