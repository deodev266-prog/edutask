// Offline drafts: typed answers are kept in IndexedDB until they are submitted.
const Drafts = (() => {
  const open = () => new Promise((res, rej) => { const r = indexedDB.open("edutask", 1); r.onupgradeneeded = () => r.result.createObjectStore("drafts"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const run = async (mode, fn) => { try { const d = await open(); return await new Promise((res, rej) => { const q = fn(d.transaction("drafts", mode).objectStore("drafts")); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } catch { return null; } };
  return { get: id => run("readonly", s => s.get(id)), set: (id, t) => run("readwrite", s => s.put(t, id)), del: id => run("readwrite", s => s.delete(id)) };
})();
