import Image from "next/image";
import { Cpu, FolderCode, Sparkles } from "lucide-react";
import { HeroActions } from "@/modules/home/hero-actions";

export default function Home() {
  return (
    <div className="z-20 flex flex-col items-center justify-start min-h-screen py-2 mt-8 px-4">
      <div className="flex flex-col justify-center items-center my-4">
        <Image src="/hero.svg" alt="Hero-Section" height={440} width={440} />

        <h1 className="z-20 text-4xl sm:text-6xl mt-5 font-extrabold text-center bg-clip-text text-transparent bg-gradient-to-r from-rose-500 via-red-500 to-pink-500 dark:from-rose-400 dark:via-red-400 dark:to-pink-400 tracking-tight leading-[1.3]">
          Vibe Code Build with Intelligence
        </h1>
      </div>

      <p className="mt-1 text-base sm:text-lg text-center text-gray-600 dark:text-gray-400 px-4 py-6 max-w-2xl">
        VibeCode Editor is a powerful and intelligent code editor that enhances
        your coding experience with browser WebContainers, Monaco editing, and
        configurable AI assistance.
      </p>

      <HeroActions />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl w-full mt-6 mb-12">
        <div className="rounded-xl border bg-background/80 backdrop-blur-sm p-5 shadow-sm">
          <FolderCode className="h-5 w-5 text-[#E93F3F] mb-2.5" />
          <h2 className="font-semibold text-sm mb-1">Instant Demo Sandbox</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Jump right into a preloaded Node.js web workspace without signing
            up. Edit, create, and delete files locally in your browser.
          </p>
        </div>

        <div className="rounded-xl border bg-background/80 backdrop-blur-sm p-5 shadow-sm">
          <Cpu className="h-5 w-5 text-[#E93F3F] mb-2.5" />
          <h2 className="font-semibold text-sm mb-1">In-Browser WebContainers</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Run servers, execute terminal commands via xterm.js, and inspect
            live updates inside an isolated browser runtime.
          </p>
        </div>

        <div className="rounded-xl border bg-background/80 backdrop-blur-sm p-5 shadow-sm">
          <Sparkles className="h-5 w-5 text-[#E93F3F] mb-2.5" />
          <h2 className="font-semibold text-sm mb-1">Bring Your AI Provider</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Configure Google Gemini, OpenAI, Anthropic, or local Ollama models
            with encrypted server-side credential storage.
          </p>
        </div>
      </div>
    </div>
  );
}
