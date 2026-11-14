const memoryFallback = new Map<string, string>();

export const safeLocalStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Blocked storage in sandboxed iframe or restricted privacy context
    }
    return memoryFallback.get(`local:${key}`) ?? null;
  },
  setItem(key: string, value: string): void {
    memoryFallback.set(`local:${key}`, value);
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage quota or SecurityError in sandboxed contexts
    }
  },
  removeItem(key: string): void {
    memoryFallback.delete(`local:${key}`);
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  },
};

export const safeSessionStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== "undefined" && window.sessionStorage) {
        return window.sessionStorage.getItem(key);
      }
    } catch {
      // Blocked storage in sandboxed iframe
    }
    return memoryFallback.get(`session:${key}`) ?? null;
  },
  setItem(key: string, value: string): void {
    memoryFallback.set(`session:${key}`, value);
    try {
      if (typeof window !== "undefined" && window.sessionStorage) {
        window.sessionStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage errors
    }
  },
  removeItem(key: string): void {
    memoryFallback.delete(`session:${key}`);
    try {
      if (typeof window !== "undefined" && window.sessionStorage) {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  },
};
