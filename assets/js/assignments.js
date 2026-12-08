// Assignment manager shared by the lecturer and admin dashboards. What each role can see or change is decided by Supabase RLS.
const Assignments = (() => {
  const FORMATS = [["image", "Picture (JPG, PNG, WEBP)"], ["docx", "Document (PDF, DOC, DOCX)"], ["typed", "Typed answer"]];
  const ATT = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "image/jpeg", "image/png", "image/webp"];
  const A = id => document.getElementById(id);
  const fmt = d => new Date(d).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const local = d => new Date(new Date(d) - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const badge = r => r.status === "draft" ? ["secondary", "Draft"] : new Date(r.deadline) > new Date() ? ["success", "Open"] : ["dark", "Closed"];
  const STAT = { graded: "success", submitted: "primary", missed: "danger", pending: "secondary" };
  let P, say, onLoad, courses = [], rows = [], editing = null, fm, rm;
  const code = id => courses.find(c => c.id === id)?.code || "Course";

  async function load() {
    const cq = P.role === "admin" ? db.from("courses").select("id,code,level").order("level").order("code") : db.from("course_lecturers").select("courses(id,code,level)").eq("lecturer_id", P.id);
    const [{ data: c, error: e1 }, { data: o, error: e2 }] = await Promise.all([cq, db.from("assignment_overview").select("*").order("deadline", { ascending: false })]);
    if (e1 || e2) { A("am-list").innerHTML = '<p class="text-danger mb-0">Could not load assignments. Check your connection and refresh.</p>'; return; }
    courses = P.role === "admin" ? c : (c || []).map(x => x.courses).filter(Boolean).sort((a, b) => a.level - b.level || a.code.localeCompare(b.code));
    rows = o || []; A("am-new").disabled = !courses.length; onLoad?.(rows);
    A("am-list").innerHTML = !courses.length ? '<p class="text-secondary mb-0">No courses are assigned to you yet. Ask an administrator to assign your courses.</p>'
      : rows.length ? rows.map(r => { const [cl, tx] = badge(r);
        return `<div class="asg-row"><div><strong>${esc(r.title)}</strong> <span class="text-secondary">${esc(code(r.course_id))}</span> <span class="badge text-bg-${cl}">${tx}</span>
        <div class="due">Due ${fmt(r.deadline)} · ${r.submission_count} of ${r.registered_students} submitted · ${r.graded_count} graded · ${r.max_marks} marks</div></div>
        <div class="d-flex flex-wrap gap-1 justify-content-end"><button class="btn btn-sm btn-outline-edu" data-a="review" data-id="${r.assignment_id}">Submissions</button><button class="btn btn-sm btn-outline-edu" data-a="edit" data-id="${r.assignment_id}">Edit</button>
        ${r.status === "draft" ? `<button class="btn btn-sm btn-edu" data-a="publish" data-id="${r.assignment_id}">Publish</button>` : ""}<button class="btn btn-sm btn-outline-danger" data-a="delete" data-id="${r.assignment_id}">Delete</button></div></div>`; }).join("")
      : '<p class="text-secondary mb-0">No assignments yet. Create one to get started.</p>';
  }
  async function openForm(id) {
    let a = { title: "", instructions: "", max_marks: 100, accepted_formats: ["image", "docx", "typed"], status: "draft", course_id: "", deadline: "" };
    if (id) { const { data, error } = await db.from("assignments").select("*").eq("id", id).single(); if (error) return say(nice(error)); a = data; }
    editing = id ? { ...a, assignment_id: id } : null;
    A("am-ftitle").textContent = id ? "Edit assignment" : "New assignment";
    A("am-course").innerHTML = '<option value="">Choose a course</option>' + courses.map(c => `<option value="${c.id}">${esc(c.code)} (${c.level} Level)</option>`).join("");
    A("am-course").value = a.course_id; A("am-title").value = a.title; A("am-ins").value = a.instructions || ""; A("am-max").value = a.max_marks; A("am-due").value = a.deadline ? local(a.deadline) : "";
    document.querySelectorAll(".am-fmt").forEach(x => x.checked = a.accepted_formats.includes(x.value)); A("am-files").value = ""; A("am-fmt-err").textContent = ""; A("am-ferr").textContent = "";
    document.querySelectorAll("#am-form .is-invalid").forEach(x => x.classList.remove("is-invalid"));
    A("am-draft").classList.toggle("d-none", a.status === "published"); A("am-pub").textContent = a.status === "published" ? "Save changes" : "Publish";
    await files(id); fm.show();
  }
  async function files(id) {
    const ul = A("am-existing"); ul.innerHTML = ""; if (!id) return;
    const { data } = await db.from("assignment_files").select("id,file_name,file_path").eq("assignment_id", id).order("created_at");
    ul.innerHTML = (data || []).map(f => `<li class="d-flex justify-content-between align-items-center border-bottom py-1"><span class="small">${esc(f.file_name)}</span><button class="btn btn-sm btn-outline-danger" data-rm="${f.id}" data-path="${esc(f.file_path)}">Remove</button></li>`).join("");
  }
  async function save(wantLive) {
    const published = editing?.status === "published", goingLive = wantLive && !published;
    const v = { course_id: A("am-course").value, title: A("am-title").value.trim(), instructions: A("am-ins").value.trim() || null, max_marks: +A("am-max").value, deadline: A("am-due").value ? new Date(A("am-due").value).toISOString() : null,
      accepted_formats: [...document.querySelectorAll(".am-fmt:checked")].map(x => x.value) };
    const picked = [...A("am-files").files], badFile = picked.find(f => f.size > 10485760 || !ATT.includes(f.type));
    const g = [ok("am-course", v.course_id ? "" : "Choose a course."), ok("am-title", v.title.length < 3 ? "Enter a title of at least 3 characters." : v.title.length > 200 ? "Keep the title under 200 characters." : ""),
      ok("am-due", !v.deadline ? "Set a deadline." : goingLive && new Date(v.deadline) <= new Date() ? "The deadline must be in the future to publish." : ""),
      ok("am-max", v.max_marks >= 1 && v.max_marks <= 1000 ? "" : "Enter marks between 1 and 1000.")];
    A("am-fmt-err").textContent = v.accepted_formats.length ? "" : "Choose at least one way students can submit.";
    A("am-ferr").textContent = badFile ? `${badFile.name}: attachments must be PDF, Office or image files up to 10 MB.` : "";
    if (g.includes(false) || !v.accepted_formats.length || badFile) return;
    const btn = wantLive ? A("am-pub") : A("am-draft");
    busy(btn, async () => {
      let id = editing?.assignment_id; const body = { ...v, status: published ? "published" : "draft" };
      const r = id ? await db.from("assignments").update(body).eq("id", id).select("id") : await db.from("assignments").insert(body).select("id");
      if (r.error) return say(nice(r.error)); if (!r.data?.length) return say("You do not have permission to change this assignment.");
      id ||= r.data[0].id; const failed = [];
      for (const f of picked) { const path = `${id}/${Date.now()}-${f.name.replace(/[^\w.-]/g, "_")}`;
        const u = await db.storage.from("assignment-files").upload(path, f, { contentType: f.type }); if (u.error) { failed.push(f.name); continue; }
        const row = await db.from("assignment_files").insert({ assignment_id: id, file_path: path, file_name: f.name, mime_type: f.type, size_bytes: f.size, uploaded_by: P.id });
        if (row.error) { await db.storage.from("assignment-files").remove([path]); failed.push(f.name); } }
      if (goingLive) { const p = await db.from("assignments").update({ status: "published" }).eq("id", id); if (p.error) { fm.hide(); load(); return say("Saved as a draft. Could not publish: " + nice(p.error)); } }
      fm.hide(); load();
      failed.length ? say("Saved, but these files did not upload: " + failed.join(", ")) : say(goingLive ? "Assignment published. Registered students have been notified." : published ? "Changes saved." : "Draft saved.", true);
    });
  }
  async function review(id) {
    const r = rows.find(x => x.assignment_id === id); A("am-rtitle").textContent = r.title + " · " + code(r.course_id); A("am-rmsg").className = "alert d-none";
    A("am-rbody").innerHTML = '<div class="course-row"><span class="skel" style="width:50%"></span><span class="skel" style="width:20%"></span></div>'.repeat(3); rm.show();
    const [{ data: st, error }, { data: subs }] = await Promise.all([db.from("assignment_submission_status").select("*").eq("assignment_id", id).order("full_name"), db.from("submissions").select("id,kind,typed_text,file_paths,submitted_at").eq("assignment_id", id)]);
    if (error) { A("am-rbody").innerHTML = '<p class="text-danger">Could not load submissions.</p>'; return; }
    const by = Object.fromEntries((subs || []).map(s => [s.id, s])), paths = (subs || []).flatMap(s => s.file_paths || []), url = {};
    if (paths.length) ((await db.storage.from("submissions").createSignedUrls(paths, 3600)).data || []).forEach(x => url[x.path] = x.signedUrl);
    const n = k => st.filter(x => x.status === k).length;
    A("am-rbody").innerHTML = `<p class="small text-secondary">${st.length} registered · ${n("submitted") + n("graded")} submitted · ${n("graded")} graded · ${n("missed")} missed</p>` + (st.map(x => { const s = by[x.submission_id];
      return `<div class="border-bottom pb-3 mb-3"><div class="d-flex justify-content-between"><div class="fw-semibold">${esc(x.full_name)} <span class="text-secondary fw-normal">${esc(x.matric_no)}</span></div><span id="st-${x.student_id}" class="badge text-bg-${STAT[x.status]}">${x.status[0].toUpperCase() + x.status.slice(1)}</span></div>
      ${s ? `<div class="due mb-2">Submitted ${fmt(s.submitted_at)}</div>${s.typed_text ? `<p class="mb-2" style="white-space:pre-wrap">${esc(s.typed_text)}</p>` : ""}${(s.file_paths || []).map(p => url[p] ? (/\.(jpe?g|png|webp)$/i.test(p) ? `<a href="${url[p]}" class="am-lb" data-gallery="g"><img src="${url[p]}" alt="Submitted picture" style="max-height:140px" class="rounded border me-2 mb-2"></a>` : `<a href="${url[p]}" target="_blank" rel="noopener" class="d-block mb-2">Open attached document</a>`) : "").join("")}
      <div class="d-flex gap-2"><input id="sc-${s.id}" type="number" min="0" max="${r.max_marks}" step="0.5" class="form-control" style="max-width:130px" placeholder="Score /${r.max_marks}" value="${x.score ?? ""}" aria-label="Score for ${esc(x.full_name)}"><input id="fb-${s.id}" class="form-control" placeholder="Feedback" value="${esc(x.feedback)}" aria-label="Feedback"><button class="btn btn-edu" data-grade="${s.id}" data-who="${x.student_id}" data-max="${r.max_marks}">Save</button></div>` : '<div class="due">No submission.</div>'}</div>`; }).join("") || '<p class="text-secondary">No students are registered for this course yet.</p>');
    if (window.GLightbox) { window.__lb?.destroy(); window.__lb = GLightbox({ selector: ".am-lb" }); }
  }
  async function grade(b) {
    const sid = b.dataset.grade, v = A("sc-" + sid).value, m = +b.dataset.max, box = A("am-rmsg");
    const show = (t, good) => { box.className = "alert " + (good ? "alert-success" : "alert-danger"); box.textContent = t; };
    if (v === "" || +v < 0 || +v > m) return show(`Enter a score from 0 to ${m}.`);
    busy(b, async () => { const { error } = await db.from("grades").upsert({ submission_id: sid, score: +v, feedback: A("fb-" + sid).value.trim() || null }, { onConflict: "submission_id" });
      if (error) return show(nice(error)); const t = A("st-" + b.dataset.who); t.className = "badge text-bg-success"; t.textContent = "Graded"; show("Grade saved.", true); load(); });
  }
  async function remove(id) {
    const r = rows.find(x => x.assignment_id === id); if (!confirm(`Delete "${r.title}"? This cannot be undone.`)) return;
    const { data: f } = await db.from("assignment_files").select("file_path").eq("assignment_id", id);
    const { data, error } = await db.from("assignments").delete().eq("id", id).select("id");
    if (error) return say(nice(error)); if (!data?.length) return say("This assignment has submissions, so only an administrator can delete it.");
    if (f?.length) await db.storage.from("assignment-files").remove(f.map(x => x.file_path)); say("Assignment deleted.", true); load();
  }
  async function publish(id) {
    const r = rows.find(x => x.assignment_id === id); if (new Date(r.deadline) <= new Date()) return say("The deadline has passed. Edit the assignment and set a future deadline first.");
    const { error } = await db.from("assignments").update({ status: "published" }).eq("id", id); error ? say(nice(error)) : (say("Assignment published. Registered students have been notified.", true), load());
  }
  function mount(el, o) {
    P = o.profile; say = o.say; onLoad = o.onLoad;
    el.innerHTML = '<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="h5 mb-0">Assignments</h2><button id="am-new" class="btn btn-edu btn-sm" disabled>New assignment</button></div><div id="am-list">' + '<div class="course-row"><span class="skel" style="width:55%"></span><span class="skel" style="width:18%"></span></div>'.repeat(3) + "</div>";
    if (!A("am-form")) document.body.insertAdjacentHTML("beforeend", `<div class="modal fade" id="am-form" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><h3 class="modal-title h5" id="am-ftitle"></h3><button class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
      <div class="modal-body"><div class="fld mb-2"><label class="form-label" for="am-course">Course</label><select id="am-course" class="form-select"></select><div class="invalid-feedback"></div></div>${fld("am-title", "Title")}
      <div class="fld mb-2"><label class="form-label" for="am-ins">Instructions</label><textarea id="am-ins" rows="5" maxlength="10000" class="form-control"></textarea><div class="invalid-feedback"></div></div>
      <div class="row g-2"><div class="col-8"><div class="fld mb-2"><label class="form-label" for="am-due">Deadline</label><input id="am-due" type="datetime-local" class="form-control"><div class="invalid-feedback"></div></div></div><div class="col-4"><div class="fld mb-2"><label class="form-label" for="am-max">Marks</label><input id="am-max" type="number" min="1" max="1000" class="form-control"><div class="invalid-feedback"></div></div></div></div>
      <fieldset class="mb-2"><legend class="form-label fs-6">Students can submit</legend>${FORMATS.map(f => `<div class="form-check"><input class="form-check-input am-fmt" type="checkbox" id="am-f-${f[0]}" value="${f[0]}"><label class="form-check-label" for="am-f-${f[0]}">${f[1]}</label></div>`).join("")}<div id="am-fmt-err" class="text-danger small"></div></fieldset>
      <label class="form-label" for="am-files">Attachments (optional)</label><input id="am-files" type="file" multiple class="form-control" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"><div class="form-text">PDF, Office or image files, up to 10 MB each. Students download them from the assignment.</div><div id="am-ferr" class="text-danger small"></div><ul id="am-existing" class="list-unstyled mt-2 mb-0"></ul></div>
      <div class="modal-footer"><button id="am-draft" class="btn btn-outline-secondary">Save draft</button><button id="am-pub" class="btn btn-edu">Publish</button></div></div></div></div>
      <div class="modal fade" id="am-rev" tabindex="-1"><div class="modal-dialog modal-lg modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><h3 class="modal-title h5" id="am-rtitle"></h3><button class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body"><div id="am-rmsg" class="alert d-none" role="alert"></div><div id="am-rbody"></div></div></div></div></div>`);
    fm = new bootstrap.Modal(A("am-form")); rm = new bootstrap.Modal(A("am-rev"));
    A("am-new").onclick = () => openForm(null); A("am-draft").onclick = () => save(false); A("am-pub").onclick = () => save(true);
    el.onclick = e => { const b = e.target.closest("[data-a]"); if (!b) return; ({ review, edit: openForm, publish, delete: remove })[b.dataset.a](b.dataset.id); };
    A("am-form").onclick = async e => { const b = e.target.closest("[data-rm]"); if (!b) return; const s = await db.storage.from("assignment-files").remove([b.dataset.path]); if (s.error) return say(nice(s.error));
      const d = await db.from("assignment_files").delete().eq("id", b.dataset.rm); d.error ? say(nice(d.error)) : files(editing.assignment_id); };
    A("am-rev").onclick = e => { const b = e.target.closest("[data-grade]"); if (b) grade(b); };
    load();
  }
  return { mount, reload: load };
})();
