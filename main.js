(() => {
  "use strict";
  const data = window.siteContent;
  const $ = (id) => document.getElementById(id);
  const text = (tag, value, className = "") => {
    const element = document.createElement(tag);
    element.textContent = value;
    if (className) element.className = className;
    return element;
  };
  const link = (label, href, className = "") => {
    const element = text("a", label, className);
    element.href = href;
    if (/^https?:/.test(href)) { element.target = "_blank"; element.rel = "noopener noreferrer"; }
    return element;
  };
  const iconPaths = {
    location: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    institution: '<path d="m3 8 9-5 9 5H3Zm2 3v8m5-8v8m4-8v8m5-8v8M2 22h20"/>',
    email: '<rect x="2" y="4" width="20" height="16" rx="1"/><path d="m2 5 10 8L22 5"/>',
    scholar: '<path d="m2 9 10-6 10 6-10 6-10-6Zm4 4v5c4 3 8 3 12 0v-5m4-4v9"/>',
    github: '<path d="M9 20C4 22 4 18 2 17m14 6v-4a4 4 0 0 0-1-3c4-.5 7-2 7-6a5 5 0 0 0-1.5-3.5c.5-1.5.3-3-.5-4.5-2 0-3 1-4 2a13 13 0 0 0-8 0C7 3 6 2 4 2c-.8 1.5-1 3-.5 4.5A5 5 0 0 0 2 10c0 4 3 5.5 7 6a4 4 0 0 0-1 3v4"/>',
    cv: '<path d="M5 2h9l5 5v15H5V2Zm9 0v6h5M8 12h8M8 16h8"/>'
  };
  const icon = (name) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = iconPaths[name];
    return svg;
  };
  document.title = `${data.name} | Academic Homepage`;
  $("name").textContent = data.name;
  $("site-name").textContent = data.name;
  $("portrait").src = data.portrait;
  $("portrait").alt = `Portrait of ${data.name}`;
  [
    ["location", data.location, null],
    ["institution", data.shortAffiliation || data.affiliation, "https://www.hkust-gz.edu.cn/"],
    ["email", data.email, `mailto:${data.email}`],
    ["scholar", "Google Scholar", data.scholar],
    ["github", "GitHub", data.github],
    ["cv", "Curriculum Vitae", data.cv]
  ].forEach(([type, label, href]) => {
    if (!label || (type !== "location" && !href)) return;
    const item = document.createElement("li");
    const row = href ? link("", href) : text("div", "", "profile-item");
    row.append(icon(type), text("span", label));
    if (type === "cv") row.setAttribute("download", "Le-Cheng-CV.pdf");
    item.append(row);
    $("profile-links").append(item);
  });
  data.bio.forEach((paragraph) => {
    const p = document.createElement("p");
    p.innerHTML = paragraph;
    $("bio").append(p);
  });
  $("research-summary").textContent = data.researchSummary;
  if (data.news?.length) {
    data.news.forEach((entry) => $("news-list").append(text("li", `[${entry.date}] ${entry.text}`)));
  } else { $("news").hidden = true; }
  data.publications.forEach((publication) => {
    const article = document.createElement("article");
    article.className = `publication${publication.image ? "" : " no-image"}`;
    if (publication.image) {
      const figure = publication.paper ? link("", publication.paper, "publication-figure") : document.createElement("div");
      figure.className = "publication-figure";
      const image = document.createElement("img");
      image.src = publication.image;
      image.alt = publication.imageAlt || `Figure from ${publication.title}`;
      image.addEventListener("error", () => { figure.remove(); article.classList.add("no-image"); });
      figure.append(image);
      article.append(figure);
    }
    const body = text("div", "", "publication-body");
    const title = document.createElement("h3");
    title.append(publication.paper ? link(publication.title, publication.paper) : document.createTextNode(publication.title));
    body.append(title);
    const authors = text("p", "", "authors");
    publication.authors.forEach((author, index) => {
      if (index > 0) authors.append(index === publication.authors.length - 1 ? " and " : ", ");
      authors.append(text(author === data.name ? "strong" : "span", author));
    });
    body.append(authors, text("p", publication.venue, "venue"));
    const actions = text("div", "", "publication-actions");
    [["PDF", publication.pdf], [publication.paperLabel || "Paper", publication.paper], ["Code", publication.code]].forEach(([label, href]) => {
      if (href) actions.append(link(label, href));
    });
    body.append(actions);
    if (publication.bibtex) {
      const details = document.createElement("details");
      details.className = "citation";
      details.append(text("summary", "BibTeX"));
      const pre = document.createElement("pre");
      pre.append(text("code", publication.bibtex));
      details.append(pre);
      body.append(details);
    }
    article.append(body);
    $("publication-list").append(article);
  });
  data.experience.forEach((entry) => {
    const item = document.createElement("li");
    item.append(text("strong", entry.title), `, ${entry.institution} (${entry.dates}).`);
    if (entry.detail) item.append(text("span", entry.detail, "detail"));
    $("experience-list").append(item);
  });
  data.projects.forEach((project) => {
    const item = document.createElement("li");
    const title = text("strong", "");
    title.append(project.url ? link(project.title, project.url) : document.createTextNode(project.title));
    item.append(title, text("p", project.description));
    $("project-list").append(item);
  });
  (data.internships || []).forEach((entry) => {
    const item = document.createElement("li");
    item.className = "internship-entry";
    if (entry.logo) {
      const logo = document.createElement("img");
      logo.className = "organization-logo";
      logo.src = entry.logo;
      logo.alt = "";
      logo.width = 30;
      logo.height = 30;
      item.append(logo);
    }
    const body = text("div", "", "internship-body");
    body.append(text("strong", entry.institution), ` — ${entry.title}`);
    if (entry.dates) body.append(` (${entry.dates})`);
    if (entry.detail) body.append(text("span", entry.detail, "detail"));
    item.append(body);
    $("internship-list").append(item);
  });
  (data.patents || []).forEach((patent) => {
    const item = document.createElement("li");
    item.append(text("strong", patent.number), ` — ${patent.title}.`);
    $("patent-list").append(item);
  });
  (data.activities || []).forEach((entry) => {
    const context = [entry.institution, entry.dates].filter(Boolean).join(", ");
    $("activity-list").append(text("li", `${entry.role}, ${entry.name}${context ? ` (${context})` : ""}.`));
  });
  const themeButton = $("theme-toggle");
  const applyTheme = (dark) => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    themeButton.setAttribute("aria-pressed", String(dark));
    themeButton.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    document.querySelector('meta[name="theme-color"]').content = dark ? "#20252b" : "#ffffff";
  };
  try { applyTheme(localStorage.getItem("homepage-theme") === "dark"); } catch { applyTheme(false); }
  themeButton.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    applyTheme(dark);
    try { localStorage.setItem("homepage-theme", dark ? "dark" : "light"); } catch { /* Theme still works without local storage. */ }
  });
})();
