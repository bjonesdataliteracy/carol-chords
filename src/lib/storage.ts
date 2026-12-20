/** localStorage helpers that fall back to in-memory defaults when storage is unavailable. */

const PREFIX = 'cbtf.v1.';
const memory = new Map<string, string>();

function backend(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = PREFIX + '__probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function load<T>(key: string, fallback: T, validate?: (v: unknown) => v is T): T {
  try {
    const raw = backend()?.getItem(PREFIX + key) ?? memory.get(key) ?? null;
    if (raw === null) return fallback;
    const value = JSON.parse(raw) as unknown;
    if (validate && !validate(value)) return fallback;
    return value as T;
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    backend()?.setItem(PREFIX + key, raw);
  } catch {
    /* storage full or blocked: keep the in-memory copy */
  }
}

export function remove(key: string): void {
  memory.delete(key);
  try {
    backend()?.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}
