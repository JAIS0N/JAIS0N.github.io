// Builds index.html from content.json.
// Usage (from the repo root):  node tools/build.mjs
// No dependencies. Edit content.json, run this, commit both files.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ICONS } from "./icons.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const C = JSON.parse(readFileSync(join(root, "content.json"), "utf8"));
const VERSION = Date.now().toString(36);
const LOGOS = JSON.parse(readFileSync(join(root, "tools/logo-map.json"), "utf8"));

// ---------- helpers ----------
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const icon = (name, cls = "icon") => {
  const i = ICONS[name];
  if (!i) throw new Error(`Unknown icon: ${name}`);
  const paint = i.stroke
    ? 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
    : 'fill="currentColor"';
  return `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" ${paint} aria-hidden="true" focusable="false">${i.body}</svg>`;
};

// Logos: local file in assets/logos (svg, png, webp) wins; then a remote URL, with a simple icon shown until it loads or if it fails.
const logoFile = (key) => ["svg", "png", "webp"].map((x) => `assets/logos/${key}.${x}`).find((f) => existsSync(join(root, f)));
const logoKey = (name) => LOGOS.names[name] || null;
const logo = (key, size = "md") => {
  if (!key) return "";
  const file = logoFile(key);
  if (file) return `<span class="logo logo--${size}" aria-hidden="true"><img src="${file}" alt="" loading="lazy" decoding="async"></span>`;
  const r = LOGOS.remote[key];
  if (r)
    return `<span class="logo logo--${size} logo--remote" aria-hidden="true"><img class="logo__fallback" src="${logoFile(r.fallback)}" alt="" loading="lazy" decoding="async"><img class="logo__remote" src="${esc(r.url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-remote-logo></span>`;
  return "";
};
const logoFor = (name, size) => logo(logoKey(name), size);
const stackList = (items, cls = "stack") =>
  `<ul class="${cls}" aria-label="Stack">${items.map((s) => `<li>${logoFor(s, "xs")}${esc(s)}</li>`).join("")}</ul>`;

const ext = (href, inner, cls = "", label = "") =>
  `<a href="${esc(href)}" class="${cls}" target="_blank" rel="noopener"${label ? ` aria-label="${esc(label)}"` : ""}>${inner}</a>`;

const tagLabel = (list, id) => (list.find((t) => t.id === id) || {}).label || id;
const caseById = Object.fromEntries(C.caseStudies.map((c) => [c.id, c]));
const P = C.person;

// ---------- sections ----------
const nav = [
  ["work", "Work"],
  ["experience", "Experience"],
  ["projects", "Projects"],
  ["about", "About"],
  ["contact", "Contact"],
];

const header = `
<header class="site-header" id="site-header">
  <div class="wrap site-header__inner">
    <a href="#top" class="brand" aria-label="${esc(P.name)}, back to top">
      <span class="brand__mark" aria-hidden="true"></span>
      <span class="brand__name">${esc(P.name)}</span>
    </a>
    <nav aria-label="Sections">
      <ul class="nav" id="nav">
        ${nav.map(([id, label]) => `<li><a href="#${id}" data-nav="${id}">${label}</a></li>`).join("")}
      </ul>
    </nav>
    <div class="header-actions">
      <button class="kbd-btn" type="button" data-open-palette aria-label="Search the site and run commands">
        ${icon("search")}<span class="kbd-btn__text">Search</span><kbd class="kbd-btn__kbd" data-mod-key>Ctrl K</kbd>
      </button>
      <button class="icon-btn" type="button" id="theme-toggle" aria-label="Switch to dark theme">
        <span class="theme-icon theme-icon--moon">${icon("moon")}</span>
        <span class="theme-icon theme-icon--sun">${icon("sun")}</span>
      </button>
    </div>
  </div>
  <div class="progress" aria-hidden="true"><span id="progress-bar"></span></div>
</header>`;

const traceRows = C.trace.rows
  .map(
    (r, i) => `
      <li class="span span--${r.status}" style="--start:${r.start};--dur:${r.dur};--i:${i}">
        <span class="span__agent">${esc(r.agent)}</span>
        <span class="span__track">
          <span class="span__bar"></span>
        </span>
        <span class="span__call">${esc(r.call)}</span>
        <span class="span__note">${esc(r.note)}</span>
      </li>`
  )
  .join("");

