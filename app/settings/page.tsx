"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/modules/home/header";
import { Footer } from "@/modules/home/footer";
import {
  SettingsPanel,
  type SettingsTab,
} from "@/modules/settings/components/settings-panel";
import { Button } from "@/components/ui/button";

function SettingsPageContent() {
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const initialTab: SettingsTab =
    rawTab === "api" || rawTab === "editor" || rawTab === "general"
      ? rawTab
      : "general";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 w-full">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Account details, editor behavior, and AI provider configuration.
          </p>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm" className="cursor-pointer">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back to Home
          </Button>
        </Link>
      </div>

      <div className="rounded-xl border bg-background/80 backdrop-blur-sm p-6 shadow-sm">
        <SettingsPanel initialTab={initialTab} />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-muted-foreground">
              Loading settings...
            </div>
          }
        >
          <SettingsPageContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
