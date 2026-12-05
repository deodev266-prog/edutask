// Light / dark / system theme. Loaded in <head> so the right theme is set before the page paints.
(() => {
  const K = "edutask_theme", mq = matchMedia("(prefers-color-scheme: dark)");
  const read = () => { try { return localStorage.getItem(K) || "system"; } catch { return "system"; } };
  const apply = () => { const p = read(); document.documentElement.setAttribute("data-bs-theme", p === "system" ? (mq.matches ? "dark" : "light") : p); };
  apply(); mq.addEventListener("change", apply);
  window.Theme = { get: read, set(p) { try { localStorage.setItem(K, p); } catch {} apply(); document.dispatchEvent(new Event("themechange")); } };
})();
