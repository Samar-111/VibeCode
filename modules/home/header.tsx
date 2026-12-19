"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { KeyRound, LayoutDashboard, Play, Settings } from "lucide-react";
import UserButton from "../auth/components/user-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "../auth/hooks/use-current-user";
import {
  SettingsModal,
} from "@/modules/settings/components/settings-modal";
import type { SettingsTab } from "@/modules/settings/components/settings-panel";

export function Header() {
  const user = useCurrentUser();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("general");

  const openSettingsModal = (tab: SettingsTab) => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  return (
    <>
      <header className="sticky top-0 left-0 right-0 z-50">
        <div className="bg-white/80 dark:bg-black/20 w-full">
          <div className="flex items-center justify-center w-full flex-col px-2 sm:px-4">
            <div className="flex items-center justify-between bg-linear-to-b from-white/90 via-gray-50/90 to-white/90 dark:from-zinc-900/90 dark:via-zinc-800/90 dark:to-zinc-900/90 shadow-[0_2px_20px_-2px_rgba(0,0,0,0.1)] backdrop-blur-md border-x border-b border-[rgba(230,230,230,0.7)] dark:border-[rgba(70,70,70,0.7)] w-full max-w-[1200px] rounded-b-[28px] px-4 py-2.5 relative transition-all duration-300 ease-in-out">
              <div className="relative z-10 flex items-center justify-between w-full gap-2">
                <div className="flex items-center gap-3 sm:gap-5">
                  <Link href="/" className="flex items-center gap-2">
                    <Image src="/logo.svg" alt="Logo" height={44} width={44} />
                    <span className="hidden md:block font-extrabold text-lg">
                      VibeCode Editor
                    </span>
                  </Link>

                  <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700">
                    |
                  </span>

                  <nav className="hidden sm:flex items-center gap-3 md:gap-4">
                    <Link
                      href="/docs"
                      className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
                    >
                      Docs
                    </Link>

                    <button
                      type="button"
                      onClick={() => openSettingsModal("api")}
                      className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>API</span>
                      <span className="text-green-600 dark:text-green-400 border border-green-500/60 dark:border-green-400/60 rounded-md px-1 py-0.2 text-[10px] font-medium">
                        Config
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openSettingsModal("general")}
                      className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Settings</span>
                    </button>
                  </nav>
                </div>

                <div className="hidden sm:flex items-center gap-2.5">
                  {user ? (
                    <Link href="/dashboard">
                      <Button variant="outline" size="sm" className="cursor-pointer">
                        <LayoutDashboard className="h-3.5 w-3.5 mr-1.5" />
                        Dashboard
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/playground/demo">
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 mr-1.5" />
                        Try Demo
                      </Button>
                    </Link>
                  )}
                  <span className="text-zinc-300 dark:text-zinc-700">|</span>
                  <ThemeToggle />
                  <UserButton />
                </div>

                <div className="flex sm:hidden items-center gap-2">
                  <Link href="/playground/demo">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs border-rose-500/40 text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      Demo
                    </Button>
                  </Link>
                  <button
                    type="button"
                    onClick={() => openSettingsModal("api")}
                    className="text-xs px-2 py-1 rounded-md text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100 hover:bg-zinc-200/50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    API
                  </button>
                  <button
                    type="button"
                    onClick={() => openSettingsModal("general")}
                    aria-label="Open Settings"
                    className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100 hover:bg-zinc-200/50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  <ThemeToggle />
                  <UserButton />
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialTab={settingsTab}
      />
    </>
  );
}
