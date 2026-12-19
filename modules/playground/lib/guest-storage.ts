import {
  createDefaultDemoTemplate,
  DEMO_WORKSPACE_LIMITS,
} from "./demo-template";
import type { TemplateFile, TemplateFolder } from "./path-to-json";

const GUEST_WORKSPACE_KEY = "vibecode_guest_workspace_v1";
const GUEST_SESSION_KEY = "vibecode_guest_id";
const EDITOR_PREFS_KEY = "vibecode_editor_prefs_v1";

export interface EditorPreferences {
  fontSize: number;
  tabSize: number;
  wordWrap: "on" | "off";
  minimap: boolean;
  inlineSuggestions: boolean;
}

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  fontSize: 14,
  tabSize: 2,
  wordWrap: "on",
  minimap: true,
  inlineSuggestions: true,
};

export interface WorkspaceStats {
  fileCount: number;
  totalBytes: number;
  oversizedFiles: string[];
}

export function countWorkspaceStats(folder: TemplateFolder): WorkspaceStats {
  let fileCount = 0;
  let totalBytes = 0;
  const oversizedFiles: string[] = [];

  function walk(node: TemplateFolder) {
    for (const item of node.items) {
      if ("folderName" in item) {
        walk(item);
      } else {
        fileCount += 1;
        const size = new Blob([item.content || ""]).size;
        totalBytes += size;
        if (size > DEMO_WORKSPACE_LIMITS.MAX_FILE_BYTES) {
          oversizedFiles.push(
            item.fileExtension ? `${item.filename}.${item.fileExtension}` : item.filename
          );
        }
      }
    }
  }

  walk(folder);

  return { fileCount, totalBytes, oversizedFiles };
}

export function validateGuestWorkspaceLimits(folder: TemplateFolder): {
  valid: boolean;
  error?: string;
  stats: WorkspaceStats;
} {
  const stats = countWorkspaceStats(folder);

  if (stats.fileCount > DEMO_WORKSPACE_LIMITS.MAX_FILES) {
    return {
      valid: false,
      error: `Demo mode is limited to ${DEMO_WORKSPACE_LIMITS.MAX_FILES} files. Sign up for unlimited workspace storage.`,
      stats,
    };
  }

  if (stats.oversizedFiles.length > 0) {
    return {
      valid: false,
      error: `File "${stats.oversizedFiles[0]}" exceeds the ${Math.round(DEMO_WORKSPACE_LIMITS.MAX_FILE_BYTES / 1024)} KB demo file limit.`,
      stats,
    };
  }

  if (stats.totalBytes > DEMO_WORKSPACE_LIMITS.MAX_TOTAL_BYTES) {
    return {
      valid: false,
      error: `Demo workspace exceeds the ${Math.round(DEMO_WORKSPACE_LIMITS.MAX_TOTAL_BYTES / 1024)} KB storage limit. Sign up for permanent cloud workspaces.`,
      stats,
    };
  }

  return { valid: true, stats };
}

export function ensureGuestSessionCookie(): void {
  if (typeof document === "undefined") return;
  const existing = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${GUEST_SESSION_KEY}=`));
  if (!existing) {
    const guestId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    document.cookie = `${GUEST_SESSION_KEY}=${guestId}; path=/; max-age=86400; SameSite=Lax`;
  }
}

export function loadGuestWorkspace(): TemplateFolder | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(GUEST_WORKSPACE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TemplateFolder;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.items)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGuestWorkspace(data: TemplateFolder): {
  saved: boolean;
  error?: string;
} {
  if (typeof window === "undefined") return { saved: false };
  const validation = validateGuestWorkspaceLimits(data);
  if (!validation.valid) {
    return { saved: false, error: validation.error };
  }
  try {
    window.localStorage.setItem(GUEST_WORKSPACE_KEY, JSON.stringify(data));
    return { saved: true };
  } catch {
    return {
      saved: false,
      error: "Browser storage is full. Please free up space or sign up for cloud storage.",
    };
  }
}

export function resetGuestWorkspace(): TemplateFolder {
  const defaultTemplate = createDefaultDemoTemplate();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        GUEST_WORKSPACE_KEY,
        JSON.stringify(defaultTemplate)
      );
    } catch {
    }
  }
  return defaultTemplate;
}

export function getOrInitGuestWorkspace(): TemplateFolder {
  const existing = loadGuestWorkspace();
  if (existing) return existing;
  return resetGuestWorkspace();
}

export function findDefaultEntryFile(folder: TemplateFolder): TemplateFile | null {
  const preferredNames = [
    "index.html",
    "App.tsx",
    "App.jsx",
    "server.js",
    "index.js",
    "README.md",
  ];

  const allFiles: TemplateFile[] = [];

  function collect(node: TemplateFolder) {
    for (const item of node.items) {
      if ("folderName" in item) {
        collect(item);
      } else {
        allFiles.push(item);
      }
    }
  }

  collect(folder);

  for (const name of preferredNames) {
    const found = allFiles.find((file) => {
      const fullName = file.fileExtension
        ? `${file.filename}.${file.fileExtension}`
        : file.filename;
      return fullName === name;
    });
    if (found) return found;
  }

  return allFiles[0] || null;
}

export function loadEditorPreferences(): EditorPreferences {
  if (typeof window === "undefined") return DEFAULT_EDITOR_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(EDITOR_PREFS_KEY);
    if (!raw) return DEFAULT_EDITOR_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<EditorPreferences>;
    return {
      fontSize:
        typeof parsed.fontSize === "number" &&
        parsed.fontSize >= 12 &&
        parsed.fontSize <= 22
          ? parsed.fontSize
          : DEFAULT_EDITOR_PREFERENCES.fontSize,
      tabSize: parsed.tabSize === 4 ? 4 : 2,
      wordWrap: parsed.wordWrap === "off" ? "off" : "on",
      minimap:
        typeof parsed.minimap === "boolean"
          ? parsed.minimap
          : DEFAULT_EDITOR_PREFERENCES.minimap,
      inlineSuggestions:
        typeof parsed.inlineSuggestions === "boolean"
          ? parsed.inlineSuggestions
          : DEFAULT_EDITOR_PREFERENCES.inlineSuggestions,
    };
  } catch {
    return DEFAULT_EDITOR_PREFERENCES;
  }
}

export function saveEditorPreferences(prefs: EditorPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EDITOR_PREFS_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new Event("vibecode-editor-prefs-updated"));
  } catch {
  }
}
