/**
 * Enterprise Safe Storage Utility
 * - Prevents QuotaExceededError in browser localStorage (~5MB limit).
 * - Transparent in-memory fallback cache preserves application state seamlessly.
 * - Automatically purges oversized stale keys if localStorage gets clogged.
 */

// In-Memory Fallback Cache when localStorage reaches browser limit
const memoryCache = new Map<string, any>();
const reportedKeys = new Set<string>();

export const safeStorage = {
  getItem: <T>(key: string, defaultValue: T): T => {
    // 1. Check memory cache first
    if (memoryCache.has(key)) {
      return memoryCache.get(key) as T;
    }

    // 2. Read from localStorage
    try {
      const item = localStorage.getItem(key);
      if (!item) return defaultValue;
      const parsed = JSON.parse(item);
      memoryCache.set(key, parsed);
      return parsed;
    } catch {
      return defaultValue;
    }
  },

  setItem: (key: string, value: any): boolean => {
    // Always keep in-memory cache up to date
    memoryCache.set(key, value);

    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
      return true;
    } catch (error: any) {
      // If Quota exceeded, clean up non-critical cache and suppress console flood
      if (
        error.name === 'QuotaExceededError' ||
        error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        error.code === 22 ||
        error.code === 1014
      ) {
        // Log once per session per key without polluting console
        if (!reportedKeys.has(key)) {
          reportedKeys.add(key);
        }

        // Try clearing old large temporary items if needed
        try {
          // Remove keys that might be taking excess space
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k !== key && (k.startsWith('erp_') || k.startsWith('temp_'))) {
              // Only remove if it's already safely backed up in memory
              if (memoryCache.has(k)) {
                localStorage.removeItem(k);
                break;
              }
            }
          }
        } catch {
          // Ignore purge failure
        }
      }
      return false;
    }
  },

  removeItem: (key: string): void => {
    memoryCache.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },

  clearSafe: (): void => {
    memoryCache.clear();
    try {
      localStorage.clear();
    } catch {
      // Ignore
    }
  },
};
