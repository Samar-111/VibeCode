import { useState, useEffect, useCallback, useRef } from "react";
import { WebContainer } from "@webcontainer/api";
import { TemplateFolder } from "@/modules/playground/lib/path-to-json";

let sharedWebContainer: WebContainer | null = null;
let sharedBootPromise: Promise<WebContainer> | null = null;

interface UseWebContainerProps {
  templateData: TemplateFolder | null;
}

interface UseWebContainerReturn {
  serverUrl: string | null;
  isLoading: boolean;
  error: string | null;
  instance: WebContainer | null;
  writeFileSync: (path: string, content: string) => Promise<void>;
  destroy: () => void;
}

export const useWebContainer = ({
  templateData,
}: UseWebContainerProps): UseWebContainerReturn => {
  void templateData;
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [instance, setInstance] = useState<WebContainer | null>(null);
  const instanceRef = useRef<WebContainer | null>(null);

  useEffect(() => {
    let mounted = true;

    async function initializeWebContainer() {
      try {
        if (sharedWebContainer) {
          sharedWebContainer.teardown();
          sharedWebContainer = null;
        }

        if (!sharedBootPromise) {
          sharedBootPromise = WebContainer.boot();
        }

        const webcontainerInstance = await sharedBootPromise;
        sharedBootPromise = null;

        if (!mounted) {
          webcontainerInstance.teardown();
          sharedWebContainer = null;
          return;
        }

        sharedWebContainer = webcontainerInstance;
        instanceRef.current = webcontainerInstance;
        setInstance(webcontainerInstance);
        setIsLoading(false);
      } catch (err) {
        sharedBootPromise = null;
        console.error("Failed to initialize WebContainer:", err);
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to initialize WebContainer"
          );
          setIsLoading(false);
        }
      }
    }

    initializeWebContainer();

    return () => {
      mounted = false;
      if (instanceRef.current) {
        instanceRef.current.teardown();
        if (sharedWebContainer === instanceRef.current) {
          sharedWebContainer = null;
        }
        instanceRef.current = null;
      }
    };
  }, []);

  const writeFileSync = useCallback(
    async (path: string, content: string): Promise<void> => {
      const targetInstance = instanceRef.current || instance;
      if (!targetInstance) {
        throw new Error("WebContainer instance is not available");
      }

      try {
        const pathParts = path.split("/");
        const folderPath = pathParts.slice(0, -1).join("/");

        if (folderPath) {
          await targetInstance.fs.mkdir(folderPath, { recursive: true });
        }

        await targetInstance.fs.writeFile(path, content);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to write file";
        console.error(`Failed to write file at ${path}:`, err);
        throw new Error(`Failed to write file at ${path}: ${errorMessage}`);
      }
    },
    [instance]
  );

  const destroy = useCallback(() => {
    const targetInstance = instanceRef.current || instance;
    if (targetInstance) {
      targetInstance.teardown();
      if (sharedWebContainer === targetInstance) {
        sharedWebContainer = null;
      }
      instanceRef.current = null;
      setInstance(null);
      setServerUrl(null);
    }
  }, [instance]);

  return { serverUrl, isLoading, error, instance, writeFileSync, destroy };
};
