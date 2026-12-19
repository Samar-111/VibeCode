"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogIn,
  Play,
  Sliders,
  Sparkles,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useCurrentUser } from "@/modules/auth/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  AI_PROVIDERS,
  AI_PROVIDER_LIST,
  type AiProviderId,
} from "@/lib/ai-providers";
import {
  DEFAULT_EDITOR_PREFERENCES,
  type EditorPreferences,
  loadEditorPreferences,
  saveEditorPreferences,
} from "@/modules/playground/lib/guest-storage";

export type SettingsTab = "general" | "editor" | "api";

interface ProviderStatusInfo {
  configured: boolean;
  source: "user" | "server" | "local" | "none";
  maskedKey: string | null;
}

interface AiSettingsResponse {
  authenticated: boolean;
  guestDemoAiAvailable?: boolean;
  preferredProvider: AiProviderId;
  preferredModel: string;
  ollamaEndpoint?: string;
  providers?: Record<AiProviderId, ProviderStatusInfo>;
}

interface AccountResponse {
  user: {
    id: string;
    name: string | null;
    email: string;
    role: string;
    editorPreferences?: Partial<EditorPreferences> | null;
    accounts?: { provider: string }[];
  };
}

interface SettingsPanelProps {
  initialTab?: SettingsTab;
  isModal?: boolean;
  onClose?: () => void;
}

