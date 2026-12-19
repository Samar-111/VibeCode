import type { NextRequest } from "next/server";

const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetInSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateLimitStore.get(key) || []).filter(
    (timestamp) => timestamp > windowStart
  );

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0];
    const resetInSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitStore.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      resetInSeconds,
    };
  }

  timestamps.push(now);
  rateLimitStore.set(key, timestamps);

  if (rateLimitStore.size > 5000) {
    for (const [entryKey, entryTimestamps] of rateLimitStore.entries()) {
      const fresh = entryTimestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        rateLimitStore.delete(entryKey);
      } else {
        rateLimitStore.set(entryKey, fresh);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - timestamps.length),
    resetInSeconds: Math.ceil(windowMs / 1000),
  };
}

export function getGuestRateLimitKey(req: NextRequest, scope: string): string {
  const forwardedFor = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const ip = forwardedFor?.split(",")[0]?.trim() || realIp || "local";
  const guestSession = req.cookies.get("vibecode_guest_id")?.value || "anon";
  return `${scope}:${ip}:${guestSession}`;
}
