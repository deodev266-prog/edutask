// Shared form helpers: field builders, inline validation, friendly auth errors, show/hide password.
const EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
const _id = id => document.getElementById(id);
const fld = (id, label, type = "text", ac = "") => `<div class="fld mb-2"><label class="form-label" for="${id}">${label}</label><input id="${id}" type="${type}" class="form-control" autocomplete="${ac}"><div class="invalid-feedback"></div></div>`;
const pwd = (id, label, ac) => `<div class="fld mb-2"><label class="form-label" for="${id}">${label}</label><div class="input-group has-validation"><input id="${id}" type="password" class="form-control" autocomplete="${ac}"><button type="button" class="btn btn-outline-secondary" data-eye="${id}" aria-label="Show password">${EYE}</button><div class="invalid-feedback"></div></div></div>`;
const ok = (id, msg) => { const el = _id(id); el.classList.toggle("is-invalid", !!msg); el.closest(".fld").querySelector(".invalid-feedback").textContent = msg || ""; return !msg; };
const need = (id, msg) => ok(id, _id(id).value.trim() ? "" : msg);
const emailOk = id => ok(id, !_id(id).value.trim() ? "Enter your email address." : /^\S+@\S+\.\S+$/.test(_id(id).value.trim()) ? "" : "Enter a valid email address.");
const passOk = id => { const v = _id(id).value; return ok(id, v.length < 8 ? "Use at least 8 characters." : !/[A-Za-z]/.test(v) || !/\d/.test(v) ? "Include at least one letter and one number." : ""); };
const sameOk = (a, b) => ok(b, _id(a).value === _id(b).value ? "" : "Passwords do not match.");
const nice = e => { const m = (e?.message || "").toLowerCase();
  return m.includes("invalid login") ? "Email or password is incorrect." : m.includes("already registered") ? "An account with this email already exists. Try logging in."
  : m.includes("database error") ? "Could not create the account. Check your matric number, or contact your department administrator." : m.includes("rate limit") || m.includes("seconds") ? "Too many attempts. Please wait a moment and try again."
  : m.includes("fetch") || m.includes("network") ? "No internet connection. Check your network and try again." : m.includes("same password") ? "Choose a password different from your current one." : (e?.message || "Something went wrong. Please try again."); };
async function busy(btn, fn) { const t = btn.textContent; btn.disabled = true; btn.textContent = "Please wait..."; try { await fn(); } finally { btn.disabled = false; btn.textContent = t; } }
document.addEventListener("click", e => { const eye = e.target.closest("[data-eye]"); if (!eye) return; const i = _id(eye.dataset.eye), show = i.type === "password";
  i.type = show ? "text" : "password"; eye.innerHTML = show ? EYE_OFF : EYE; eye.setAttribute("aria-label", show ? "Hide password" : "Show password"); });
document.addEventListener("input", e => e.target.classList?.remove("is-invalid"));
