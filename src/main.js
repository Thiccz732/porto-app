const { invoke } = window.__TAURI__.core;

const state = {
  data: {
    nama: "",
    role: "",
    bio: "",
    github: "",
    proyek: [],
  },
  view: { type: "profile" },
  dirty: false,
  busy: false,
};

function setStatus(message, type = "info") {
  const dot = document.querySelector("#status-dot");
  const text = document.querySelector("#status-text");
  dot.className = `status-dot ${type}`;
  text.textContent = message;
}

function setDirty(isDirty) {
  state.dirty = isDirty;
  const dot = document.querySelector("#dirty-dot");
  if (dot) dot.hidden = !isDirty;
}

function setBusy(isBusy) {
  state.busy = isBusy;
  document.querySelector("#btn-save").disabled = isBusy;
  document.querySelector("#btn-build").disabled = isBusy;
  document.querySelector("#btn-reload").disabled = isBusy;
}

function parseTags(rawText) {
  return rawText
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

function makeIconButton(title, pathD, onClick, disabled = false) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-icon";
  btn.title = title;
  btn.setAttribute("aria-label", title);
  btn.disabled = disabled;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.5");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pathD);
  svg.appendChild(path);

  btn.appendChild(svg);
  btn.addEventListener("click", onClick);
  return btn;
}

function makeField(labelText, control, hintText = "") {
  const label = document.createElement("label");
  label.className = "field";

  const span = document.createElement("span");
  span.className = "field-label";
  span.textContent = labelText;

  label.append(span, control);

  if (hintText) {
    const hint = document.createElement("span");
    hint.className = "field-hint";
    hint.textContent = hintText;
    label.appendChild(hint);
  }

  return label;
}

function makeInput({ type = "text", value = "", placeholder = "", mono = false, id = "" }) {
  const el = document.createElement("input");
  el.type = type;
  el.className = mono ? "input mono" : "input";
  el.value = value;
  el.placeholder = placeholder;
  if (id) el.id = id;
  return el;
}

function makeTextarea({ value = "", placeholder = "", rows = 4, id = "" }) {
  const el = document.createElement("textarea");
  el.className = "textarea";
  el.rows = rows;
  el.value = value;
  el.placeholder = placeholder;
  if (id) el.id = id;
  return el;
}

function renderTagPreview(container, tags) {
  container.innerHTML = "";
  tags.forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = "tag-chip";
    chip.textContent = tag;
    container.appendChild(chip);
  });
}

function renderSidebar() {
  const profileBtn = document.querySelector("#nav-profile");
  profileBtn.classList.toggle("active", state.view.type === "profile");

  const profileSub = document.querySelector("#profile-sub");
  profileSub.textContent = state.data.nama.trim() || "Data utama";

  const countEl = document.querySelector("#project-count");
  countEl.textContent = String(state.data.proyek.length);

  const listEl = document.querySelector("#project-nav-list");
  listEl.innerHTML = "";

  if (state.data.proyek.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-nav";
    empty.textContent = "Belum ada proyek.";
    listEl.appendChild(empty);
    return;
  }

  state.data.proyek.forEach((item, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-item";
    if (state.view.type === "project" && state.view.index === index) {
      btn.classList.add("active");
    }

    const textWrap = document.createElement("span");
    textWrap.className = "nav-item-text";

    const title = document.createElement("span");
    title.className = "nav-item-title";
    title.dataset.projectTitle = String(index);
    title.textContent = item.judul.trim() || "Tanpa judul";

    textWrap.appendChild(title);

    const year = document.createElement("span");
    year.className = "nav-year";
    year.dataset.projectYear = String(index);
    year.textContent = item.tahun.trim();

    btn.append(textWrap, year);
    btn.addEventListener("click", () => {
      state.view = { type: "project", index };
      renderSidebar();
      renderEditor();
    });

    listEl.appendChild(btn);
  });
}

function markEdited() {
  if (!state.dirty) {
    setDirty(true);
    setStatus("Perubahan belum disimpan", "warn");
  }
}

function renderProfileEditor(root) {
  const head = document.createElement("div");
  head.className = "editor-head";

  const headLeft = document.createElement("div");
  const kicker = document.createElement("div");
  kicker.className = "editor-kicker";
  kicker.textContent = "UMUM";

  const title = document.createElement("h1");
  title.className = "editor-title";
  title.textContent = "Profil";

  headLeft.append(kicker, title);
  head.appendChild(headLeft);

  const form = document.createElement("div");
  form.className = "form-stack";

  const row = document.createElement("div");
  row.className = "form-row even";

  const namaInput = makeInput({
    id: "field-nama",
    value: state.data.nama,
    placeholder: "Nama lengkap atau panggilan",
  });
  namaInput.addEventListener("input", () => {
    state.data.nama = namaInput.value;
    document.querySelector("#profile-sub").textContent = namaInput.value.trim() || "Data utama";
    markEdited();
  });

  const roleInput = makeInput({
    id: "field-role",
    value: state.data.role,
    placeholder: "Game Programmer & 3D Artist",
  });
  roleInput.addEventListener("input", () => {
    state.data.role = roleInput.value;
    markEdited();
  });

  row.append(makeField("Nama", namaInput), makeField("Role", roleInput));

  const bioInput = makeTextarea({
    id: "field-bio",
    rows: 4,
    value: state.data.bio,
    placeholder: "Ringkasan singkat tentang kamu dan fokus kerjamu.",
  });
  bioInput.addEventListener("input", () => {
    state.data.bio = bioInput.value;
    markEdited();
  });

  const githubInput = makeInput({
    id: "field-github",
    type: "url",
    mono: true,
    value: state.data.github,
    placeholder: "https://github.com/username",
  });
  githubInput.addEventListener("input", () => {
    state.data.github = githubInput.value;
    markEdited();
  });

  form.append(
    row,
    makeField("Bio", bioInput),
    makeField("GitHub", githubInput)
  );

  root.append(head, form);
}