const hero = `
<section class="hero wrap" id="top" aria-labelledby="hero-title">
  <div class="hero__text">
    <p class="hero__name">${esc(P.name)}</p>
    <h1 id="hero-title" class="hero__headline">${esc(C.hero.headline)}</h1>
    <p class="hero__intro">${esc(C.hero.intro)}</p>
    <div class="hero__actions">
      ${ext(P.resume, `${icon("file-text")}<span>Résumé</span>`, "btn btn--primary")}
      <button class="btn" type="button" data-copy-email>${icon("mail")}<span>${esc(P.email)}</span></button>
    </div>
    <ul class="hero__links" aria-label="Profiles">
      <li>${ext(P.links.github, `${icon("github")}<span>GitHub</span>`, "text-link")}</li>
      <li>${ext(P.links.linkedin, `${icon("linkedin")}<span>LinkedIn</span>`, "text-link")}</li>
      <li>${ext(P.links.leetcode, `${icon("leetcode")}<span>LeetCode</span>`, "text-link")}</li>
    </ul>
    <p class="status"><span class="status__dot" aria-hidden="true"></span>${esc(C.hero.availability)}</p>
  </div>

  <figure class="trace" id="trace" aria-labelledby="trace-title" data-state="idle">
    <div class="trace__head">
      <p class="trace__title" id="trace-title">${esc(C.trace.title)}</p>
      <button class="trace__replay" type="button" id="trace-replay" aria-label="Replay the trace">${icon("rotate-ccw")}<span>Replay</span></button>
    </div>
    <div class="trace__axis" aria-hidden="true"><span>0 ms</span><span>tool calls over time</span></div>
    <ol class="trace__spans">${traceRows}
    </ol>
    <figcaption class="trace__caption">
      <p>${esc(C.trace.caption)}</p>
      <p class="trace__result"><strong>${esc(C.trace.result)}</strong> <a href="#work/pfti" class="text-link">Read the case study</a></p>
    </figcaption>
  </figure>

  <div class="orgs">
    <p class="orgs__label">Where I've worked</p>
    <ul class="orgs__list">
      ${[...new Map(C.experience.map((e) => [logoKey(e.org), e])).values()]
        .map((e) => `<li>${logoFor(e.org, "md")}<span>${esc(e.orgShort || e.org)}</span></li>`)
        .join("")}
    </ul>
  </div>
</section>`;

const caseDetail = (c) => `
  <div class="case-detail">
    <p class="case-detail__meta">${logoFor(c.org, "sm")}<span>${esc(c.org)}, ${esc(c.when)}</span></p>
    <h3 class="case-detail__title">${esc(c.title)}</h3>
    <p class="case-detail__metric"><strong>${esc(c.metric.value)}</strong> <span>${esc(c.metric.label)}</span></p>
    <h4>The problem</h4>
    <p>${esc(c.problem)}</p>
    <h4>What I built</h4>
    <ul>${c.built.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
    <h4>Results</h4>
    <ul>${c.results.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
    ${c.note ? `<p class="case-detail__note">${esc(c.note)}</p>` : ""}
    ${stackList(c.stack)}
  </div>`;

const caseRow = (c) => `
  <li class="case${c.featured ? " case--featured" : ""}" id="work-${esc(c.id)}" data-tags="${esc(c.tags.join(" "))}">
    <details class="case__details">
      <summary class="case__summary" data-case="${esc(c.id)}">
        <span class="case__org">${logoFor(c.org, "md")}<span class="case__orgtext"><span class="case__orgname">${esc(c.org)}</span><span class="case__when">${esc(c.when)}</span></span></span>
        <span class="case__body">
          <span class="case__title">${esc(c.title)}</span>
          <span class="case__text">${esc(c.summary)}</span>
        </span>
        <span class="case__metric"><span class="case__value">${esc(c.metric.value)}</span><span class="case__label">${esc(c.metric.label)}</span></span>
      </summary>
      ${caseDetail(c)}
    </details>
  </li>`;

const filterBar = (name, tags, controls) => `
  <div class="filters" role="group" aria-label="Filter ${name}" data-filter-for="${controls}">
    <button type="button" class="filter is-active" data-filter="all" aria-pressed="true">All</button>
    ${tags.map((t) => `<button type="button" class="filter" data-filter="${t.id}" aria-pressed="false">${esc(t.label)}</button>`).join("")}
  </div>`;

const featuredCount = C.caseStudies.filter((c) => c.featured).length;
const work = `
<section class="section wrap" id="work" aria-labelledby="work-title">
  <div class="section__head">
    <h2 id="work-title">Selected work</h2>
    <p class="section__lede">The problems behind the bullet points. Open any one for the design, the trade-offs and the results.</p>
  </div>
  ${filterBar("selected work", C.caseTags, "case-list")}
  <ol class="cases" id="case-list" data-collapsed="true">
    ${C.caseStudies.map(caseRow).join("")}
  </ol>
  <p class="empty" id="case-empty" hidden>Nothing in this category yet. Choose All to see every project.</p>
  <button type="button" class="btn btn--quiet more-btn" id="case-more" aria-controls="case-list" aria-expanded="false">
    Show ${C.caseStudies.length - featuredCount} more
  </button>
  <p class="sr-only" aria-live="polite" id="case-count"></p>
</section>`;

