// Register first, so the offline cache is set up even if a library CDN is slow.
if ("serviceWorker" in navigator) navigator.serviceWorker.register(new URL("../../sw.js", document.currentScript.src).href).catch(() => {});
// Captured before supabase-js clears the URL: true when the user opened a password-reset email link.
const RECOVERY = /type=recovery/.test(location.hash + location.search);
const SUPABASE_URL = "https://xcfgxsfsbcgumlkezyhw.supabase.co";
const SUPABASE_KEY = "sb_publishable_effl5qmfeqewQB8jRnpOWA_L-_YkGO6";
// EduTask logo (document, pencil, circled check) as SVG. Colour comes from CSS "color"; animation lives in style.css.
const logoSVG = () => `<svg class="et-logo" viewBox="325 683 350 308" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="EduTask"><g class="et-sym"><g transform="translate(500 836)"><g class="et-pulse"><g transform="translate(-500 -836)">
<path class="et-doc" pathLength="1" d="M359 861V707Q359 689 377 689H539L597 747V815M597 905V962Q597 982 575 982H423"/><path class="et-doc" pathLength="1" d="M535 700V735Q535 751 553 751H592"/>
<path class="et-line" pathLength="1" d="M400 765H494"/><path class="et-line" pathLength="1" d="M400 802H530"/><path class="et-line" pathLength="1" d="M400 840H530"/>
<circle class="et-circ" pathLength="1" cx="388" cy="922" r="54"/><path class="et-check" pathLength="1" d="M363 926L379 941L412 907"/>
<g transform="translate(510 943)"><g class="et-pen"><g transform="translate(-510 -943)"><path d="M522 898L613 807L646 840L555 931L510 943Z"/><path d="M535 903L553 921"/><path d="M621 797L632 787Q640 783 648 790L663 805Q669 813 663 821L652 832"/></g></g></g>
</g></g></g></g></svg>`;
// Loader: the logo shows whenever the app waits on Supabase (after 150 ms, so quick calls do not flicker).
const loader = (() => { const el = document.createElement("div"); el.id = "loader"; el.setAttribute("role", "status");
  el.innerHTML = logoSVG() + '<span class="visually-hidden">Loading EduTask</span>'; document.body.appendChild(el);
  let n = 0, t; return { on() { if (++n === 1) t = setTimeout(() => el.classList.add("show"), 150); }, off() { if (--n <= 0) { n = 0; clearTimeout(t); el.classList.remove("show"); } } }; })();
const trackedFetch = async (...a) => { loader.on(); try { return await fetch(...a); } finally { loader.off(); } };
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: trackedFetch } });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const HOME = { student: "pages/student-dashboard.html", lecturer: "pages/lecturer-dashboard.html", admin: "pages/admin-dashboard.html" };
