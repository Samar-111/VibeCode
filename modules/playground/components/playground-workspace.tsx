"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertCircle,
  FileText,
  FolderOpen,
  Home,
  KeyRound,
  LayoutDashboard,
  RotateCcw,
  Save,
  Settings,
  Sliders,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import LoadingStep from "@/modules/playground/components/loader";
import { PlaygroundEditor } from "@/modules/playground/components/playground-editor";
import { TemplateFileTree } from "@/modules/playground/components/playground-explorer";
import ToggleAI from "@/modules/playground/components/toggle-ai";
import { useAISuggestions } from "@/modules/playground/hooks/useAISuggestion";
import { useFileExplorer } from "@/modules/playground/hooks/useFileExplorer";
import { usePlayground } from "@/modules/playground/hooks/usePlayground";
import {
  findFilePath,
  updateFileContentAtPath,
} from "@/modules/playground/lib";
import { DEMO_WORKSPACE_LIMITS } from "@/modules/playground/lib/demo-template";
import {
  countWorkspaceStats,
  DEFAULT_EDITOR_PREFERENCES,
  type EditorPreferences,
  findDefaultEntryFile,
  loadEditorPreferences,
} from "@/modules/playground/lib/guest-storage";
import {
  TemplateFile,
  TemplateFolder,
} from "@/modules/playground/lib/path-to-json";
import WebContainerPreview from "@/modules/webcontainers/components/webcontainer-preview";
import { useWebContainer } from "@/modules/webcontainers/hooks/useWebContainer";
import { AuthPromptDialog } from "@/modules/auth/components/auth-prompt-dialog";
import { SettingsModal } from "@/modules/settings/components/settings-modal";
import type { SettingsTab } from "@/modules/settings/components/settings-panel";

interface PlaygroundWorkspaceProps {
  playgroundId: string;
  isDemo?: boolean;
}

