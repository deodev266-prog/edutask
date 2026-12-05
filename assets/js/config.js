const SUPABASE_URL = "https://xcfgxsfsbcgumlkezyhw.supabase.co";
const SUPABASE_KEY = "sb_publishable_effl5qmfeqewQB8jRnpOWA_L-_YkGO6";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const HOME = { student: "pages/student-dashboard.html", lecturer: "pages/lecturer-dashboard.html", admin: "pages/admin-dashboard.html" };
if ("serviceWorker" in navigator) navigator.serviceWorker.register(new URL("../../sw.js", document.currentScript.src).href).catch(() => {});
