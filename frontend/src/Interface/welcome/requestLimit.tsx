import { useEffect, useState } from "react";

type RateLimitScope = "login" | "feedback" | "signup";

const RATE_LIMIT_KEYS: Record<RateLimitScope, string> = {
  login: "rate_limit_until_login",
  feedback: "rate_limit_until_feedback",
  signup: "rate_limit_until_signup",
};

const RATE_LIMIT_DURATIONS: Record<RateLimitScope, number> = {
  login: 1 * 3600 * 1000,      
  feedback: 5 * 3600 * 1000,    
  signup: 1 * 3600 * 1000,      
};

export function setRateLimit(scope: RateLimitScope = "login") {
  const until = Date.now() + RATE_LIMIT_DURATIONS[scope];
  localStorage.setItem(RATE_LIMIT_KEYS[scope], String(until));
  return until;
}

export function getRateLimitUntil(scope: RateLimitScope = "login"): number | null {
  const raw = localStorage.getItem(RATE_LIMIT_KEYS[scope]);
  if (!raw) return null;
  const until = Number(raw);
  if (Number.isNaN(until)) return null;
  if (Date.now() >= until) {
    localStorage.removeItem(RATE_LIMIT_KEYS[scope]);
    return null;
  }
  return until;
}

export function clearRateLimit(scope: RateLimitScope = "login") {
  localStorage.removeItem(RATE_LIMIT_KEYS[scope]);
}

export function getRemainingSeconds(scope: RateLimitScope = "login"): number {
  const until = getRateLimitUntil(scope);
  if (!until) return 0;
  return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}

export function useRateLimit(scope: RateLimitScope = "login") {
  const [remaining, setRemaining] = useState<number>(() => getRemainingSeconds(scope));
  const [isLimited, setIsLimited] = useState<boolean>(() => getRemainingSeconds(scope) > 0);

  useEffect(() => {
    const tick = () => {
      const sec = getRemainingSeconds(scope);
      setRemaining(sec);
      setIsLimited(sec > 0);
    };

    tick();
    const timer = window.setInterval(tick, 1000);

    return () => clearInterval(timer);
  }, [scope]);

  return {
    remaining,
    isLimited,
    trigger: () => {
      setRateLimit(scope);
      setRemaining(getRemainingSeconds(scope));
      setIsLimited(true);
    },
    clear: () => {
      clearRateLimit(scope);
      setRemaining(0);
      setIsLimited(false);
    },
  };
}