function moveProject(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= state.data.proyek.length) return;
  const [item] = state.data.proyek.splice(index, 1);
  state.data.proyek.splice(target, 0, item);
  state.view = { type: "project", index: target };
  setDirty(true);
  renderSidebar();
  renderEditor();
  setStatus("Urutan proyek diubah (belum disimpan)", "warn");
}

function deleteProject(index) {
  const name = state.data.proyek[index]?.judul.trim() || `Proyek #${index + 1}`;
  if (!window.confirm(`Hapus "${name}" dari daftar proyek?`)) return;

  state.data.proyek.splice(index, 1);
  if (state.data.proyek.length === 0) {
    state.view = { type: "profile" };
  } else {
    state.view = { type: "project", index: Math.min(index, state.data.proyek.length - 1) };
  }

  setDirty(true);
  renderSidebar();
  renderEditor();
  setStatus(`"${name}" dihapus (belum disimpan)`, "warn");
}

function renderProjectEditor(root, index) {
  const item = state.data.proyek[index];
  if (!item) {
    state.view = { type: "profile" };
    renderSidebar();
    renderProfileEditor(root);
    return;
  }

  const head = document.createElement("div");
  head.className = "editor-head";

  const headLeft = document.createElement("div");
  const kicker = document.createElement("div");
  kicker.className = "editor-kicker";
  const num = String(index + 1).padStart(2, "0");
  const total = String(state.data.proyek.length).padStart(2, "0");
  kicker.textContent = `PROYEK ${num} / ${total}`;

  const title = document.createElement("h1");
  title.className = "editor-title";
  title.id = "editor-title";
  title.textContent = item.judul.trim() || "Tanpa judul";

  headLeft.append(kicker, title);

  const tools = document.createElement("div");
  tools.className = "editor-tools";

  const btnUp = makeIconButton(
    "Geser ke atas",
    "M8 12.5V3.5M4.5 7 8 3.5 11.5 7",
    () => moveProject(index, -1),
    index === 0
  );
  const btnDown = makeIconButton(
    "Geser ke bawah",
    "M8 3.5v9M4.5 9 8 12.5 11.5 9",
    () => moveProject(index, 1),
    index === state.data.proyek.length - 1
  );

  const divider = document.createElement("span");
  divider.className = "tool-divider";

  const btnDelete = document.createElement("button");
  btnDelete.type = "button";
  btnDelete.className = "btn btn-danger-ghost";
  btnDelete.textContent = "Hapus";
  btnDelete.addEventListener("click", () => deleteProject(index));

  tools.append(btnUp, btnDown, divider, btnDelete);
  head.append(headLeft, tools);

  const form = document.createElement("div");
  form.className = "form-stack";

  const rowTop = document.createElement("div");
  rowTop.className = "form-row";

  const judulInput = makeInput({
    id: "field-judul",
    value: item.judul,
    placeholder: "Nama proyek",
  });
  judulInput.addEventListener("input", () => {
    item.judul = judulInput.value;
    const display = judulInput.value.trim() || "Tanpa judul";
    title.textContent = display;
    const navTitle = document.querySelector(`[data-project-title="${index}"]`);
    if (navTitle) navTitle.textContent = display;
    markEdited();
  });

  const tahunInput = makeInput({
    id: "field-tahun",
    mono: true,
    value: item.tahun,
    placeholder: "2026",
  });
  tahunInput.addEventListener("input", () => {
    item.tahun = tahunInput.value;
    const navYear = document.querySelector(`[data-project-year="${index}"]`);
    if (navYear) navYear.textContent = tahunInput.value.trim();
    markEdited();
  });

  rowTop.append(makeField("Judul", judulInput), makeField("Tahun", tahunInput));

  const descInput = makeTextarea({
    id: "field-deskripsi",
    rows: 4,
    value: item.deskripsi,
    placeholder: "Jelaskan singkat apa proyeknya dan peranmu di dalamnya.",
  });
  descInput.addEventListener("input", () => {
    item.deskripsi = descInput.value;
    markEdited();
  });

  const tagWrap = document.createElement("div");
  const tagPreview = document.createElement("div");
  tagPreview.className = "tag-preview";
  renderTagPreview(tagPreview, item.tag);

  const tagInput = makeInput({
    id: "field-tag",
    value: item.tag.join(", "),
    placeholder: "Unity, C#, 3D",
  });
  tagInput.addEventListener("input", () => {
    item.tag = parseTags(tagInput.value);
    renderTagPreview(tagPreview, item.tag);
    markEdited();
  });

  const tagField = makeField("Tag", tagInput, "Pisahkan dengan koma");
  tagWrap.append(tagField, tagPreview);

  const linkInput = makeInput({
    id: "field-link",
    type: "url",
    mono: true,
    value: item.link,
    placeholder: "https://github.com/...",
  });
  linkInput.addEventListener("input", () => {
    item.link = linkInput.value;
    markEdited();
  });

  form.append(
    rowTop,
    makeField("Deskripsi", descInput),
    tagWrap,
    makeField("Link", linkInput)
  );

  root.append(head, form);
}