export function PlaygroundWorkspace({
  playgroundId,
  isDemo = false,
}: PlaygroundWorkspaceProps) {
  const effectiveIsDemo = isDemo || playgroundId === "demo";
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [authPromptCopy, setAuthPromptCopy] = useState({
    title: "Sign up to save your work",
    description:
      "Your demo changes are saved locally in this browser. Sign up or log in to create permanent cloud workspaces saved to your account.",
  });
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsModalTab, setSettingsModalTab] =
    useState<SettingsTab>("editor");
  const [editorPrefs, setEditorPrefs] = useState<EditorPreferences>(
    DEFAULT_EDITOR_PREFERENCES
  );
  const [forceResetup, setForceResetup] = useState(false);

  const {
    playgroundData,
    templateData,
    isLoading,
    error,
    saveTemplateData,
    resetDemoWorkspace,
  } = usePlayground(playgroundId);

  const aiSuggestions = useAISuggestions();
  const setAiEnabled = aiSuggestions.setEnabled;

  const {
    setTemplateData,
    setActiveFileId,
    setPlaygroundId,
    setOpenFiles,
    resetExplorer,
    activeFileId,
    closeAllFiles,
    closeFile,
    openFile,
    openFiles,
    handleAddFile,
    handleAddFolder,
    handleDeleteFile,
    handleDeleteFolder,
    handleRenameFile,
    handleRenameFolder,
    updateFileContent,
  } = useFileExplorer();

  const {
    serverUrl,
    isLoading: containerLoading,
    error: containerError,
    instance,
    writeFileSync,
  } = useWebContainer({ templateData });

  const demoAutosaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const initializedForIdRef = useRef<string | null>(null);

  useEffect(() => {
    const syncPrefs = () => {
      const prefs = loadEditorPreferences();
      setEditorPrefs(prefs);
      setAiEnabled(prefs.inlineSuggestions);
    };

    syncPrefs();
    window.addEventListener("vibecode-editor-prefs-updated", syncPrefs);
    return () => {
      window.removeEventListener("vibecode-editor-prefs-updated", syncPrefs);
    };
  }, [setAiEnabled]);

  useEffect(() => {
    initializedForIdRef.current = null;
    resetExplorer();
    setPlaygroundId(playgroundId);
  }, [playgroundId, resetExplorer, setPlaygroundId]);

  useEffect(() => {
    if (templateData && initializedForIdRef.current !== playgroundId) {
      initializedForIdRef.current = playgroundId;
      setTemplateData(templateData);
      const entryFile = findDefaultEntryFile(templateData);
      if (entryFile) {
        openFile(entryFile);
      }
    }
  }, [templateData, playgroundId, setTemplateData, openFile]);

  const openAuthPrompt = useCallback((title?: string, description?: string) => {
    setAuthPromptCopy({
      title: title || "Sign up to save your work",
      description:
        description ||
        "Your demo changes are saved locally in this browser. Sign up or log in to create permanent cloud workspaces saved to your account.",
    });
    setAuthPromptOpen(true);
  }, []);

  const openSettings = useCallback((tab: SettingsTab) => {
    setSettingsModalTab(tab);
    setSettingsModalOpen(true);
  }, []);

  const wrappedHandleAddFile = useCallback(
    (newFile: TemplateFile, parentPath: string) => {
      return handleAddFile(
        newFile,
        parentPath,
        writeFileSync,
        instance,
        saveTemplateData
      );
    },
    [handleAddFile, writeFileSync, instance, saveTemplateData]
  );

  const wrappedHandleAddFolder = useCallback(
    (newFolder: TemplateFolder, parentPath: string) => {
      return handleAddFolder(newFolder, parentPath, instance, saveTemplateData);
    },
    [handleAddFolder, instance, saveTemplateData]
  );

  const wrappedHandleDeleteFile = useCallback(
    (file: TemplateFile, parentPath: string) => {
      return handleDeleteFile(file, parentPath, saveTemplateData, instance);
    },
    [handleDeleteFile, saveTemplateData, instance]
  );

  const wrappedHandleDeleteFolder = useCallback(
    (folder: TemplateFolder, parentPath: string) => {
      return handleDeleteFolder(folder, parentPath, saveTemplateData, instance);
    },
    [handleDeleteFolder, saveTemplateData, instance]
  );

  const wrappedHandleRenameFile = useCallback(
    (
      file: TemplateFile,
      newFilename: string,
      newExtension: string,
      parentPath: string
    ) => {
      return handleRenameFile(
        file,
        newFilename,
        newExtension,
        parentPath,
        saveTemplateData,
        instance
      );
    },
    [handleRenameFile, saveTemplateData, instance]
  );

  const wrappedHandleRenameFolder = useCallback(
    (folder: TemplateFolder, newFolderName: string, parentPath: string) => {
      return handleRenameFolder(
        folder,
        newFolderName,
        parentPath,
        saveTemplateData,
        instance
      );
    },
    [handleRenameFolder, saveTemplateData, instance]
  );

  const activeFile = openFiles.find((file) => file.id === activeFileId);
  const hasUnsavedChanges = openFiles.some((file) => file.hasUnsavedChanges);

  const handleFileSelect = (file: TemplateFile) => {
    openFile(file);
  };

  const handleEditorContentChange = useCallback(
    (value: string) => {
      if (!activeFileId) return;
      updateFileContent(activeFileId, value);

      if (effectiveIsDemo) {
        if (demoAutosaveTimerRef.current) {
          clearTimeout(demoAutosaveTimerRef.current);
        }
        const targetId = activeFileId;
        demoAutosaveTimerRef.current = setTimeout(async () => {
          const currentState = useFileExplorer.getState();
          const currentTemplate = currentState.templateData;
          const fileEntry = currentState.openFiles.find((f) => f.id === targetId);
          if (!currentTemplate || !fileEntry) return;
          const filePath = findFilePath(fileEntry, currentTemplate);
          if (!filePath) return;

          const updated = updateFileContentAtPath(
            currentTemplate,
            filePath,
            value
          );
          try {
            await saveTemplateData(updated);
            setTemplateData(updated);
          } catch {
          }
        }, 400);
      }
    },
    [
      activeFileId,
      updateFileContent,
      effectiveIsDemo,
      saveTemplateData,
      setTemplateData,
    ]
  );

  useEffect(() => {
    return () => {
      if (demoAutosaveTimerRef.current) {
        clearTimeout(demoAutosaveTimerRef.current);
      }
    };
  }, []);

  const handleSave = useCallback(
    async (fileId?: string, fromButton = false) => {
      const targetFileId = fileId || activeFileId;
      if (!targetFileId) {
        if (effectiveIsDemo && fromButton) {
          openAuthPrompt();
        }
        return;
      }

      const currentExplorer = useFileExplorer.getState();
      const fileToSave = currentExplorer.openFiles.find(
        (f) => f.id === targetFileId
      );
      if (!fileToSave) return;

      const latestTemplateData = currentExplorer.templateData;
      if (!latestTemplateData) return;

      try {
        const filePath = findFilePath(fileToSave, latestTemplateData);
        if (!filePath) {
          toast.error(
            `Could not find path for file: ${fileToSave.filename}.${fileToSave.fileExtension}`
          );
          return;
        }

        const updatedTemplateData = updateFileContentAtPath(
          JSON.parse(JSON.stringify(latestTemplateData)) as TemplateFolder,
          filePath,
          fileToSave.content
        );

        if (writeFileSync && instance) {
          await writeFileSync(filePath, fileToSave.content);
        }

        await saveTemplateData(updatedTemplateData);
        setTemplateData(updatedTemplateData);

        const updatedOpenFiles = currentExplorer.openFiles.map((f) =>
          f.id === targetFileId
            ? {
                ...f,
                content: fileToSave.content,
                originalContent: fileToSave.content,
                hasUnsavedChanges: false,
              }
            : f
        );
        setOpenFiles(updatedOpenFiles);

        if (effectiveIsDemo) {
          toast.success(
            `Synced ${fileToSave.filename}.${fileToSave.fileExtension} locally`
          );
          if (fromButton) {
            openAuthPrompt();
          }
        } else {
          toast.success(
            `Saved ${fileToSave.filename}.${fileToSave.fileExtension}`
          );
        }
      } catch (err) {
        console.error("Error saving file:", err);
        toast.error(
          `Failed to save ${fileToSave.filename}.${fileToSave.fileExtension}`
        );
      }
    },
    [
      activeFileId,
      effectiveIsDemo,
      writeFileSync,
      instance,
      saveTemplateData,
      setTemplateData,
      setOpenFiles,
      openAuthPrompt,
    ]
  );

  const handleSaveAll = async () => {
    const unsavedFiles = openFiles.filter((f) => f.hasUnsavedChanges);

    if (unsavedFiles.length === 0) {
      if (effectiveIsDemo) {
        openAuthPrompt();
      } else {
        toast.info("No unsaved changes");
      }
      return;
    }

    try {
      await Promise.all(unsavedFiles.map((f) => handleSave(f.id, false)));
      if (effectiveIsDemo) {
        toast.success(`Synced ${unsavedFiles.length} file(s) locally`);
        openAuthPrompt();
      } else {
        toast.success(`Saved ${unsavedFiles.length} file(s)`);
      }
    } catch {
      toast.error("Failed to save some files");
    }
  };

  const handleResetDemo = async () => {
    const fresh = await resetDemoWorkspace();
    if (fresh) {
      resetExplorer();
      setTemplateData(fresh);
      const entry = findDefaultEntryFile(fresh);
      if (entry) {
        openFile(entry);
      }
      setForceResetup(true);
      setTimeout(() => setForceResetup(false), 100);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave(undefined, false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4 w-full">
        <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold text-red-600 mb-2">
          Unable to open playground
        </h2>
        <p className="text-sm text-muted-foreground mb-4 text-center max-w-md">
          {error}
        </p>
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button variant="outline" className="cursor-pointer">
              Back to Home
            </Button>
          </Link>
          <Button
            onClick={() => window.location.reload()}
            variant="destructive"
            className="cursor-pointer"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4 w-full">
        <div className="w-full max-w-md p-6 rounded-lg shadow-sm border bg-card">
          <h2 className="text-xl font-semibold mb-4 text-center">
            {effectiveIsDemo ? "Launching Demo IDE" : "Loading Playground"}
          </h2>
          <div className="space-y-1">
            <LoadingStep
              currentStep={1}
              step={1}
              label="Loading workspace files"
            />
            <LoadingStep
              currentStep={2}
              step={2}
              label="Preparing browser runtime"
            />
            <LoadingStep currentStep={3} step={3} label="Ready to code" />
          </div>
        </div>
      </div>
    );
  }

  if (!templateData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4 w-full">
        <FolderOpen className="h-12 w-12 text-amber-500 mb-4" />
        <h2 className="text-xl font-semibold text-amber-600 mb-2">
          No template data available
        </h2>
        <Button
          onClick={() => window.location.reload()}
          variant="outline"
          className="cursor-pointer"
        >
          Reload Template
        </Button>
      </div>
    );
  }

  const demoStats = effectiveIsDemo ? countWorkspaceStats(templateData) : null;

  return (
    <TooltipProvider>
      <>
        <TemplateFileTree
          data={templateData}
          onFileSelect={handleFileSelect}
          selectedFile={activeFile}
          title={effectiveIsDemo ? "Demo Explorer" : "File Explorer"}
          onAddFile={wrappedHandleAddFile}
          onAddFolder={wrappedHandleAddFolder}
          onDeleteFile={wrappedHandleDeleteFile}
          onDeleteFolder={wrappedHandleDeleteFolder}
          onRenameFile={wrappedHandleRenameFile}
          onRenameFolder={wrappedHandleRenameFolder}
        />
        <SidebarInset>
          {effectiveIsDemo && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className="bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/40 font-semibold"
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  Demo Mode
                </Badge>
                <span className="text-muted-foreground">
                  Temporary browser workspace ({demoStats?.fileCount ?? 0}/
                  {DEMO_WORKSPACE_LIMITS.MAX_FILES} files)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleResetDemo}
                  className="h-7 px-2 text-xs cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Reset Demo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="brand"
                  onClick={() => openAuthPrompt()}
                  className="h-7 px-3 text-xs cursor-pointer"
                >
                  <UserPlus className="h-3 w-3 mr-1" />
                  Sign Up to Save Your Work
                </Button>
              </div>
            </div>
          )}

          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-1 h-4" />

            <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <Link
                  href="/"
                  className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  title="Back to Home"
                >
                  <Home className="h-4 w-4" />
                </Link>
                {!effectiveIsDemo && (
                  <Link
                    href="/dashboard"
                    className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                    title="Dashboard"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                  </Link>
                )}
                <div className="flex flex-col min-w-0">
                  <h1 className="text-sm font-medium truncate">
                    {playgroundData?.title || "Code Playground"}
                  </h1>
                  <p className="text-xs text-muted-foreground truncate">
                    {openFiles.length} File(s) Open
                    {hasUnsavedChanges && " • Unsaved changes"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSave(undefined, true)}
                      disabled={
                        !effectiveIsDemo &&
                        (!activeFile || !activeFile.hasUnsavedChanges)
                      }
                      className="cursor-pointer"
                    >
                      <Save className="h-4 w-4" />
                      {effectiveIsDemo && (
                        <span className="hidden md:inline ml-1 text-xs">
                          Save
                        </span>
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {effectiveIsDemo
                      ? "Sync locally & save to account"
                      : "Save (Ctrl+S)"}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleSaveAll}
                      disabled={!effectiveIsDemo && !hasUnsavedChanges}
                      className="cursor-pointer hidden sm:inline-flex"
                    >
                      <Save className="h-4 w-4 mr-1" />
                      All
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Save All</TooltipContent>
                </Tooltip>

                <ToggleAI
                  isEnabled={aiSuggestions.isEnabled}
                  onToggle={aiSuggestions.toggleEnabled}
                  suggestionLoading={aiSuggestions.isLoading}
                  isDemoMode={effectiveIsDemo}
                  onOpenApiSettings={() => openSettings("api")}
                  onPromptAuth={() =>
                    openAuthPrompt(
                      "Sign up to configure AI API keys",
                      "Personal AI API keys for Gemini, OpenAI, and Anthropic are securely stored per account. Sign up or log in to manage your own API credentials."
                    )
                  }
                />

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label="Workspace settings"
                      className="cursor-pointer"
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem
                      onClick={() => setIsPreviewVisible(!isPreviewVisible)}
                      className="cursor-pointer"
                    >
                      {isPreviewVisible ? "Hide" : "Show"} Preview
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => openSettings("editor")}
                      className="cursor-pointer"
                    >
                      <Sliders className="h-4 w-4 mr-2" />
                      Editor Settings
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => openSettings("api")}
                      className="cursor-pointer"
                    >
                      <KeyRound className="h-4 w-4 mr-2" />
                      API Configuration
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => openSettings("general")}
                      className="cursor-pointer"
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Account Settings
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={closeAllFiles}
                      className="cursor-pointer"
                    >
                      Close All Files
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          <div
            className={
              effectiveIsDemo
                ? "h-[calc(100vh-6.25rem)]"
                : "h-[calc(100vh-3.5rem)]"
            }
          >
            {openFiles.length > 0 ? (
              <div className="h-full flex flex-col">
                <div className="border-b bg-muted/30 overflow-x-auto">
                  <Tabs
                    value={activeFileId || ""}
                    onValueChange={setActiveFileId}
                  >
                    <div className="flex items-center justify-between px-4 py-1.5">
                      <TabsList className="h-8 bg-transparent p-0">
                        {openFiles.map((file) => (
                          <TabsTrigger
                            key={file.id}
                            value={file.id}
                            className="relative h-8 px-3 data-[state=active]:bg-background data-[state=active]:shadow-sm group"
                          >
                            <div className="flex items-center gap-2">
                              <FileText className="h-3 w-3" />
                              <span>
                                {file.fileExtension
                                  ? `${file.filename}.${file.fileExtension}`
                                  : file.filename}
                              </span>
                              {file.hasUnsavedChanges && (
                                <span className="h-2 w-2 rounded-full bg-orange-500" />
                              )}
                              <span
                                className="ml-2 h-4 w-4 hover:bg-destructive hover:text-destructive-foreground rounded-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  closeFile(file.id);
                                }}
                              >
                                <X className="h-3 w-3" />
                              </span>
                            </div>
                          </TabsTrigger>
                        ))}
                      </TabsList>

                      {openFiles.length > 1 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={closeAllFiles}
                          className="h-6 px-2 text-xs cursor-pointer"
                        >
                          Close All
                        </Button>
                      )}
                    </div>
                  </Tabs>
                </div>
                <div className="flex-1 min-h-0">
                  <ResizablePanelGroup direction="horizontal" className="h-full">
                    <ResizablePanel defaultSize={isPreviewVisible ? 50 : 100}>
                      <PlaygroundEditor
                        activeFile={activeFile}
                        content={activeFile?.content || ""}
                        onContentChange={handleEditorContentChange}
                        suggestion={aiSuggestions.suggestion}
                        suggestionLoading={aiSuggestions.isLoading}
                        suggestionPosition={aiSuggestions.position}
                        onAcceptSuggestion={(editor, monaco) =>
                          aiSuggestions.acceptSuggestion(
                            editor as never,
                            monaco
                          )
                        }
                        onRejectSuggestion={(editor) =>
                          aiSuggestions.rejectSuggestion(editor as never)
                        }
                        onTriggerSuggestion={(type, editor, fileName) =>
                          aiSuggestions.fetchSuggestion(
                            type,
                            editor as never,
                            fileName
                          )
                        }
                        editorPrefs={editorPrefs}
                      />
                    </ResizablePanel>

                    {isPreviewVisible && (
                      <>
                        <ResizableHandle />
                        <ResizablePanel defaultSize={50}>
                          <WebContainerPreview
                            templateData={templateData}
                            instance={instance}
                            writeFileSync={writeFileSync}
                            isLoading={containerLoading}
                            error={containerError}
                            serverUrl={serverUrl}
                            forceResetup={forceResetup}
                          />
                        </ResizablePanel>
                      </>
                    )}
                  </ResizablePanelGroup>
                </div>
              </div>
            ) : (
              <div className="flex flex-col h-full items-center justify-center text-muted-foreground gap-4">
                <FileText className="h-16 w-16 text-gray-300" />
                <div className="text-center">
                  <p className="text-lg font-medium">No files open</p>
                  <p className="text-sm text-gray-500">
                    Select a file from the sidebar to start editing
                  </p>
                </div>
              </div>
            )}
          </div>
        </SidebarInset>

        <AuthPromptDialog
          isOpen={authPromptOpen}
          onClose={() => setAuthPromptOpen(false)}
          title={authPromptCopy.title}
          description={authPromptCopy.description}
          callbackUrl="/dashboard"
        />

        <SettingsModal
          isOpen={settingsModalOpen}
          onClose={() => setSettingsModalOpen(false)}
          initialTab={settingsModalTab}
        />
      </>
    </TooltipProvider>
  );
}
