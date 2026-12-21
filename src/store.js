// Small device-local store for favourites, history and recent words.
const KEYS = {
  stars: 'dic.stars.v1',
  recent: 'dic.recent.v1',
  history: 'dic.history.v1',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const val = JSON.parse(raw);
    return Array.isArray(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

function write(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

export const stars = {
  all: () => read(KEYS.stars, []),
  has: (key) => read(KEYS.stars, []).includes(key),
  toggle(key) {
    const list = read(KEYS.stars, []);
    const i = list.indexOf(key);
    if (i === -1) list.unshift(key);
    else list.splice(i, 1);
    write(KEYS.stars, list);
    return i === -1;
  },
  count: () => read(KEYS.stars, []).length,
  replace: (list) => write(KEYS.stars, Array.from(new Set(list))),
};

export const recent = {
  all: () => read(KEYS.recent, []),
  add(key) {
    const list = read(KEYS.recent, []).filter((k) => k !== key);
    list.unshift(key);
    write(KEYS.recent, list.slice(0, 20));
  },
  replace: (list) => write(KEYS.recent, Array.from(new Set(list)).slice(0, 20)),
};

export const history = {
  all: () => read(KEYS.history, []),
  add(q) {
    const s = q.trim();
    if (!s) return;
    const list = read(KEYS.history, []).filter((x) => x.toLowerCase() !== s.toLowerCase());
    list.unshift(s);
    write(KEYS.history, list.slice(0, 12));
  },
  clear: () => write(KEYS.history, []),
};
