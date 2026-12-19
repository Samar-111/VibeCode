"use client";

import React from "react";
import Link from "next/link";
import { Lock, LogIn, Sparkles, UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface AuthPromptDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  callbackUrl?: string;
}

export function AuthPromptDialog({
  isOpen,
  onClose,
  title = "Sign up to save your work",
  description = "Your demo changes are saved locally in this browser. Create a free account or log in to save permanent workspaces to your account, sync across devices, and manage personal AI API keys.",
  callbackUrl = "/dashboard",
}: AuthPromptDialogProps) {
  const encodedCallback = encodeURIComponent(callbackUrl);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#E93F3F]/10 text-[#E93F3F]">
            <Lock className="h-6 w-6" />
          </div>
          <DialogTitle className="text-center text-xl">{title}</DialogTitle>
          <DialogDescription className="text-center pt-1">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground space-y-1.5">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-[#E93F3F]" />
            <span>What you unlock with an account:</span>
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>Save unlimited workspaces in cloud storage</li>
            <li>Create projects from React, Next.js, Vue, Express, Hono &amp; Angular</li>
            <li>Store encrypted AI provider keys (Gemini, OpenAI, Anthropic, Ollama)</li>
          </ul>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2 sm:justify-between mt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="cursor-pointer"
          >
            Continue Demo
          </Button>
          <div className="flex gap-2 w-full sm:w-auto justify-end">
            <Link href={`/auth/sign-in?callbackUrl=${encodedCallback}`}>
              <Button type="button" variant="outline" className="cursor-pointer">
                <LogIn className="h-4 w-4 mr-1.5" />
                Login
              </Button>
            </Link>
            <Link href={`/auth/sign-in?mode=signup&callbackUrl=${encodedCallback}`}>
              <Button type="button" variant="brand" className="cursor-pointer">
                <UserPlus className="h-4 w-4 mr-1.5" />
                Sign Up
              </Button>
            </Link>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