const exp = `
<section class="section wrap" id="experience" aria-labelledby="exp-title">
  <div class="section__head">
    <h2 id="exp-title">Experience</h2>
    <p class="section__lede">Six years across research, big tech, insurance and consulting.</p>
  </div>
  <ol class="timeline">
    ${C.experience
      .map(
        (e) => `
    <li class="role">
      <p class="role__when"><time>${esc(e.start)}</time> – <time>${esc(e.end)}</time></p>
      <div class="role__body">
        <div class="role__head">
          ${logoFor(e.org, "lg")}
          <div>
            <h3 class="role__title">${esc(e.role)}</h3>
            <p class="role__org">${esc(e.org)}, ${esc(e.place)}</p>
          </div>
        </div>
        <p class="role__summary">${esc(e.summary)}</p>
        <ul class="role__list">${e.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
        ${
          e.cases.length
            ? `<p class="role__cases"><span>Case studies:</span> ${e.cases
                .map((id) => `<a href="#work/${id}" class="chip-link">${esc(caseById[id].short || caseById[id].title)}</a>`)
                .join(" ")}</p>`
            : ""
        }
      </div>
    </li>`
      )
      .join("")}
  </ol>
</section>`;

const projectCard = (p) => `
  <li class="project" data-tags="${esc(p.tags.join(" "))}" data-repo="${esc(p.repo)}" data-search="${esc(
  [p.name, p.repo, p.description, ...p.stack].join(" ").toLowerCase()
)}">
    <div class="project__top">
      <p class="project__repo">${esc(p.repo)}</p>
      <span class="project__logos">${[...new Set(p.stack.map(logoKey).filter(Boolean))].slice(0, 3).map((k) => logo(k, "sm")).join("")}</span>
    </div>
    <h3 class="project__name">${ext(`${P.links.github}/${p.repo}`, esc(p.name), "project__link")}</h3>
    <p class="project__desc">${esc(p.description)}</p>
    ${stackList(p.stack, "stack stack--small")}
    <p class="project__foot">
      <span class="project__stats" data-stats></span>
      ${p.demo ? ext(p.demo, `Live demo ${icon("arrow-up-right", "icon icon--sm")}`, "text-link") : ""}
    </p>
  </li>`;

const projects = `
<section class="section wrap" id="projects" aria-labelledby="proj-title">
  <div class="section__head">
    <h2 id="proj-title">Projects</h2>
    <p class="section__lede">Things I've built on my own time. Stars and update dates come live from GitHub.</p>
  </div>
  <div class="toolbar">
    ${filterBar("projects", C.projectTags, "project-list")}
    <label class="search">
      ${icon("search")}
      <span class="sr-only">Search projects</span>
      <input type="search" id="project-search" placeholder="Search projects" autocomplete="off">
    </label>
  </div>
  <ul class="projects" id="project-list">
    ${C.projects.map(projectCard).join("")}
  </ul>
  <p class="empty" id="project-empty" hidden>No projects match that search. Try a tool name like “FastAPI” or clear the filter.</p>
  <p class="more-repos">${ext(`${P.links.github}?tab=repositories`, `See every repository on GitHub ${icon("arrow-up-right", "icon icon--sm")}`, "text-link")}</p>
</section>`;

const oss = `
<section class="section wrap" id="open-source" aria-labelledby="oss-title">
  <div class="section__head">
    <h2 id="oss-title">Open source</h2>
    <p class="section__lede">Bugs and documentation drift I've found and reported upstream.</p>
  </div>
  <ul class="oss">
    ${C.openSource
      .map(
        (o) => `
    <li class="oss__item">
      <p class="oss__project">${logoFor(o.project, "sm")}<span>${esc(o.project)}</span></p>
      <h3 class="oss__title">${esc(o.title)}</h3>
      <p class="oss__body">${esc(o.body)}</p>
      ${ext(o.url, `${esc(o.label)} ${icon("arrow-up-right", "icon icon--sm")}`, "text-link")}
    </li>`
      )
      .join("")}
  </ul>
</section>`;

const skills = `
<section class="section wrap" id="skills" aria-labelledby="skills-title">
  <div class="section__head">
    <h2 id="skills-title">Tools I work with</h2>
  </div>
  <dl class="skills">
    ${C.skills
      .map((g) => `<div class="skills__row"><dt>${esc(g.group)}</dt><dd><ul class="skill-list">${g.items.map((i) => `<li>${logoFor(i, "xs")}${esc(i)}</li>`).join("")}</ul></dd></div>`)
      .join("")}
  </dl>
</section>`;

const about = `
<section class="section wrap" id="about" aria-labelledby="about-title">
  <div class="section__head">
    <h2 id="about-title">Education and recognition</h2>
  </div>
  <div class="about">
    <div class="about__col">
      <ul class="plain-list">
        ${C.education
          .map(
            (e) => `
        <li class="plain-list__item">
          ${logoFor(e.school, "lg")}
          <div>
            <h3>${esc(e.degree)}</h3>
            <p class="plain-list__meta">${esc(e.school)}, ${esc(e.when)}</p>
            <p>${esc(e.detail)}</p>
          </div>
        </li>`
          )
          .join("")}
      </ul>
      <ul class="plain-list plain-list--compact">
        ${C.leadership
          .map(
            (l) => `
        <li class="plain-list__item">
          ${logoFor(l.where, "md") || '<span class="logo logo--md logo--blank" aria-hidden="true"></span>'}
          <div>
            <h3>${esc(l.title)}</h3>
            <p class="plain-list__meta">${esc(l.where)}</p>
            <p>${esc(l.body)}</p>
          </div>
        </li>`
          )
          .join("")}
      </ul>
    </div>
    <div class="about__col">
      <h3 class="certs__title" id="certs">Certifications</h3>
      <ul class="certs">
        ${C.certifications
          .map(
            (c) => `
        <li>${ext(
          c.url,
          `${logoFor(c.issuer, "sm")}<span class="certs__name">${esc(c.name)}</span><span class="certs__meta">${esc(c.issuer)}${
            c.when ? `, ${esc(c.when)}` : ""
          }</span>${icon("arrow-up-right", "icon icon--sm")}`,
          "certs__link",
          `Verify ${c.name}`
        )}</li>`
          )
          .join("")}
      </ul>
      <p class="certs__more">${esc(C.moreCertifications)}</p>
    </div>
  </div>
</section>`;

const contact = `
<section class="section wrap contact" id="contact" aria-labelledby="contact-title">
  <h2 id="contact-title" class="contact__title">Let's talk.</h2>
  <p class="contact__text">${esc(C.hero.availability)}. Email is the fastest way to reach me; I reply within a day or two.</p>
  <div class="contact__actions">
    <a class="btn btn--primary" href="mailto:${esc(P.email)}">${icon("mail")}<span>Email me</span></a>
    <button class="btn" type="button" data-copy-email>${icon("copy")}<span>Copy address</span></button>
    ${ext(P.resume, `${icon("download")}<span>Résumé</span>`, "btn")}
  </div>
  <ul class="contact__links" aria-label="Profiles">
    <li>${ext(P.links.linkedin, `${icon("linkedin")}<span>LinkedIn</span>`, "text-link")}</li>
    <li>${ext(P.links.github, `${icon("github")}<span>GitHub</span>`, "text-link")}</li>
    <li>${ext(P.links.leetcode, `${icon("leetcode")}<span>LeetCode</span>`, "text-link")}</li>
  </ul>
</section>`;

const footer = `
<footer class="site-footer">
  <div class="wrap site-footer__inner">
    <p>© <span data-year>${new Date().getFullYear()}</span> ${esc(P.name)}. ${esc(P.location)}.</p>
    <p class="site-footer__hint">Press <kbd data-mod-key>Ctrl K</kbd> to search, or <kbd>?</kbd> for shortcuts.</p>
    <a href="#top" class="text-link">${icon("arrow-up", "icon icon--sm")} Back to top</a>
  </div>
</footer>`;

const dialogs = `
<dialog class="drawer" id="case-drawer" aria-labelledby="drawer-title">
  <div class="drawer__bar">
    <p class="drawer__crumb">Selected work</p>
    <div class="drawer__nav">
      <button type="button" class="icon-btn" data-drawer-step="-1" aria-label="Previous case study"><span aria-hidden="true">‹</span></button>
      <button type="button" class="icon-btn" data-drawer-step="1" aria-label="Next case study"><span aria-hidden="true">›</span></button>
      <button type="button" class="icon-btn" data-drawer-copy aria-label="Copy link to this case study">${icon("copy")}</button>
      <button type="button" class="icon-btn" data-close aria-label="Close">${icon("x")}</button>
    </div>
  </div>
  <div class="drawer__content" id="drawer-content" tabindex="-1"></div>
</dialog>

<dialog class="palette" id="palette" aria-label="Search the site and run commands">
  <div class="palette__field">
    ${icon("search")}
    <input type="text" id="palette-input" placeholder="Jump to a section, project or action" autocomplete="off" spellcheck="false"
      role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list">
    <kbd>Esc</kbd>
  </div>
  <ul class="palette__list" id="palette-list" role="listbox" aria-label="Results"></ul>
  <p class="palette__empty" id="palette-empty" hidden>No matches. Try “RAG”, “Kubernetes” or “résumé”.</p>
  <p class="palette__foot"><kbd>↑</kbd><kbd>↓</kbd> to move <kbd>Enter</kbd> to open</p>
</dialog>

<dialog class="shortcuts" id="shortcuts" aria-labelledby="shortcuts-title">
  <h2 id="shortcuts-title">Keyboard shortcuts</h2>
  <dl>
    <div><dt><kbd data-mod-key>Ctrl K</kbd> or <kbd>/</kbd></dt><dd>Search and commands</dd></div>
    <div><dt><kbd>t</kbd></dt><dd>Switch light and dark theme</dd></div>
    <div><dt><kbd>g</kbd> then <kbd>w</kbd>, <kbd>e</kbd>, <kbd>p</kbd>, <kbd>c</kbd></dt><dd>Go to work, experience, projects, contact</dd></div>
    <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Previous or next case study, when one is open</dd></div>
    <div><dt><kbd>Esc</kbd></dt><dd>Close</dd></div>
  </dl>
  <button type="button" class="btn" data-close>Done</button>
</dialog>

<div class="toast" id="toast" role="status" aria-live="polite"></div>`;

// Data the script needs (palette entries, case order).
const clientData = {
  email: P.email,
  resume: P.resume,
  githubUser: P.githubUser,
  links: P.links,
  sections: [
    ["top", "Home"],
    ["work", "Selected work"],
    ["experience", "Experience"],
    ["projects", "Projects"],
    ["open-source", "Open source"],
    ["skills", "Tools I work with"],
    ["about", "Education and recognition"],
    ["certs", "Certifications"],
    ["contact", "Contact"],
  ],
  cases: C.caseStudies.map((c) => ({ id: c.id, title: c.title, org: c.org, keywords: [c.summary, ...c.stack, ...c.tags].join(" ") })),
  projects: C.projects.map((p) => ({ repo: p.repo, name: p.name, keywords: [p.description, ...p.stack].join(" ") })),
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: P.name,
  url: C.site.url,
  email: `mailto:${P.email}`,
  jobTitle: "AI Researcher",
  worksFor: { "@type": "CollegeOrUniversity", name: "California State University, Long Beach" },
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "California State University, Long Beach" },
    { "@type": "CollegeOrUniversity", name: "University of Mumbai" },
  ],
  address: { "@type": "PostalAddress", addressLocality: "Long Beach", addressRegion: "CA", addressCountry: "US" },
  sameAs: [P.links.github, P.links.linkedin, P.links.leetcode],
  knowsAbout: ["Multi-agent LLM systems", "Observability", "MLOps", "Data engineering", "Retrieval-augmented generation"],
};

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(C.site.title)}</title>
<meta name="description" content="${esc(C.site.description)}">
<link rel="canonical" href="${esc(C.site.url)}">
<meta name="theme-color" content="#eef1f4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0f1823" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">

