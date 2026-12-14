const APP_HISTORY_KEY = "appActivityHistory";

export function recordActivity(entry) {
  try {
    const raw = localStorage.getItem(APP_HISTORY_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    const filtered =
      entry.type === "trust-hire" && entry.analysisId
        ? list.filter((item) => item.analysisId !== entry.analysisId)
        : list;
    const updated = [{ ...entry, time: Date.now() }, ...filtered].slice(0, 50);
    localStorage.setItem(APP_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
}

export function getActivityHistory() {
  const items = [];

  try {
    const appRaw = JSON.parse(localStorage.getItem(APP_HISTORY_KEY) || "[]");
    if (Array.isArray(appRaw)) {
      items.push(...appRaw);
    }
  } catch {
    // ignore
  }

  try {
    const studentRaw = JSON.parse(localStorage.getItem("studentData") || "[]");
    if (Array.isArray(studentRaw)) {
      for (const s of studentRaw) {
        items.push({
          type: "timetable",
          course: s.course,
          branch: s.branch,
          sem: s.sem,
          time: s.time || 0,
        });
      }
    }
  } catch {
    // ignore
  }

  return items.sort((a, b) => (b.time || 0) - (a.time || 0));
}

export function clearActivityHistory() {
  localStorage.removeItem(APP_HISTORY_KEY);
  localStorage.removeItem("studentData");
}
