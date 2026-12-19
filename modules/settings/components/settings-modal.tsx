"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SettingsPanel, type SettingsTab } from "./settings-panel";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
}

export function SettingsModal({
  isOpen,
  onClose,
  initialTab = "general",
}: SettingsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initialTab === "api"
              ? "AI Provider & API Configuration"
              : "VibeCode Settings"}
          </DialogTitle>
          <DialogDescription>
            {initialTab === "api"
              ? "Configure supported AI providers, models, and encrypted API credentials."
              : "Manage your account, editor preferences, and AI provider configuration."}
          </DialogDescription>
        </DialogHeader>
        <SettingsPanel initialTab={initialTab} isModal onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}
