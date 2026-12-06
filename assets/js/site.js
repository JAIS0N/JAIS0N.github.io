/* Portfolio interactions. No dependencies. */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const data = JSON.parse($("#site-data").textContent);
  const root = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  };

  // ---------- small UI helpers ----------
  if (isMac) $$("[data-mod-key]").forEach((k) => (k.textContent = "⌘K"));

  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2200);
  }

  async function copy(text, done) {
    try {
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch {
      window.prompt("Copy this:", text);
    }
  }

  // ---------- theme ----------
  const themeBtn = $("#theme-toggle");
  function applyTheme(t, save) {
    root.dataset.theme = t;
    themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    if (save) store.set("theme", t);
  }
  applyTheme(root.dataset.theme || "light", false);
  const toggleTheme = () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
  themeBtn.addEventListener("click", toggleTheme);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!store.get("theme")) applyTheme(e.matches ? "dark" : "light", false);
  });

  // ---------- header: scrolled state, progress, active section ----------
  const header = $("#site-header");
  const bar = $("#progress-bar");
  let ticking = false;
  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 24);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    ticking = false;
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  const navLinks = new Map($$("[data-nav]").map((a) => [a.dataset.nav, a]));
  const navTargets = ["work", "experience", "projects", "open-source", "skills", "about", "contact"]
    .map((id) => document.getElementById(id)).filter(Boolean);
  const navFor = { "open-source": "projects", skills: "about" };
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = navFor[en.target.id] || en.target.id;
      navLinks.forEach((a, key) => a.classList.toggle("is-active", key === id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  navTargets.forEach((s) => spy.observe(s));
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) navLinks.forEach((a) => a.classList.remove("is-active"));
  }, { rootMargin: "-45% 0px -50% 0px" }).observe($("#top"));

  // ---------- hero trace ----------
  const trace = $("#trace");
  function playTrace() {
    if (reduceMotion) { trace.dataset.state = "done"; return; }
    trace.dataset.state = "idle";
    void trace.offsetWidth; // restart CSS animations
    trace.dataset.state = "play";
  }
  $("#trace-replay").addEventListener("click", playTrace);
  const traceObs = new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { playTrace(); traceObs.disconnect(); }
  }, { threshold: 0.35 });
  traceObs.observe(trace);

  // ---------- remote logos: fall back to initials if the image can't load ----------
  $$("img[data-remote-logo]").forEach((img) => {
    const ok = () => img.parentElement.classList.add("is-loaded");
    if (img.complete) { if (img.naturalWidth > 0) ok(); else img.remove(); }
    else {
      img.addEventListener("load", ok, { once: true });
      img.addEventListener("error", () => img.remove(), { once: true });
    }
  });

  // ---------- copy email ----------
  $$("[data-copy-email]").forEach((b) => b.addEventListener("click", () => copy(data.email, "Email address copied")));

  // ---------- generic filter bars ----------
  function setupFilters(bar, onChange) {
    const buttons = $$(".filter", bar);
    buttons.forEach((b) => b.addEventListener("click", () => {
      buttons.forEach((x) => { const on = x === b; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", String(on)); });
      onChange(b.dataset.filter);
    }));
  }

  // ---------- selected work ----------
  const caseList = $("#case-list");
  const caseItems = $$(".case", caseList);
  const moreBtn = $("#case-more");
  const caseEmpty = $("#case-empty");
  const caseCount = $("#case-count");
  let caseFilter = "all";

  function renderCases() {
    let shown = 0;
    caseItems.forEach((li) => {
      const match = caseFilter === "all" || li.dataset.tags.split(" ").includes(caseFilter);
      li.hidden = !match;
      if (match) shown++;
    });
    const collapsed = caseFilter === "all" && moreBtn.getAttribute("aria-expanded") !== "true";
    caseList.dataset.collapsed = String(collapsed);
    moreBtn.hidden = !collapsed;
    caseEmpty.hidden = shown > 0;
    caseCount.textContent = `${shown} ${shown === 1 ? "project" : "projects"} shown`;
  }
  setupFilters($('[data-filter-for="case-list"]'), (f) => { caseFilter = f; renderCases(); });
  moreBtn.addEventListener("click", () => { moreBtn.setAttribute("aria-expanded", "true"); renderCases(); });
  renderCases();

  // Drawer
  const drawer = $("#case-drawer");
  const drawerContent = $("#drawer-content");
  const caseOrder = data.cases.map((c) => c.id);
  let currentCase = null;
  let returnFocus = null;

  function openCase(id, { push = true } = {}) {
    const li = document.getElementById(`work-${id}`);
    if (!li) return;
    currentCase = id;
    if (li.hidden || caseList.dataset.collapsed === "true") {
      // make sure the row behind the drawer is visible, so focus can return to it
      if (li.hidden) $('[data-filter-for="case-list"] [data-filter="all"]').click();
      if (!li.classList.contains("case--featured")) { moreBtn.setAttribute("aria-expanded", "true"); renderCases(); }
    }
    drawerContent.innerHTML = "";
    drawerContent.appendChild($(".case-detail", li).cloneNode(true));
    drawerContent.scrollTop = 0;
    if (!drawer.open) {
      returnFocus = document.activeElement;
      drawer.showModal();
    }
    drawerContent.focus({ preventScroll: true });
    const hash = `#work/${id}`;
    if (push && location.hash !== hash) history.pushState({ case: id }, "", hash);
    document.title = `${data.cases.find((c) => c.id === id).title} | Jaison Felix Menezes`;
  }
  const baseTitle = document.title;
  let closingFromHistory = false;
  function closeDrawer({ fromHistory = false } = {}) {
    if (!drawer.open) return;
    closingFromHistory = fromHistory;
    drawer.close();
  }
  drawer.addEventListener("close", () => {
    document.title = baseTitle;
    if (!closingFromHistory && location.hash.startsWith("#work/")) history.pushState({}, "", "#work");
    closingFromHistory = false;
    const li = currentCase && document.getElementById(`work-${currentCase}`);
    const target = (returnFocus && document.contains(returnFocus) && returnFocus !== document.body) ? returnFocus : li && $("summary", li);
    if (target) target.focus({ preventScroll: true });
    currentCase = null;
  });
  drawer.addEventListener("click", (e) => { if (e.target === drawer) closeDrawer(); });
  $$("[data-close]", drawer).forEach((b) => b.addEventListener("click", () => closeDrawer()));
  function stepCase(dir) {
    const visible = caseOrder.filter((id) => !document.getElementById(`work-${id}`).hidden);
    const list = visible.includes(currentCase) ? visible : caseOrder;
    const i = list.indexOf(currentCase);
    openCase(list[(i + dir + list.length) % list.length], { push: false });
    history.replaceState({ case: currentCase }, "", `#work/${currentCase}`);
  }
  $$("[data-drawer-step]", drawer).forEach((b) => b.addEventListener("click", () => stepCase(Number(b.dataset.drawerStep))));
  $("[data-drawer-copy]", drawer).addEventListener("click", () =>
    copy(`${location.origin}${location.pathname}#work/${currentCase}`, "Link to this case study copied"));

  $$(".case__summary").forEach((s) => s.addEventListener("click", (e) => {
    e.preventDefault(); // use the drawer instead of inline <details>
    returnFocus = s;
    openCase(s.dataset.case);
  }));

  function routeFromHash() {
    const m = location.hash.match(/^#work\/([\w-]+)$/);
    if (m && document.getElementById(`work-${m[1]}`)) openCase(m[1], { push: false });
    else if (drawer.open) closeDrawer({ fromHistory: true });
  }
  window.addEventListener("popstate", routeFromHash);
  window.addEventListener("hashchange", routeFromHash);
  routeFromHash();
  // Links inside the page like href="#work/pfti"
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#work/"]');
    if (!a) return;
    e.preventDefault();
    if (drawer.open) drawer.close();
    returnFocus = a;
    openCase(a.getAttribute("href").slice(6));
  });

  // ---------- projects: filter + search ----------
  const projItems = $$("#project-list .project");
  const projSearch = $("#project-search");
  const projEmpty = $("#project-empty");
  let projFilter = "all";
  function renderProjects() {
    const q = projSearch.value.trim().toLowerCase();
    let shown = 0;
    projItems.forEach((li) => {
      const tagOk = projFilter === "all" || li.dataset.tags.split(" ").includes(projFilter);
      const qOk = !q || q.split(/\s+/).every((w) => li.dataset.search.includes(w));
      li.hidden = !(tagOk && qOk);
      if (!li.hidden) shown++;
    });
    projEmpty.hidden = shown > 0;
  }
  setupFilters($('[data-filter-for="project-list"]'), (f) => { projFilter = f; renderProjects(); });
  projSearch.addEventListener("input", renderProjects);

  // ---------- live GitHub stats ----------
  const LANG = { Python: "#3572A5", "Jupyter Notebook": "#DA5B0B", JavaScript: "#f1e05a", TypeScript: "#3178c6", Go: "#00ADD8", HTML: "#e34c26", Java: "#b07219", Scala: "#c22d40" };
  function ago(iso) {
    const d = (Date.now() - new Date(iso)) / 864e5;
    if (d < 1) return "today";
    if (d < 30) return `${Math.round(d)}d ago`;
    if (d < 365) return `${Math.round(d / 30)}mo ago`;
    return `${(d / 365).toFixed(1).replace(".0", "")}y ago`;
  }
  function paintStats(repos) {
    const byName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
    projItems.forEach((li) => {
      const r = byName.get(li.dataset.repo.toLowerCase());
      if (!r) return;
      const el = $("[data-stats]", li);
      const parts = [];
      if (r.language) parts.push(`<span><span class="lang-dot" style="background:${LANG[r.language] || "var(--muted)"}"></span>${r.language}</span>`);
      if (r.stargazers_count > 0) parts.push(`<span title="Stars"><svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11.5 2.3a.6.6 0 0 1 1 0l2.6 5.3 5.8.9a.6.6 0 0 1 .3 1l-4.2 4.1 1 5.8a.6.6 0 0 1-.8.6L12 17.3 6.8 20a.6.6 0 0 1-.8-.6l1-5.8L2.8 9.5a.6.6 0 0 1 .3-1l5.8-.9z"/></svg>${r.stargazers_count}<span class="sr-only"> stars</span></span>`);
      parts.push(`<span>Updated ${ago(r.pushed_at)}</span>`);
      el.innerHTML = parts.join("");
    });
  }
  (async () => {
    const KEY = "gh-repos-v1";
    try {
      const cached = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (cached && Date.now() - cached.t < 36e5) return paintStats(cached.repos);
    } catch { /* ignore */ }
    try {
      const res = await fetch(`https://api.github.com/users/${data.githubUser}/repos?per_page=100&sort=pushed`, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) return; // rate-limited or offline: cards still read fine without stats
      const repos = (await res.json()).map(({ name, language, stargazers_count, pushed_at }) => ({ name, language, stargazers_count, pushed_at }));
      try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), repos })); } catch { /* ignore */ }
      paintStats(repos);
    } catch { /* network unavailable */ }
  })();

  // ---------- command palette ----------
  const palette = $("#palette");
  const pInput = $("#palette-input");
  const pList = $("#palette-list");
  const pEmpty = $("#palette-empty");
  const go = (id) => () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    history.replaceState({}, "", id === "top" ? location.pathname : `#${id}`);
  };
  const ext = (url) => () => window.open(url, "_blank", "noopener");
  const commands = [
    { group: "Actions", label: "Copy email address", hint: data.email, run: () => copy(data.email, "Email address copied"), kw: "contact mail" },
    { group: "Actions", label: "Open résumé", hint: "PDF on Google Drive", run: ext(data.resume), kw: "resume cv download" },
    { group: "Actions", label: "Switch light or dark theme", hint: "t", run: toggleTheme, kw: "dark mode light mode theme" },
    { group: "Actions", label: "Replay the trace", hint: "Hero", run: () => { go("top")(); setTimeout(playTrace, 400); }, kw: "pfti animation" },
    { group: "Actions", label: "Print this page", hint: "Clean, ink-only layout", run: () => window.print(), kw: "pdf" },
    { group: "Actions", label: "Keyboard shortcuts", hint: "?", run: () => openShortcuts(), kw: "help keys" },
    ...data.sections.map(([id, label]) => ({ group: "Go to", label, hint: "Section", run: go(id), kw: id })),
    ...data.cases.map((c) => ({ group: "Case studies", label: c.title, hint: c.org, run: () => openCase(c.id), kw: c.keywords })),
    ...data.projects.map((p) => ({ group: "Projects on GitHub", label: p.name, hint: p.repo, run: ext(`${data.links.github}/${p.repo}`), kw: p.keywords })),
    { group: "Profiles", label: "GitHub", hint: "github.com/JAIS0N", run: ext(data.links.github), kw: "code" },
    { group: "Profiles", label: "LinkedIn", hint: "linkedin.com/in/jaisonmenezes", run: ext(data.links.linkedin), kw: "" },
    { group: "Profiles", label: "LeetCode", hint: "leetcode.com/u/menezesjaison", run: ext(data.links.leetcode), kw: "algorithms" },
  ];

  function score(cmd, q) {
    if (!q) return 1;
    const label = cmd.label.toLowerCase();
    const hay = `${label} ${cmd.hint} ${cmd.kw} ${cmd.group}`.toLowerCase();
    const words = q.split(/\s+/);
    const atWordStart = (w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(hay);
    if (!words.every(atWordStart)) return 0;
    let s = 1;
    if (label.startsWith(q)) s += 10;
    else if (label.includes(q)) s += 5;
    words.forEach((w) => { if (label.includes(w)) s += 2; });
    return s;
  }

  let results = [];
  let active = 0;
  function renderPalette() {
    const q = pInput.value.trim().toLowerCase();
    results = commands
      .map((c, i) => ({ c, s: score(c, q), i }))
      .filter((r) => r.s > 0)
      .sort((a, b) => (q ? b.s - a.s : 0) || a.i - b.i)
      .slice(0, q ? 12 : 40)
      .map((r) => r.c);
    active = 0;
    pList.innerHTML = "";
    let lastGroup = null;
    results.forEach((c, i) => {
      if (!q && c.group !== lastGroup) {
        const g = document.createElement("li");
        g.className = "palette__group";
        g.setAttribute("role", "presentation");
        g.textContent = c.group;
        pList.appendChild(g);
        lastGroup = c.group;
      }
      const li = document.createElement("li");
      li.className = "palette__item";
      li.id = `pal-${i}`;
      li.setAttribute("role", "option");
      li.innerHTML = `<span class="palette__label"></span><span class="palette__hint"></span>`;
      li.firstChild.textContent = c.label;
      li.lastChild.textContent = q ? c.group : c.hint;
      li.addEventListener("mousemove", () => setActive(i));
      li.addEventListener("click", () => runResult(i));
      pList.appendChild(li);
    });
    pEmpty.hidden = results.length > 0;
    setActive(0);
  }
  function setActive(i) {
    if (!results.length) { pInput.removeAttribute("aria-activedescendant"); return; }
    active = (i + results.length) % results.length;
    $$(".palette__item", pList).forEach((el, idx) => el.setAttribute("aria-selected", String(idx === active)));
    const el = $(`#pal-${active}`);
    pInput.setAttribute("aria-activedescendant", el.id);
    el.scrollIntoView({ block: "nearest" });
  }
  function runResult(i) {
    const c = results[i];
    if (!c) return;
    palette.close();
    setTimeout(c.run, 30);
  }
  function openPalette() {
    if (drawer.open) drawer.close();
    if (palette.open) return;
    pInput.value = "";
    renderPalette();
    palette.showModal();
    pInput.focus();
  }
  pInput.addEventListener("input", renderPalette);
  pInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Enter") { e.preventDefault(); runResult(active); }
  });
  palette.addEventListener("click", (e) => { if (e.target === palette) palette.close(); });
  $$("[data-open-palette]").forEach((b) => b.addEventListener("click", openPalette));

  // ---------- shortcuts ----------
  const shortcuts = $("#shortcuts");
  function openShortcuts() { if (!shortcuts.open) shortcuts.showModal(); }
  $$("[data-close]", shortcuts).forEach((b) => b.addEventListener("click", () => shortcuts.close()));
  shortcuts.addEventListener("click", (e) => { if (e.target === shortcuts) shortcuts.close(); });

  let gPending = 0;
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.open ? palette.close() : openPalette(); return; }
    if (drawer.open && !typing) {
      if (e.key === "ArrowRight") { e.preventDefault(); stepCase(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); stepCase(-1); }
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey || palette.open || shortcuts.open) return;
    if (e.key === "/") { e.preventDefault(); openPalette(); }
    else if (e.key === "?") { e.preventDefault(); openShortcuts(); }
    else if (e.key === "t") toggleTheme();
    else if (e.key === "g") { gPending = Date.now(); }
    else if (gPending && Date.now() - gPending < 1200) {
      const map = { w: "work", e: "experience", p: "projects", c: "contact", h: "top" };
      if (map[e.key]) go(map[e.key])();
      gPending = 0;
    }
  });
})();
