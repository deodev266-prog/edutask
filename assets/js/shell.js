// Shared header: brand, notification bell (students), account menu with appearance and log out.
const Shell = (() => {
  const BELL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  const split = m => { const i = (m || "").indexOf(":"); return i > 0 && i < 60 ? [m.slice(0, i), m.slice(i + 1).trim()] : ["Notification", m || ""]; };
  const when = d => new Date(d).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  let uid, items = [];
  const $s = id => document.getElementById(id);
  function paint() {
    const n = items.filter(x => !x.read).length, b = $s("bell-n");
    b.textContent = n > 9 ? "9+" : n; b.classList.toggle("d-none", !n); $s("bell-btn").setAttribute("aria-label", `Notifications, ${n} unread`);
    $s("n-all").disabled = !n;
    $s("n-list").innerHTML = items.length ? items.map(x => { const [t, m] = split(x.message);
      return `<button class="n-item ${x.read ? "" : "unread"}" data-id="${x.id}"><span class="n-dot" aria-hidden="true"></span><span class="flex-grow-1 text-start"><span class="d-block fw-semibold">${esc(t)}</span>
      <span class="d-block small">${esc(m)}</span><span class="d-block small text-secondary">${when(x.created_at)}${x.read ? "" : " · Unread"}</span></span></button>`; }).join("")
      : '<div class="p-4 text-center text-secondary">You are all caught up. New assignment alerts will appear here.</div>';
  }
  async function load() {
    const { data, error } = await db.from("notifications").select("*").eq("student_id", uid).order("created_at", { ascending: false }).limit(30);
    if (error) { $s("n-list").innerHTML = '<div class="p-4 text-center text-secondary">Could not load notifications. <button class="btn btn-link p-0" id="n-retry">Try again</button></div>'; return; }
    items = data || []; paint();
  }
  function theme() { document.querySelectorAll("[data-theme]").forEach(b => b.setAttribute("aria-pressed", b.dataset.theme === Theme.get())); }
  function mount(p) {
    uid = p.id; const student = p.role === "student", ini = (p.full_name || "?").split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
    $s("shell").innerHTML = `<nav class="navbar sticky-top px-3"><span class="brand fs-5 d-flex align-items-center gap-2"><span class="et-static">${logoSVG()}</span>EduTask</span>
    <div class="d-flex align-items-center gap-1">${student ? `<div class="dropdown"><button id="bell-btn" class="btn position-relative" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-label="Notifications">${BELL}
      <span id="bell-n" class="badge rounded-pill bg-danger position-absolute top-0 start-100 translate-middle d-none">0</span></button>
      <div class="dropdown-menu dropdown-menu-end p-0 n-menu"><div class="d-flex justify-content-between align-items-center px-3 py-2 border-bottom"><strong>Notifications</strong><button id="n-all" class="btn btn-link btn-sm p-0">Mark all as read</button></div>
      <div id="n-list" class="n-list" aria-live="polite"><div class="p-3"><span class="skel d-block mb-2" style="width:70%"></span><span class="skel d-block" style="width:45%"></span></div></div></div></div>` : ""}
    <div class="dropdown"><button class="btn d-flex align-items-center gap-2" data-bs-toggle="dropdown" aria-label="Account menu"><span class="avatar">${esc(ini)}</span><span class="d-none d-md-inline">${esc(p.full_name)}</span></button>
    <div class="dropdown-menu dropdown-menu-end p-3" style="min-width:250px"><div class="fw-semibold">${esc(p.full_name)}</div><div class="small text-secondary mb-3">${esc(p.matric_no || p.role)} · ${esc(p.role)}</div>
    <div class="small text-secondary mb-1">Appearance</div><div class="btn-group w-100 mb-3" role="group" aria-label="Appearance">${["light", "dark", "system"].map(t => `<button class="btn btn-sm btn-outline-edu" data-theme="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div>
    <a href="settings.html" class="btn btn-outline-secondary btn-sm w-100 mb-2">Settings</a><button id="sh-out" class="btn btn-outline-secondary btn-sm w-100">Log out</button></div></div></div></nav>`;
    theme();
    if (!$s("shell").dataset.bound) { $s("shell").dataset.bound = "1"; $s("shell").addEventListener("click", async e => {
      const t = e.target.closest("[data-theme]"); if (t) { Theme.set(t.dataset.theme); theme(); }
      if (e.target.closest("#sh-out")) { await db.auth.signOut(); location.href = location.pathname.includes("/pages/") ? "../index.html" : "index.html"; }
      if (e.target.closest("#n-retry")) load();
      const n = e.target.closest(".n-item"); if (n) { const x = items.find(i => i.id === n.dataset.id); if (x && !x.read) { x.read = true; paint(); db.from("notifications").update({ read: true }).eq("id", x.id).then(r => r.error && load()); } }
      if (e.target.closest("#n-all")) { items.forEach(i => i.read = true); paint(); db.from("notifications").update({ read: true }).eq("student_id", uid).eq("read", false).then(r => r.error && load()); }
    }); }
    if (student) { load(); $s("bell-btn").addEventListener("shown.bs.dropdown", load); document.addEventListener("visibilitychange", () => !document.hidden && load()); }
  }
  return { mount };
})();