function renderEditor() {
  const root = document.querySelector("#editor-content");
  root.innerHTML = "";

  if (state.view.type === "project") {
    renderProjectEditor(root, state.view.index);
  } else {
    renderProfileEditor(root);
  }
}

async function loadPortfolio(confirmDiscard = false) {
  if (state.busy) return;
  if (confirmDiscard && state.dirty) {
    const ok = window.confirm("Ada perubahan belum disimpan. Buang perubahan dan muat ulang?");
    if (!ok) return;
  }

  setBusy(true);
  setStatus("Memuat workspace/portfolio.json...", "info");
  try {
    const data = await invoke("load_portfolio");
    state.data = {
      nama: data?.nama ?? "",
      role: data?.role ?? "",
      bio: data?.bio ?? "",
      github: data?.github ?? "",
      proyek: Array.isArray(data?.proyek)
        ? data.proyek.map((p) => ({
            judul: p?.judul ?? "",
            tahun: p?.tahun ?? "",
            deskripsi: p?.deskripsi ?? "",
            tag: Array.isArray(p?.tag) ? p.tag : [],
            link: p?.link ?? "",
          }))
        : [],
    };

    if (state.view.type === "project" && state.view.index >= state.data.proyek.length) {
      state.view =
        state.data.proyek.length > 0
          ? { type: "project", index: state.data.proyek.length - 1 }
          : { type: "profile" };
    }

    setDirty(false);
    renderSidebar();
    renderEditor();
    setStatus("Dimuat dari workspace/portfolio.json", "success");
  } catch (err) {
    setStatus(`Gagal memuat data: ${err}`, "error");
  } finally {
    setBusy(false);
  }
}

async function saveOnly() {
  if (state.busy) return;
  setBusy(true);
  setStatus("Menyimpan portfolio.json...", "info");
  try {
    await invoke("save_portfolio", { data: state.data });
    setDirty(false);
    setStatus("Tersimpan ke workspace/portfolio.json", "success");
  } catch (err) {
    setStatus(`Gagal menyimpan: ${err}`, "error");
  } finally {
    setBusy(false);
  }
}

async function saveAndBuild() {
  if (state.busy) return;
  setBusy(true);
  setStatus("Menyimpan & merakit HTML...", "info");
  try {
    await invoke("save_portfolio", { data: state.data });
    setDirty(false);
    const outputPath = await invoke("generate_site");
    setStatus(`Build selesai → ${outputPath}`, "success");
  } catch (err) {
    setStatus(`Build gagal: ${err}`, "error");
  } finally {
    setBusy(false);
  }
}

async function openPreview() {
  try {
    await invoke("open_preview");
  } catch (err) {
    setStatus(`${err}`, "error");
  }
}

async function openDistFolder() {
  try {
    await invoke("open_dist_folder");
  } catch (err) {
    setStatus(`${err}`, "error");
  }
}

function addProject() {
  state.data.proyek.push({
    judul: "",
    tahun: String(new Date().getFullYear()),
    deskripsi: "",
    tag: [],
    link: "",
  });
  state.view = { type: "project", index: state.data.proyek.length - 1 };
  setDirty(true);
  renderSidebar();
  renderEditor();
  setStatus("Proyek baru ditambahkan (belum disimpan)", "warn");
  document.querySelector("#field-judul")?.focus();
}

window.addEventListener("DOMContentLoaded", () => {
  document.querySelector("#nav-profile").addEventListener("click", () => {
    state.view = { type: "profile" };
    renderSidebar();
    renderEditor();
  });

  document.querySelector("#btn-add-project").addEventListener("click", addProject);
  document.querySelector("#btn-reload").addEventListener("click", () => loadPortfolio(true));
  document.querySelector("#btn-save").addEventListener("click", saveOnly);
  document.querySelector("#btn-build").addEventListener("click", saveAndBuild);
  document.querySelector("#btn-preview").addEventListener("click", openPreview);
  document.querySelector("#btn-folder").addEventListener("click", openDistFolder);

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveOnly();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      saveAndBuild();
    }
  });

  loadPortfolio(false);
});