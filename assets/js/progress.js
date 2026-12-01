(() => {
  const pending = new Map();
  const cached = new Map();
  let readUnavailable = false;

  function get(key) {
    if (pending.has(key)) return pending.get(key).value;
    try {
      const value = localStorage.getItem(key);
      cached.set(key, value);
      readUnavailable = false;
      return value;
    } catch {
      readUnavailable = true;
      return cached.get(key) ?? null;
    }
  }

  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      cached.set(key, value);
      pending.delete(key);
      readUnavailable = false;
      return true;
    } catch (error) {
      pending.set(key, { value, unavailable: error.name !== "QuotaExceededError" });
      return false;
    }
  }

  function keys() {
    let stored = [...cached.keys()];
    try {
      stored = Object.keys(localStorage);
    } catch {
      readUnavailable = true;
    }
    return [...new Set([...stored, ...pending.keys()])].filter(key => pending.get(key)?.value !== null);
  }

  window.HTMLKProgress = {
    get,
    set: write,
    remove: key => write(key, null),
    keys,
    get unavailable() { return readUnavailable || [...pending.values()].some(entry => entry.unavailable); },
    get hasPending() { return pending.size > 0; },
    retry() {
      for (const [key, { value }] of pending) write(key, value);
    }
  };
})();
