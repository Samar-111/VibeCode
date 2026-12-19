"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  LayoutDashboard,
  Loader2,
  LogIn,
  Play,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/modules/auth/hooks/use-current-user";

export function HeroActions() {
  const user = useCurrentUser();
  const router = useRouter();
  const [isLaunchingDemo, setIsLaunchingDemo] = useState(false);

  const handleTryDemo = () => {
    setIsLaunchingDemo(true);
    router.push("/playground/demo");
  };

  if (user) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
        <Link href="/dashboard">
          <Button
            variant="brand"
            size="lg"
            className="h-12 px-7 text-base font-semibold shadow-lg shadow-[#E93F3F]/25 transition-transform hover:scale-[1.02] cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4 mr-1" />
            Open Dashboard
            <ArrowUpRight className="w-4 h-4" />
          </Button>
        </Link>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={handleTryDemo}
          disabled={isLaunchingDemo}
          className="h-12 px-6 text-base cursor-pointer"
        >
          {isLaunchingDemo ? (
            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
          ) : (
            <Play className="w-4 h-4 mr-1.5 text-[#E93F3F]" />
          )}
          Try Demo Sandbox
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 mb-6">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="brand"
          size="lg"
          onClick={handleTryDemo}
          disabled={isLaunchingDemo}
          className="h-12 px-8 text-base font-semibold shadow-lg shadow-[#E93F3F]/30 transition-all hover:scale-[1.03] hover:shadow-xl hover:shadow-[#E93F3F]/40 cursor-pointer"
        >
          {isLaunchingDemo ? (
            <>
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              Launching Demo IDE...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-1.5 fill-current" />
              Try Demo
            </>
          )}
        </Button>

        <Link href="/auth/sign-in">
          <Button
            variant="outline"
            size="lg"
            className="h-12 px-6 text-base cursor-pointer"
          >
            <LogIn className="w-4 h-4 mr-1.5" />
            Login
          </Button>
        </Link>

        <Link href="/auth/sign-in?mode=signup">
          <Button
            variant="secondary"
            size="lg"
            className="h-12 px-6 text-base cursor-pointer"
          >
            <UserPlus className="w-4 h-4 mr-1.5" />
            Sign Up
          </Button>
        </Link>
      </div>
      <p className="text-xs text-muted-foreground">
        No account required to explore the live browser IDE in Guest Demo Mode.
      </p>
    </div>
  );
}
