"use server";

import { signIn } from "@/auth";
import { DEFAULT_LOGIN_REDIRECT } from "@/routes";

export async function handleGoogleSignIn(callbackUrl?: string) {
  await signIn("google", {
    redirectTo: callbackUrl || DEFAULT_LOGIN_REDIRECT,
  });
}

export async function handleGithubSignIn(callbackUrl?: string) {
  await signIn("github", {
    redirectTo: callbackUrl || DEFAULT_LOGIN_REDIRECT,
  });
}
