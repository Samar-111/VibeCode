export const publicRoutes: string[] = [
  "/",
  "/playground/demo",
  "/settings",
  "/docs",
];

export const protectedRoutes: string[] = [
  "/dashboard",
];

export const authRoutes: string[] = [
  "/auth/sign-in",
];

export const apiAuthPrefix: string = "/api/auth";

export const publicApiRoutes: string[] = [
  "/api/chat",
  "/api/code-completion",
  "/api/settings/ai",
  "/api/settings/ai/test",
  "/api/settings/account",
  "/api/template/demo",
];

export const DEFAULT_LOGIN_REDIRECT = "/dashboard";
