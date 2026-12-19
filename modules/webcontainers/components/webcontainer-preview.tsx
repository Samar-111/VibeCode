"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { transformToWebContainerFormat } from "../hooks/transformer";
import { CheckCircle, Globe, Loader2, RefreshCw, RotateCw, XCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { WebContainer } from "@webcontainer/api";
import { TemplateFile, TemplateFolder } from "@/modules/playground/lib/path-to-json";
import TerminalComponent, { TerminalRef } from "./terminal";

interface WebContainerPreviewProps {
  templateData: TemplateFolder;
  serverUrl: string | null;
  isLoading: boolean;
  error: string | null;
  instance: WebContainer | null;
  writeFileSync: (path: string, content: string) => Promise<void>;
  forceResetup?: boolean;
}

function getPackageJsonMetadata(templateData: TemplateFolder): {
  hasPackageJson: boolean;
  hasDependencies: boolean;
  startScript: string;
} {
  const pkgItem = templateData.items.find(
    (item): item is TemplateFile =>
      !("folderName" in item) &&
      item.filename === "package" &&
      item.fileExtension === "json"
  );

  if (!pkgItem) {
    return { hasPackageJson: false, hasDependencies: false, startScript: "start" };
  }

  try {
    const parsed = JSON.parse(pkgItem.content) as {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const depsCount = Object.keys(parsed.dependencies || {}).length;
    const devDepsCount = Object.keys(parsed.devDependencies || {}).length;
    const scripts = parsed.scripts || {};
    const startScript = scripts.start
      ? "start"
      : scripts.dev
      ? "dev"
      : scripts.serve
      ? "serve"
      : "start";

    return {
      hasPackageJson: true,
      hasDependencies: depsCount > 0 || devDepsCount > 0,
      startScript,
    };
  } catch {
    return { hasPackageJson: true, hasDependencies: true, startScript: "start" };
  }
}

const WebContainerPreview = ({
  templateData,
  error,
  instance,
  isLoading,
  forceResetup = false,
}: WebContainerPreviewProps) => {
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [iframeKey, setIframeKey] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = 4;
  const [setupError, setSetupError] = useState<string | null>(null);
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [isSetupInProgress, setIsSetupInProgress] = useState(false);
  const [setupTrigger, setSetupTrigger] = useState(0);

  const terminalRef = useRef<TerminalRef | null>(null);

  const handleRestartPreview = useCallback(() => {
    setIsSetupComplete(false);
    setIsSetupInProgress(false);
    setPreviewUrl("");
    setCurrentStep(0);
    setSetupError(null);
    setSetupTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (forceResetup) {
      handleRestartPreview();
    }
  }, [forceResetup, handleRestartPreview]);

  useEffect(() => {
    let cancelled = false;

    async function setupContainer() {
      if (!instance || isSetupComplete || isSetupInProgress) return;

      try {
        setIsSetupInProgress(true);
        setSetupError(null);

        setCurrentStep(1);
        terminalRef.current?.writeToTerminal("Transforming template data...\r\n");

        const files = transformToWebContainerFormat(
          templateData as unknown as {
            folderName: string;
            items: Array<{
              filename: string;
              fileExtension: string;
              content: string;
              folderName?: string;
              items?: never[];
            }>;
          }
        );

        if (cancelled) return;
        setCurrentStep(2);
        terminalRef.current?.writeToTerminal("Mounting files to WebContainer...\r\n");
        await instance.mount(files);

        if (cancelled) return;
        terminalRef.current?.writeToTerminal("Files mounted successfully\r\n");
        setCurrentStep(3);

        const pkgMeta = getPackageJsonMetadata(templateData);

        if (pkgMeta.hasPackageJson && pkgMeta.hasDependencies) {
          terminalRef.current?.writeToTerminal("Installing dependencies...\r\n");
          const installProcess = await instance.spawn("npm", ["install"]);

          installProcess.output.pipeTo(
            new WritableStream({
              write(data) {
                terminalRef.current?.writeToTerminal(data);
              },
            })
          );

          const installExitCode = await installProcess.exit;

          if (installExitCode !== 0) {
            throw new Error(
              `Failed to install dependencies. Exit code: ${installExitCode}`
            );
          }

          terminalRef.current?.writeToTerminal(
            "Dependencies installed successfully\r\n"
          );
        } else {
          terminalRef.current?.writeToTerminal(
            "No external dependencies required — ready to start\r\n"
          );
        }

        if (cancelled) return;
        setCurrentStep(4);
        terminalRef.current?.writeToTerminal(
          `Starting server (npm run ${pkgMeta.startScript})...\r\n`
        );

        instance.on("server-ready", (_port: number, url: string) => {
          if (cancelled) return;
          terminalRef.current?.writeToTerminal(`Server ready at ${url}\r\n`);
          setPreviewUrl(url);
          setIsSetupComplete(true);
          setIsSetupInProgress(false);
        });

        const startProcess = await instance.spawn("npm", [
          "run",
          pkgMeta.startScript,
        ]);

        startProcess.output.pipeTo(
          new WritableStream({
            write(data) {
              terminalRef.current?.writeToTerminal(data);
            },
          })
        );
      } catch (err) {
        if (cancelled) return;
        console.error("Error setting up container:", err);
        const errorMessage = err instanceof Error ? err.message : String(err);
        terminalRef.current?.writeToTerminal(`Error: ${errorMessage}\r\n`);
        setSetupError(errorMessage);
        setIsSetupInProgress(false);
      }
    }

    setupContainer();

    return () => {
      cancelled = true;
    };
  }, [instance, templateData, isSetupComplete, isSetupInProgress, setupTrigger]);

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md p-6 rounded-lg bg-gray-50 dark:bg-gray-900">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
          <h3 className="text-lg font-medium">Initializing WebContainer</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Setting up the browser Node.js environment for your project...
          </p>
        </div>
      </div>
    );
  }

  if (error || setupError) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-6 rounded-lg max-w-md space-y-3">
          <div className="flex items-center gap-2">
            <XCircle className="h-5 w-5" />
            <h3 className="font-semibold">WebContainer Error</h3>
          </div>
          <p className="text-sm">{error || setupError}</p>
          <Button variant="outline" size="sm" onClick={handleRestartPreview}>
            Retry Setup
          </Button>
        </div>
      </div>
    );
  }

  const getStepIcon = (stepIndex: number) => {
    if (stepIndex < currentStep) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    } else if (stepIndex === currentStep) {
      return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />;
    }
    return <div className="h-5 w-5 rounded-full border-2 border-gray-300" />;
  };

  const getStepText = (stepIndex: number, label: string) => {
    const isActive = stepIndex === currentStep;
    const isComplete = stepIndex < currentStep;

    return (
      <span
        className={`text-sm font-medium ${
          isComplete
            ? "text-green-600"
            : isActive
            ? "text-blue-600"
            : "text-gray-500"
        }`}
      >
        {label}
      </span>
    );
  };

  return (
    <div className="h-full w-full flex flex-col">
      {!previewUrl ? (
        <div className="h-full flex flex-col">
          <div className="w-full max-w-md p-6 m-5 rounded-lg bg-white dark:bg-zinc-800 shadow-sm mx-auto">
            <Progress
              value={(currentStep / totalSteps) * 100}
              className="h-2 mb-6"
            />

            <div className="space-y-4 mb-6">
              <div className="flex items-center gap-3">
                {getStepIcon(1)}
                {getStepText(1, "Transforming template data")}
              </div>
              <div className="flex items-center gap-3">
                {getStepIcon(2)}
                {getStepText(2, "Mounting files")}
              </div>
              <div className="flex items-center gap-3">
                {getStepIcon(3)}
                {getStepText(3, "Preparing dependencies")}
              </div>
              <div className="flex items-center gap-3">
                {getStepIcon(4)}
                {getStepText(4, "Starting development server")}
              </div>
            </div>
          </div>

          <div className="flex-1 p-4 min-h-[200px]">
            <TerminalComponent
              ref={terminalRef}
              webContainerInstance={instance}
              theme="dark"
              className="h-full"
            />
          </div>
        </div>
      ) : (
        <div className="h-full flex flex-col">
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b bg-muted/40">
            <div className="flex items-center gap-2 min-w-0">
              <Globe className="h-3.5 w-3.5 text-green-500 shrink-0" />
              <span className="text-xs text-muted-foreground truncate">
                {previewUrl}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIframeKey((k) => k + 1)}
                className="h-7 px-2 text-xs cursor-pointer"
                title="Refresh preview"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Refresh
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRestartPreview}
                className="h-7 px-2 text-xs cursor-pointer"
                title="Re-mount and restart server"
              >
                <RotateCw className="h-3.5 w-3.5 mr-1" />
                Restart
              </Button>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <iframe
              key={iframeKey}
              src={previewUrl}
              className="w-full h-full border-none bg-white"
              title="WebContainer Preview"
            />
          </div>

          <div className="h-64 border-t">
            <TerminalComponent
              ref={terminalRef}
              webContainerInstance={instance}
              theme="dark"
              className="h-full"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default WebContainerPreview;