export function SettingsPanel({
  initialTab = "general",
  isModal = false,
  onClose,
}: SettingsPanelProps) {
  const user = useCurrentUser();
  const isAuthenticated = Boolean(user?.id);

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [isLoading, setIsLoading] = useState(true);

  const [displayName, setDisplayName] = useState(user?.name || "");
  const [userRole, setUserRole] = useState("USER");
  const [linkedProviders, setLinkedProviders] = useState<string[]>([]);
  const [isSavingAccount, setIsSavingAccount] = useState(false);

  const [editorPrefs, setEditorPrefs] = useState<EditorPreferences>(
    DEFAULT_EDITOR_PREFERENCES
  );
  const [isSavingEditor, setIsSavingEditor] = useState(false);

  const [aiStatus, setAiStatus] = useState<AiSettingsResponse | null>(null);
  const [preferredProvider, setPreferredProvider] =
    useState<AiProviderId>("gemini");
  const [preferredModel, setPreferredModel] = useState<string>(
    AI_PROVIDERS.gemini.defaultModel
  );
  const [ollamaEndpoint, setOllamaEndpoint] = useState("http://localhost:11434");
  const [apiKeyInputs, setApiKeyInputs] = useState<Record<string, string>>({
    gemini: "",
    openai: "",
    anthropic: "",
  });
  const [showKeyInput, setShowKeyInput] = useState<Record<string, boolean>>({});
  const [isSavingAi, setIsSavingAi] = useState(false);
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiTestResult, setAiTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;

    async function loadAllSettings() {
      setIsLoading(true);
      const localPrefs = loadEditorPreferences();
      if (active) {
        setEditorPrefs(localPrefs);
      }

      try {
        const aiRes = await fetch("/api/settings/ai");
        if (aiRes.ok) {
          const aiData = (await aiRes.json()) as AiSettingsResponse;
          if (active) {
            setAiStatus(aiData);
            setPreferredProvider(aiData.preferredProvider || "gemini");
            setPreferredModel(
              aiData.preferredModel ||
                AI_PROVIDERS[aiData.preferredProvider || "gemini"].defaultModel
            );
            if (aiData.ollamaEndpoint) {
              setOllamaEndpoint(aiData.ollamaEndpoint);
            }
          }
        }

        if (isAuthenticated) {
          const accountRes = await fetch("/api/settings/account");
          if (accountRes.ok) {
            const accountData = (await accountRes.json()) as AccountResponse;
            if (active && accountData.user) {
              setDisplayName(accountData.user.name || "");
              setUserRole(accountData.user.role || "USER");
              setLinkedProviders(
                accountData.user.accounts?.map((a) => a.provider) || []
              );
              if (accountData.user.editorPreferences) {
                const merged: EditorPreferences = {
                  ...localPrefs,
                  ...accountData.user.editorPreferences,
                };
                setEditorPrefs(merged);
                saveEditorPreferences(merged);
              }
            }
          }
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadAllSettings();

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleProviderSelect = (providerId: AiProviderId) => {
    setPreferredProvider(providerId);
    setPreferredModel(AI_PROVIDERS[providerId].defaultModel);
    setAiError(null);
    setAiTestResult(null);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    if (displayName.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }

    setIsSavingAccount(true);
    try {
      const res = await fetch("/api/settings/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: displayName.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update account profile");
        return;
      }

      toast.success("Account settings saved.");
    } catch {
      toast.error("Unable to save account settings right now.");
    } finally {
      setIsSavingAccount(false);
    }
  };

  const handleSaveEditorPrefs = async () => {
    setIsSavingEditor(true);
    saveEditorPreferences(editorPrefs);

    if (isAuthenticated) {
      try {
        const res = await fetch("/api/settings/account", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ editorPreferences: editorPrefs }),
        });
        if (!res.ok) {
          toast.error("Saved locally, but failed to sync to cloud account.");
          setIsSavingEditor(false);
          return;
        }
      } catch {
        toast.error("Saved locally, but cloud sync failed.");
        setIsSavingEditor(false);
        return;
      }
    }

    toast.success(
      isAuthenticated
        ? "Editor preferences saved to your account."
        : "Editor preferences saved locally for Demo Mode."
    );
    setIsSavingEditor(false);
  };

  const handleSaveAiSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) return;

    setAiError(null);
    setAiTestResult(null);
    setIsSavingAi(true);

    try {
      const payloadKeys: Record<string, string | undefined> = {};
      (["gemini", "openai", "anthropic"] as const).forEach((providerKey) => {
        const value = apiKeyInputs[providerKey]?.trim();
        if (value) {
          payloadKeys[providerKey] = value;
        }
      });

      const res = await fetch("/api/settings/ai", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredProvider,
          preferredModel,
          ollamaEndpoint,
          apiKeys: payloadKeys,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Unable to save AI configuration.");
        return;
      }

      setAiStatus({
        authenticated: true,
        preferredProvider: data.preferredProvider,
        preferredModel: data.preferredModel,
        ollamaEndpoint: data.ollamaEndpoint,
        providers: data.providers,
      });
      setApiKeyInputs({ gemini: "", openai: "", anthropic: "" });
      toast.success("AI provider settings saved securely.");
    } catch {
      setAiError("Network error while saving AI configuration.");
    } finally {
      setIsSavingAi(false);
    }
  };

  const handleRemoveKey = async (providerKey: "gemini" | "openai" | "anthropic") => {
    if (!isAuthenticated) return;
    setAiError(null);
    setAiTestResult(null);
    setIsSavingAi(true);

    try {
      const res = await fetch("/api/settings/ai", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredProvider,
          preferredModel,
          ollamaEndpoint,
          apiKeys: {
            [providerKey]: null,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to remove API key.");
        return;
      }

      setAiStatus({
        authenticated: true,
        preferredProvider: data.preferredProvider,
        preferredModel: data.preferredModel,
        ollamaEndpoint: data.ollamaEndpoint,
        providers: data.providers,
      });
      toast.success(`Removed stored ${AI_PROVIDERS[providerKey].name} key.`);
    } catch {
      toast.error("Failed to remove key.");
    } finally {
      setIsSavingAi(false);
    }
  };

  const handleTestConnection = async () => {
    if (!isAuthenticated) return;
    setAiError(null);
    setAiTestResult(null);
    setIsTestingAi(true);

    try {
      const res = await fetch("/api/settings/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: preferredProvider,
          model: preferredModel,
          apiKey:
            preferredProvider !== "ollama"
              ? apiKeyInputs[preferredProvider]?.trim() || undefined
              : undefined,
          ollamaEndpoint,
        }),
      });

      const data = await res.json();
      setAiTestResult({
        ok: Boolean(data.ok),
        message: data.message || data.error || "Connection check completed.",
      });
    } catch {
      setAiTestResult({
        ok: false,
        message: "Unable to reach verification endpoint.",
      });
    } finally {
      setIsTestingAi(false);
    }
  };

  const currentProviderDef = AI_PROVIDERS[preferredProvider];
  const currentProviderStatus = aiStatus?.providers?.[preferredProvider];

  return (
    <div className="space-y-6">
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as SettingsTab)}
        className="w-full"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="grid grid-cols-3 w-full sm:w-auto">
            <TabsTrigger value="general" className="gap-1.5 cursor-pointer">
              <User className="h-3.5 w-3.5" />
              <span>General</span>
            </TabsTrigger>
            <TabsTrigger value="editor" className="gap-1.5 cursor-pointer">
              <Sliders className="h-3.5 w-3.5" />
              <span>Editor</span>
            </TabsTrigger>
            <TabsTrigger value="api" className="gap-1.5 cursor-pointer">
              <KeyRound className="h-3.5 w-3.5" />
              <span>API &amp; AI</span>
            </TabsTrigger>
          </TabsList>

          {isModal && (
            <Link
              href={`/settings?tab=${activeTab}`}
              onClick={onClose}
              className="text-xs text-muted-foreground hover:text-foreground underline"
            >
              Open full settings page
            </Link>
          )}
        </div>

        <TabsContent value="general" className="mt-5 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Loading account settings...
            </div>
          ) : isAuthenticated ? (
            <form onSubmit={handleSaveAccount} className="space-y-4">
              <div className="rounded-lg border p-4 space-y-4 bg-card">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">Account Profile</h3>
                    <p className="text-xs text-muted-foreground">
                      Manage your VibeCode account details.
                    </p>
                  </div>
                  <Badge variant="outline">{userRole}</Badge>
                </div>

                <div className="grid gap-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="settings-name">Display Name</Label>
                    <Input
                      id="settings-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="settings-email">Email</Label>
                    <Input
                      id="settings-email"
                      value={user?.email || ""}
                      disabled
                      className="opacity-75"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                    <span>
                      Connected methods:{" "}
                      {linkedProviders.length > 0
                        ? linkedProviders.join(", ")
                        : "Email & Password"}
                    </span>
                    <Link
                      href="/dashboard"
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-[#E93F3F] hover:underline font-medium"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" />
                      Go to Dashboard
                    </Link>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                {onClose && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="cursor-pointer"
                  >
                    Close
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="brand"
                  disabled={isSavingAccount}
                  className="cursor-pointer"
                >
                  {isSavingAccount ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      Saving...
                    </>
                  ) : (
                    "Save Profile"
                  )}
                </Button>
              </div>
            </form>
          ) : (
            <div className="rounded-lg border p-5 space-y-4 bg-muted/30">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-[#E93F3F]/10 p-2 text-[#E93F3F] shrink-0">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">
                      Guest Demo Mode Active
                    </h3>
                    <Badge
                      variant="outline"
                      className="border-amber-500/40 text-amber-500 bg-amber-500/10"
                    >
                      Limited Settings
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    You are currently exploring VibeCode as a guest. Account
                    profile settings, cloud workspace persistence, and personal API
                    credentials require an authenticated account.
                  </p>
                </div>
              </div>

              <div className="rounded-md border bg-background/70 p-3 text-xs text-muted-foreground space-y-1">
                <p className="font-medium text-foreground">
                  Available in Demo Mode:
                </p>
                <p>
                  You can customize local Editor Preferences in the{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("editor")}
                    className="text-[#E93F3F] underline cursor-pointer"
                  >
                    Editor tab
                  </button>{" "}
                  and launch the interactive sandbox IDE immediately.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link href="/playground/demo" onClick={onClose}>
                  <Button variant="outline" size="sm" className="cursor-pointer">
                    <Play className="h-3.5 w-3.5 mr-1.5" />
                    Open Demo IDE
                  </Button>
                </Link>

                <div className="flex items-center gap-2">
                  <Link href="/auth/sign-in?callbackUrl=/settings" onClick={onClose}>
                    <Button variant="outline" size="sm" className="cursor-pointer">
                      <LogIn className="h-3.5 w-3.5 mr-1.5" />
                      Login
                    </Button>
                  </Link>
                  <Link
                    href="/auth/sign-in?mode=signup&callbackUrl=/settings"
                    onClick={onClose}
                  >
                    <Button variant="brand" size="sm" className="cursor-pointer">
                      <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                      Sign Up
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="editor" className="mt-5 space-y-4">
          <div className="rounded-lg border p-4 space-y-4 bg-card">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">IDE &amp; Editor Preferences</h3>
                <p className="text-xs text-muted-foreground">
                  {isAuthenticated
                    ? "Synced to your account and applied in Monaco Editor."
                    : "Saved in your browser for Guest Demo Mode."}
                </p>
              </div>
              {!isAuthenticated && (
                <Badge variant="outline" className="text-xs">
                  Local Only
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="editor-font-size">Font Size (px)</Label>
                <select
                  id="editor-font-size"
                  value={editorPrefs.fontSize}
                  onChange={(e) =>
                    setEditorPrefs((prev) => ({
                      ...prev,
                      fontSize: Number(e.target.value),
                    }))
                  }
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                >
                  {[12, 13, 14, 15, 16, 18, 20].map((size) => (
                    <option key={size} value={size}>
                      {size}px
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="editor-tab-size">Tab Size</Label>
                <select
                  id="editor-tab-size"
                  value={editorPrefs.tabSize}
                  onChange={(e) =>
                    setEditorPrefs((prev) => ({
                      ...prev,
                      tabSize: Number(e.target.value) === 4 ? 4 : 2,
                    }))
                  }
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                >
                  <option value={2}>2 spaces</option>
                  <option value={4}>4 spaces</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="editor-word-wrap">Word Wrap</Label>
                  <p className="text-xs text-muted-foreground">
                    Wrap long lines inside the Monaco editor viewport.
                  </p>
                </div>
                <Switch
                  id="editor-word-wrap"
                  checked={editorPrefs.wordWrap === "on"}
                  onCheckedChange={(checked) =>
                    setEditorPrefs((prev) => ({
                      ...prev,
                      wordWrap: checked ? "on" : "off",
                    }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="editor-minimap">Code Minimap</Label>
                  <p className="text-xs text-muted-foreground">
                    Display code overview minimap on the right side.
                  </p>
                </div>
                <Switch
                  id="editor-minimap"
                  checked={editorPrefs.minimap}
                  onCheckedChange={(checked) =>
                    setEditorPrefs((prev) => ({
                      ...prev,
                      minimap: checked,
                    }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="editor-inline-ai">Inline AI Suggestions</Label>
                  <p className="text-xs text-muted-foreground">
                    Enable inline AI autocomplete suggestions while coding.
                  </p>
                </div>
                <Switch
                  id="editor-inline-ai"
                  checked={editorPrefs.inlineSuggestions}
                  onCheckedChange={(checked) =>
                    setEditorPrefs((prev) => ({
                      ...prev,
                      inlineSuggestions: checked,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            {onClose && (
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="cursor-pointer"
              >
                Close
              </Button>
            )}
            <Button
              type="button"
              variant="brand"
              disabled={isSavingEditor}
              onClick={handleSaveEditorPrefs}
              className="cursor-pointer"
            >
              {isSavingEditor ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  Saving...
                </>
              ) : (
                "Save Editor Preferences"
              )}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="api" className="mt-5 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Loading AI provider configuration...
            </div>
          ) : !isAuthenticated ? (
            <div className="space-y-4">
              <div className="rounded-lg border p-5 space-y-4 bg-muted/30">
                <div className="flex items-start gap-3">
                  <div className="rounded-full bg-[#E93F3F]/10 p-2 text-[#E93F3F] shrink-0">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold">
                      Sign In Required for Personal API Keys
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      API credentials for Google Gemini, OpenAI, Anthropic, and
                      custom endpoints are encrypted and scoped strictly to your
                      authenticated account. Guests cannot view or modify user
                      API credentials.
                    </p>
                  </div>
                </div>

                <div className="rounded-md border bg-background/70 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#E93F3F]" />
                      Demo Mode AI Status
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        aiStatus?.guestDemoAiAvailable
                          ? "border-green-500/40 text-green-500 bg-green-500/10"
                          : "border-zinc-500/40 text-muted-foreground"
                      }
                    >
                      {aiStatus?.guestDemoAiAvailable
                        ? "Server Demo AI Ready"
                        : "Local Ollama Fallback"}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    {aiStatus?.guestDemoAiAvailable
                      ? "A server-level demo AI provider is available in Demo Mode with guest rate limits."
                      : "No server-wide demo AI key is active. Demo AI features will try local Ollama (localhost:11434) if running, or you can sign in to configure your own key."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {onClose ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={onClose}
                      className="cursor-pointer"
                    >
                      Close
                    </Button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    <Link
                      href="/auth/sign-in?callbackUrl=/settings?tab=api"
                      onClick={onClose}
                    >
                      <Button variant="outline" size="sm" className="cursor-pointer">
                        <LogIn className="h-3.5 w-3.5 mr-1.5" />
                        Login
                      </Button>
                    </Link>
                    <Link
                      href="/auth/sign-in?mode=signup&callbackUrl=/settings?tab=api"
                      onClick={onClose}
                    >
                      <Button variant="brand" size="sm" className="cursor-pointer">
                        <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                        Sign Up
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveAiSettings} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {AI_PROVIDER_LIST.map((provider) => {
                  const status = aiStatus?.providers?.[provider.id];
                  const isSelected = preferredProvider === provider.id;
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      onClick={() => handleProviderSelect(provider.id)}
                      className={`text-left rounded-lg border p-3 transition-all cursor-pointer ${
                        isSelected
                          ? "border-[#E93F3F] bg-[#E93F3F]/5 ring-1 ring-[#E93F3F]/40"
                          : "hover:border-zinc-500/60 bg-card"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {provider.name}
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            status?.configured
                              ? "text-[10px] border-green-500/40 text-green-500 bg-green-500/10"
                              : "text-[10px] text-muted-foreground"
                          }
                        >
                          {status?.configured ? "Configured" : "Not Set"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {provider.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border p-4 space-y-4 bg-card">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold">
                      {currentProviderDef.name} Configuration
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Keys are encrypted on the server and never exposed in browser
                      responses.
                    </p>
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="ai-model-select">Model</Label>
                  <select
                    id="ai-model-select"
                    value={preferredModel}
                    onChange={(e) => setPreferredModel(e.target.value)}
                    className="h-9 rounded-md border bg-background px-3 text-sm"
                  >
                    {currentProviderDef.models.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                {currentProviderDef.requiresKey ? (
                  <div className="grid gap-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="provider-api-key">API Key</Label>
                      {currentProviderStatus?.maskedKey && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-muted-foreground">
                            Saved: {currentProviderStatus.maskedKey}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleRemoveKey(
                                preferredProvider as
                                  | "gemini"
                                  | "openai"
                                  | "anthropic"
                              )
                            }
                            className="h-6 px-2 text-xs text-destructive hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            Remove
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <Input
                        id="provider-api-key"
                        type={showKeyInput[preferredProvider] ? "text" : "password"}
                        value={apiKeyInputs[preferredProvider] || ""}
                        onChange={(e) => {
                          setApiKeyInputs((prev) => ({
                            ...prev,
                            [preferredProvider]: e.target.value,
                          }));
                          setAiError(null);
                        }}
                        placeholder={
                          currentProviderStatus?.configured
                            ? "Enter new key to replace saved key (leave blank to keep)"
                            : `Enter ${currentProviderDef.name} API key (${currentProviderDef.keyPlaceholder})`
                        }
                        autoComplete="off"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowKeyInput((prev) => ({
                            ...prev,
                            [preferredProvider]: !prev[preferredProvider],
                          }))
                        }
                        className="absolute right-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                        aria-label="Toggle API key visibility"
                      >
                        {showKeyInput[preferredProvider] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-1.5">
                    <Label htmlFor="ollama-endpoint">Ollama Endpoint URL</Label>
                    <Input
                      id="ollama-endpoint"
                      type="url"
                      value={ollamaEndpoint}
                      onChange={(e) => setOllamaEndpoint(e.target.value)}
                      placeholder="http://localhost:11434"
                    />
                  </div>
                )}

                {aiError && (
                  <div className="flex items-start gap-2 rounded-md border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-400">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{aiError}</span>
                  </div>
                )}

                {aiTestResult && (
                  <div
                    className={`flex items-start gap-2 rounded-md border p-2.5 text-xs ${
                      aiTestResult.ok
                        ? "border-green-500/40 bg-green-500/10 text-green-500"
                        : "border-red-500/40 bg-red-500/10 text-red-400"
                    }`}
                  >
                    {aiTestResult.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{aiTestResult.message}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestConnection}
                  disabled={isTestingAi || isSavingAi}
                  className="cursor-pointer"
                >
                  {isTestingAi ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      Testing...
                    </>
                  ) : (
                    "Test Connection"
                  )}
                </Button>

                <div className="flex items-center gap-2">
                  {onClose && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onClose}
                      className="cursor-pointer"
                    >
                      Close
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="brand"
                    disabled={isSavingAi || isTestingAi}
                    className="cursor-pointer"
                  >
                    {isSavingAi ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                        Saving...
                      </>
                    ) : (
                      "Save API Settings"
                    )}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
