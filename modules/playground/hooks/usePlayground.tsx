import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

import type { TemplateFolder } from "../lib/path-to-json";
import { getPlaygroundById, SaveUpdatedCode } from "../actions";
import {
  ensureGuestSessionCookie,
  getOrInitGuestWorkspace,
  resetGuestWorkspace,
  saveGuestWorkspace,
} from "../lib/guest-storage";

interface PlaygroundData {
  id: string;
  title?: string;
  template?: string;
  isDemo?: boolean;
  [key: string]: unknown;
}

interface UsePlaygroundReturn {
  playgroundData: PlaygroundData | null;
  templateData: TemplateFolder | null;
  isLoading: boolean;
  error: string | null;
  isDemoMode: boolean;
  loadPlayground: () => Promise<void>;
  saveTemplateData: (data: TemplateFolder) => Promise<void>;
  resetDemoWorkspace: () => Promise<TemplateFolder | null>;
}

export const usePlayground = (id: string): UsePlaygroundReturn => {
  const isDemoMode = id === "demo";
  const [playgroundData, setPlaygroundData] = useState<PlaygroundData | null>(
    null
  );
  const [templateData, setTemplateData] = useState<TemplateFolder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlayground = useCallback(async () => {
    if (!id) return;

    if (id === "demo") {
      try {
        setIsLoading(true);
        setError(null);
        ensureGuestSessionCookie();
        const guestTemplate = getOrInitGuestWorkspace();
        setPlaygroundData({
          id: "demo",
          title: "VibeCode Demo Starter",
          template: "NODE_DEMO",
          isDemo: true,
        });
        setTemplateData(guestTemplate);
      } catch (err) {
        console.error("Error loading demo playground:", err);
        setError("Failed to initialize Demo workspace");
      } finally {
        setIsLoading(false);
      }
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const data = await getPlaygroundById(id);

      if (!data) {
        setError("Playground not found or you do not have permission to view it.");
        setPlaygroundData(null);
        setTemplateData(null);
        return;
      }

      setPlaygroundData(data as PlaygroundData);
      const rawContent = data.templateFiles?.[0]?.content;

      if (typeof rawContent === "string") {
        const parsedContent = JSON.parse(rawContent) as TemplateFolder;
        setTemplateData(parsedContent);
        return;
      }

      const res = await fetch(`/api/template/${id}`);

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error("Please sign in to access this workspace.");
        }
        throw new Error(`Failed to load template: ${res.status}`);
      }

      const templateRes = await res.json();

      if (templateRes.templateJson && Array.isArray(templateRes.templateJson)) {
        setTemplateData({
          folderName: "Root",
          items: templateRes.templateJson,
        });
      } else {
        setTemplateData(
          templateRes.templateJson || {
            folderName: "Root",
            items: [],
          }
        );
      }
    } catch (err) {
      console.error("Error loading playground:", err);
      const message =
        err instanceof Error ? err.message : "Failed to load playground data";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const saveTemplateData = useCallback(
    async (data: TemplateFolder) => {
      if (id === "demo") {
        const result = saveGuestWorkspace(data);
        if (!result.saved) {
          toast.error(result.error || "Demo workspace limit reached");
          throw new Error(result.error || "Demo workspace limit reached");
        }
        setTemplateData(data);
        return;
      }

      try {
        await SaveUpdatedCode(id, data);
        setTemplateData(data);
      } catch (err) {
        console.error("Error saving template data:", err);
        toast.error("Failed to save changes");
        throw err;
      }
    },
    [id]
  );

  const resetDemoWorkspace = useCallback(async () => {
    if (id !== "demo") return null;
    const fresh = resetGuestWorkspace();
    setTemplateData(fresh);
    toast.success("Demo workspace reset to default starter");
    return fresh;
  }, [id]);

  useEffect(() => {
    loadPlayground();
  }, [loadPlayground]);

  return {
    playgroundData,
    templateData,
    isLoading,
    error,
    isDemoMode,
    loadPlayground,
    saveTemplateData,
    resetDemoWorkspace,
  };
};
