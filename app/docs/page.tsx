import Link from "next/link";
import { Header } from "@/modules/home/header";
import { Footer } from "@/modules/home/footer";
import { Button } from "@/components/ui/button";
import { ArrowLeft, KeyRound, Keyboard, Play, Terminal } from "lucide-react";

export default function DocsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-10 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              VibeCode Documentation
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Quick guide to Guest Demo Mode, WebContainers, keyboard shortcuts,
              and AI provider settings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/playground/demo">
              <Button variant="brand" size="sm" className="cursor-pointer">
                <Play className="h-3.5 w-3.5 mr-1.5" />
                Try Demo
              </Button>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm" className="cursor-pointer">
                <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
                Home
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-xl border p-5 space-y-2 bg-card">
            <div className="flex items-center gap-2 font-semibold">
              <Play className="h-4 w-4 text-[#E93F3F]" />
              <h2>Guest Demo Mode</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Click <strong>Try Demo</strong> to open a preloaded Node.js web
              project immediately without creating an account. Demo workspaces
              persist locally in browser storage and remain isolated from user
              accounts.
            </p>
          </section>

          <section className="rounded-xl border p-5 space-y-2 bg-card">
            <div className="flex items-center gap-2 font-semibold">
              <Terminal className="h-4 w-4 text-[#E93F3F]" />
              <h2>WebContainers &amp; Terminal</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              VibeCode boots a Node.js WebAssembly runtime right in your browser
              tab. Use the embedded xterm.js terminal to run{" "}
              <code>ls</code>, <code>node -v</code>, or <code>npm</code>{" "}
              commands and preview live changes.
            </p>
          </section>

          <section className="rounded-xl border p-5 space-y-2 bg-card">
            <div className="flex items-center gap-2 font-semibold">
              <Keyboard className="h-4 w-4 text-[#E93F3F]" />
              <h2>Editor Shortcuts</h2>
            </div>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>
                <code>Ctrl + S</code>: Sync active file to WebContainer &amp; save
              </li>
              <li>
                <code>Ctrl + Space</code>: Trigger AI inline code suggestion
              </li>
              <li>
                <code>Tab</code>: Accept active AI suggestion
              </li>
              <li>
                <code>Esc</code>: Dismiss inline AI suggestion
              </li>
            </ul>
          </section>

          <section className="rounded-xl border p-5 space-y-2 bg-card">
            <div className="flex items-center gap-2 font-semibold">
              <KeyRound className="h-4 w-4 text-[#E93F3F]" />
              <h2>AI &amp; API Configuration</h2>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Sign in and open <strong>API</strong> or{" "}
              <strong>Settings</strong> to configure Google Gemini, OpenAI,
              Anthropic Claude, or local Ollama. Personal API keys are encrypted
              server-side and never exposed to browsers or guest sessions.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