<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(P.name)}">
<meta property="og:description" content="${esc(C.hero.headline)}">
<meta property="og:url" content="${esc(C.site.url)}">
<meta property="og:image" content="${esc(C.site.ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(P.name)}: ${esc(C.hero.headline)}">
<meta name="twitter:card" content="summary_large_image">

<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">

<link rel="preload" href="assets/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/site.css?v=${VERSION}">
<script>
  // Set the theme before first paint to avoid a flash.
  (function () {
    try {
      var t = localStorage.getItem("theme");
      if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      document.documentElement.dataset.theme = t;
    } catch (e) { document.documentElement.dataset.theme = "light"; }
    document.documentElement.classList.add("js");
  })();
</script>
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
${header}
<main id="main">
${hero}
${work}
${exp}
${projects}
${oss}
${skills}
${about}
${contact}
</main>
${footer}
${dialogs}
<script type="application/json" id="site-data">${JSON.stringify(clientData).replace(/</g, "\\u003c")}</script>
<script src="assets/js/site.js?v=${VERSION}" defer></script>
</body>
</html>
`;

writeFileSync(join(root, "index.html"), html);
console.log(`index.html written (${(html.length / 1024).toFixed(1)} KB, ${C.caseStudies.length} case studies, ${C.projects.length} projects)`);
