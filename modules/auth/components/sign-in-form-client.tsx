"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Chrome, Github, Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { handleGithubSignIn, handleGoogleSignIn } from "../actions/oauth";

interface SignInFormClientProps {
  googleEnabled: boolean;
  githubEnabled: boolean;
}

const SignInFormClient = ({
  googleEnabled,
  githubEnabled,
}: SignInFormClientProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode =
    searchParams.get("mode") === "signup" ? "signup" : "login";
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const safeRedirectUrl =
    callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/dashboard";

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (mode === "signup" && name.trim().length < 2) {
      setErrorMessage("Please enter your name (at least 2 characters).");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === "signup") {
        const registerRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
          }),
        });

        const registerData = await registerRes.json();

        if (!registerRes.ok) {
          setErrorMessage(
            registerData.error || "Unable to create account. Please try again."
          );
          setIsSubmitting(false);
          return;
        }
      }

      const signInResult = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (signInResult?.error) {
        setErrorMessage("Invalid email or password. Please check and retry.");
        setIsSubmitting(false);
        return;
      }

      toast.success(
        mode === "signup"
          ? "Account created! Welcome to VibeCode."
          : "Signed in successfully."
      );
      router.push(safeRedirectUrl);
      router.refresh();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-zinc-800 bg-zinc-950/90 text-zinc-100 shadow-2xl">
      <CardHeader className="space-y-3">
        <Tabs
          value={mode}
          onValueChange={(value) => {
            setMode(value as "login" | "signup");
            setErrorMessage(null);
          }}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>
        </Tabs>

        <CardTitle className="text-2xl font-bold text-center pt-1">
          {mode === "signup" ? "Create Your Account" : "Welcome Back"}
        </CardTitle>
        <CardDescription className="text-center text-zinc-400">
          {mode === "signup"
            ? "Sign up to save workspaces and manage AI provider API keys."
            : "Log in to access your saved playgrounds and settings."}
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        <form onSubmit={handleCredentialsSubmit} className="grid gap-3">
          {mode === "signup" && (
            <div className="grid gap-1.5">
              <Label htmlFor="auth-name">Full Name</Label>
              <Input
                id="auth-name"
                type="text"
                placeholder="Samar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                required
                className="bg-zinc-900 border-zinc-800 text-zinc-100"
              />
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor="auth-email">Email</Label>
            <Input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              required
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="auth-password">Password</Label>
            <Input
              id="auth-password"
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              required
              minLength={8}
              className="bg-zinc-900 border-zinc-800 text-zinc-100"
            />
          </div>

          {errorMessage && (
            <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {errorMessage}
            </div>
          )}

          <Button
            type="submit"
            variant="brand"
            className="w-full mt-1 cursor-pointer"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {mode === "signup" ? "Creating account..." : "Logging in..."}
              </>
            ) : mode === "signup" ? (
              "Create Account"
            ) : (
              "Log In"
            )}
          </Button>
        </form>

        <div className="relative my-1">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-zinc-800" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-zinc-950 px-2 text-zinc-500">
              Or continue with
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {googleEnabled ? (
            <form action={() => handleGoogleSignIn(safeRedirectUrl)}>
              <Button
                type="submit"
                variant="outline"
                className="w-full border-zinc-800 bg-zinc-900 hover:bg-zinc-800 cursor-pointer"
              >
                <Chrome className="mr-2 h-4 w-4" />
                <span>Google</span>
              </Button>
            </form>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled
              title="Google OAuth credentials are not configured in this environment"
              className="w-full border-zinc-800 bg-zinc-900/50 text-zinc-500"
            >
              <Chrome className="mr-2 h-4 w-4" />
              <span>Google</span>
            </Button>
          )}

          {githubEnabled ? (
            <form action={() => handleGithubSignIn(safeRedirectUrl)}>
              <Button
                type="submit"
                variant="outline"
                className="w-full border-zinc-800 bg-zinc-900 hover:bg-zinc-800 cursor-pointer"
              >
                <Github className="mr-2 h-4 w-4" />
                <span>GitHub</span>
              </Button>
            </form>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled
              title="GitHub OAuth credentials are not configured in this environment"
              className="w-full border-zinc-800 bg-zinc-900/50 text-zinc-500"
            >
              <Github className="mr-2 h-4 w-4" />
              <span>GitHub</span>
            </Button>
          )}
        </div>

        {(!googleEnabled || !githubEnabled) && (
          <p className="text-[11px] text-center text-zinc-500">
            Social OAuth requires provider credentials in environment settings. Email login and registration are active.
          </p>
        )}

        <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-xs">
          <Link
            href="/"
            className="text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/playground/demo"
            className="inline-flex items-center gap-1.5 text-rose-400 hover:text-rose-300 font-medium transition-colors"
          >
            <Play className="h-3 w-3" />
            Try Demo Mode
          </Link>
        </div>
      </CardContent>

      <CardFooter>
        <p className="text-xs text-center text-zinc-500 w-full">
          Your saved workspaces and AI provider keys remain private to your account.
        </p>
      </CardFooter>
    </Card>
  );
};

export default SignInFormClient;
