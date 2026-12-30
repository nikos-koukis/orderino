interface AttemptWindow {
  count: number;
  resetsAt: number;
}

export interface AttemptLimiter {
  isBlocked(key: string, now: Date): boolean;
  recordAttempt(key: string, now: Date): void;
  clear(key: string): void;
}

interface AttemptLimiterOptions {
  maxAttempts: number;
  windowMs: number;
  maxKeys: number;
}

/**
 * Counts attempts per key in memory. Enough for a single server process:
 * with several instances the counters must move to a shared store.
 */
export function createAttemptLimiter({ maxAttempts, windowMs, maxKeys }: AttemptLimiterOptions): AttemptLimiter {
  const windows = new Map<string, AttemptWindow>();

  function getOpenWindow(key: string, now: Date): AttemptWindow | undefined {
    const current = windows.get(key);
    if (current && current.resetsAt <= now.getTime()) {
      windows.delete(key);
      return undefined;
    }
    return current;
  }

  return {
    isBlocked: (key, now) => (getOpenWindow(key, now)?.count ?? 0) >= maxAttempts,
    recordAttempt(key, now) {
      const current = getOpenWindow(key, now);
      if (current) {
        current.count += 1;
        return;
      }
      // A Map keeps insertion order, so the first key is the oldest window
      const oldestKey = windows.keys().next().value;
      if (windows.size >= maxKeys && oldestKey !== undefined) windows.delete(oldestKey);
      windows.set(key, { count: 1, resetsAt: now.getTime() + windowMs });
    },
    clear: (key) => void windows.delete(key),
  };
}
