export type Engagement = {
  quizCompletions: number;
  customBagsSaved: number;
  votesCast: number;
  bestCrunchRun: number;
};

const KEY = "crunch-lab:engagement:v1";
const EMPTY: Engagement = { quizCompletions: 0, customBagsSaved: 0, votesCast: 0, bestCrunchRun: 0 };
const CHANGE_EVENT = "crunch-lab:engagement-change";

export function readEngagement(): Engagement {
  if (typeof window === "undefined") return EMPTY;
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Engagement>;
    return {
      quizCompletions: Math.max(0, Number(value.quizCompletions) || 0),
      customBagsSaved: Math.max(0, Number(value.customBagsSaved) || 0),
      votesCast: Math.max(0, Number(value.votesCast) || 0),
      bestCrunchRun: Math.max(0, Number(value.bestCrunchRun) || 0),
    };
  } catch {
    return EMPTY;
  }
}

export function updateEngagement(change: Partial<Engagement>) {
  const next = { ...readEngagement() };
  for (const key of Object.keys(change) as (keyof Engagement)[]) {
    const value = change[key];
    if (typeof value === "number" && Number.isFinite(value)) next[key] = Math.max(next[key], Math.max(0, value));
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    /* Engagement badges are a convenience and never block the site. */
  }
}

export function subscribeEngagement(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function getVoterToken() {
  const key = "crunch-lab:voter:v1";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    const token = window.crypto.randomUUID();
    window.localStorage.setItem(key, token);
    return token;
  } catch {
    return window.crypto.randomUUID();
  }
}

