const storeKey = "ai_qs_bq_generator_static_demo";

const seed = {
  user: null,
  users: [
    { name: "Demo Admin", email: "admin@demo.com", password: "password123", role: "Admin" },
    { name: "Demo QS User", email: "qs@demo.com", password: "password123", role: "QS User" },
    { name: "Demo Project Manager", email: "pm@demo.com", password: "password123", role: "Project Manager" },
    { name: "Demo Management", email: "management@demo.com", password: "password123", role: "Management Viewer" }
  ],
  projects: [
    {
      id: "prj_demo",
      projectName: "Demo Terrace House Project",
      developerName: "Demo Malaysian Developer Sdn Bhd",
      location: "Shah Alam",
      state: "Selangor",
      projectType: "Terrace house",
      landArea: 2000,
      grossFloorArea: 1550,
      builtUpArea: 1400,
      numberOfUnits: 24,
      numberOfFloors: 2,
      basementIncluded: false,
      description: "Static GitHub Pages demo. Full upload/export backend runs with node server.js."
    }
  ],
  drawings: [
    { id: "drw_demo", projectId: "prj_demo", drawingTitle: "Ground Floor Plan", drawingNumber: "A-101", revisionNumber: "Rev C", floorLevel: "Ground Floor", discipline: "Architectural", fileName: "demo-ground-floor.pdf", scanStatus: "Low confidence", confidenceScore: 0.52 }
  ],
  zones: [
    { id: "zon_1", projectId: "prj_demo", zoneName: "Living Room", floorLevel: "Ground Floor", zoneType: "Living Room", areaM2: 28.5, perimeterM: 22.1, confidenceScore: 0.76 },
    { id: "zon_2", projectId: "prj_demo", zoneName: "Toilet", floorLevel: "Ground Floor", zoneType: "Toilet", areaM2: 4.2, perimeterM: 8.6, confidenceScore: 0.68 }
  ],
  bqItems: [
    { id: "bqi_1", itemNumber: "BQ-001", projectId: "prj_demo", category: "Floor finishes", description: "Floor finish to selected area", floorLevel: "Ground Floor", zoneLocation: "Living Room", quantity: 28.5, unit: "m²", drawingReference: "A-101 Rev C", measurementMethod: "Zone polygon area from calibrated drawing", formulaUsed: "calculateAreaFromPolygon(points, scale)", confidenceLevel: "Medium", reviewStatus: "Need Review", queryStatus: "Open", provisionalStatus: "To Be Confirmed", remarks: "Draft quantity only. QS must confirm." },
    { id: "bqi_2", itemNumber: "BQ-002", projectId: "prj_demo", category: "Waterproofing", description: "Waterproofing to toilet / wet area", floorLevel: "Ground Floor", zoneLocation: "Toilet", quantity: 4.2, unit: "m²", drawingReference: "A-101 Rev C", measurementMethod: "Zone area; wall height to be clarified", formulaUsed: "floor area; wall upturn by assumption", confidenceLevel: "Low", reviewStatus: "Need Review", queryStatus: "Open", provisionalStatus: "Approximate Quantity", remarks: "Waterproofing height requires confirmation." }
  ],
  queries: [
    { id: "qry_1", queryNumber: "Q-001", projectId: "prj_demo", queryType: "Scale Issue", priority: "High", status: "Open", issueDescription: "Manual scale and detected dimension do not fully match.", appQuestion: "Which dimension source should be used for BQ?", suggestedOptions: ["Use written dimension: 3000mm", "Use scaled measurement: 3150mm", "Enter manually", "Mark as provisional"], userAnswer: "", impactOnBQ: "High-priority open query blocks BQ locking." },
    { id: "qry_2", queryNumber: "Q-002", projectId: "prj_demo", queryType: "Specification Missing", priority: "Medium", status: "Open", issueDescription: "Waterproofing wall height is not clearly shown.", appQuestion: "Confirm waterproofing wall height for toilet zones.", suggestedOptions: ["Enter manually", "Mark as provisional", "Exclude wall upturn"], userAnswer: "", impactOnBQ: "Item can be locked as provisional with warning." }
  ],
  assumptions: [
    ["Typical wall height", "3000", "mm", "Editable default"],
    ["Slab thickness", "125", "mm", "Editable default"],
    ["Brick wall thickness", "150", "mm", "Editable default"],
    ["Plaster both sides", "Yes", "", "Editable"],
    ["Paint both sides", "Yes", "", "Editable"],
    ["Opening deduction rule", "Manual review required", "", "Clarify before confirming"],
    ["Waterproofing wall height", "Ask user", "mm", "Clarification required"],
    ["Wastage percentage", "0", "%", "No default wastage added by AI"]
  ].map((row, index) => ({ id: `asm_${index + 1}`, assumptionName: row[0], assumptionValue: row[1], unit: row[2], remarks: row[3] })),
  suggestions: [
    { id: "sug_1", title: "Suggest waterproofing for Toilet zones", suggestionType: "Zone to BQ item", description: "If user repeatedly confirms toilet waterproofing, create a reusable draft rule.", status: "Pending approval", confidenceScore: 0.68 }
  ],
  audit: []
};

let db = load();
let route = location.hash.replace("#", "") || "/login";

function load() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || structuredClone(seed);
  } catch {
    return structuredClone(seed);
  }
}

function save(action) {
  if (action) db.audit.unshift({ action, createdAt: new Date().toLocaleString(), userName: db.user?.name || "Demo user" });
  localStorage.setItem(storeKey, JSON.stringify(db));
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function go(path) {
  route = path;
  location.hash = path;
  render();
}

window.addEventListener("hashchange", () => {
  route = location.hash.replace("#", "") || "/dashboard";
  render();
});

function render() {
  if (!db.user || route === "/login") return page(loginPage(), false);
  if (route === "/") route = "/dashboard";
  const content =
    route === "/dashboard" ? dashboardPage() :
    route === "/projects" ? projectsPage() :
    route === "/projects/new" ? newProjectPage() :
    route.startsWith("/projects/") ? projectPage(route.split("/")[2]) :
    route === "/ai-brain/rules" ? aiBrainPage() :
    route === "/ai-brain/suggestions" ? suggestionsPage() :
    route === "/settings/measurement-assumptions" ? assumptionsPage() :
    route === "/audit-log" ? auditPage() :
    dashboardPage();
  page(shell(content), true);
}

function page(html, bindShell) {
  document.getElementById("app").innerHTML = html;
  bind();
}

function shell(content) {
  const nav = [
    ["/dashboard", "▦", "Dashboard"],
    ["/projects", "▤", "Projects"],
    ["/ai-brain/rules", "◎", "AI Brain Rules"],
    ["/ai-brain/suggestions", "✧", "Learning Suggestions"],
    ["/settings/measurement-assumptions", "⚙", "Assumptions"],
    ["/audit-log", "◷", "Audit Log"]
  ];
  return `<div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><span class="mark">QS</span><span>AI QS BQ Generator</span></div>
      <nav class="nav">${nav.map(([path, icon, label]) => `<button class="${route.startsWith(path) ? "active" : ""}" data-go="${path}"><span class="icon">${icon}</span>${label}</button>`).join("")}</nav>
      <div class="user-card"><strong>${esc(db.user.name)}</strong><br>${esc(db.user.role)}<br>${esc(db.user.email)}</div>
    </aside>
    <main class="main">
      <div class="topbar"><div><strong>GitHub Pages Demo</strong><div class="subtle">Static browser demo. Full backend runs with node server.js.</div></div><button class="btn" data-action="logout">Logout</button></div>
      <div class="content">${content}</div>
    </main>
  </div>`;
}

function loginPage() {
  return `<section class="login-screen">
    <div class="login-hero"><div><h1>AI QS BQ Generator</h1><p>Static GitHub Pages demo for the Malaysian residential QS workflow.</p></div><p>Not a costing app. No rates. No AI-generated project cost.</p></div>
    <div class="login-panel">
      <h2>Sign in</h2><p class="note">Demo mode runs fully in your browser using localStorage.</p>
      <form class="form" id="login-form">
        <div class="field"><label>Email</label><input name="email" type="email" value="qs@demo.com"></div>
        <div class="field"><label>Password</label><input name="password" type="password" value="password123"></div>
        <button class="btn primary" type="submit">Login</button>
        <div class="help">Use qs@demo.com / password123</div>
      </form>
    </div>
  </section>`;
}

function dashboardPage() {
  const open = db.queries.filter(q => q.status === "Open").length;
  const low = db.bqItems.filter(i => i.confidenceLevel === "Low").length;
  return `<div class="page-title"><div><h1>Dashboard</h1><p class="subtle">Portfolio health, review workload, query status, and AI learning.</p></div><button class="btn primary" data-go="/projects/new">＋ New Project</button></div>
  <div class="grid cols-4">
    ${metric("Total projects", db.projects.length, "Residential developments")}
    ${metric("Drawings uploaded", db.drawings.length, "Demo register")}
    ${metric("BQ items", db.bqItems.length, "Draft quantities")}
    ${metric("Open queries", open, "Clarification register")}
    ${metric("Low confidence", low, "Needs QS review")}
    ${metric("Learning suggestions", db.suggestions.length, "Pending approval")}
    ${metric("Rate RM", "Blank", "Manual by QS")}
    ${metric("Amount RM", "Formula", "Quantity x Rate")}
  </div>
  <div class="grid cols-2" style="margin-top:16px">
    ${listCard("BQ Items by Category", count(db.bqItems, "category"))}
    ${listCard("Query Status Breakdown", count(db.queries, "status"))}
  </div>`;
}

function projectsPage() {
  return `<div class="page-title"><div><h1>Projects</h1><p class="subtle">Open a project to review drawings, zones, BQ items, and queries.</p></div><button class="btn primary" data-go="/projects/new">＋ Create Project</button></div>
  <div class="card"><div class="table-wrap"><table><thead><tr><th>Project</th><th>Developer</th><th>Type</th><th>Open Queries</th><th></th></tr></thead><tbody>
  ${db.projects.map(p => `<tr><td><strong>${esc(p.projectName)}</strong><div class="subtle">${esc(p.location)}, ${esc(p.state)}</div></td><td>${esc(p.developerName)}</td><td>${esc(p.projectType)}</td><td>${db.queries.filter(q => q.projectId === p.id && q.status === "Open").length}</td><td><button class="btn" data-go="/projects/${p.id}">Open</button></td></tr>`).join("")}
  </tbody></table></div></div>`;
}

function newProjectPage() {
  return `<div class="page-title"><div><h1>Create Project</h1><p class="subtle">Static demo project creation.</p></div></div>
  <div class="card"><form class="form" id="project-form">
    <div class="form-grid">
      ${field("Project name", "projectName", "New Residential Project")}
      ${field("Developer name", "developerName", "Developer Sdn Bhd")}
      ${field("Location", "location", "Petaling Jaya")}
      ${field("State", "state", "Selangor")}
      ${field("Project type", "projectType", "Terrace house")}
      ${field("Number of units", "numberOfUnits", "1", "number")}
    </div>
    <button class="btn primary" type="submit">Create Project</button>
  </form></div>`;
}

function projectPage(projectId) {
  const p = db.projects.find(project => project.id === projectId) || db.projects[0];
  const drawings = db.drawings.filter(d => d.projectId === p.id);
  const zones = db.zones.filter(z => z.projectId === p.id);
  const items = db.bqItems.filter(i => i.projectId === p.id);
  const queries = db.queries.filter(q => q.projectId === p.id);
  return `<div class="page-title"><div><h1>${esc(p.projectName)}</h1><p class="subtle">${esc(p.developerName)} · ${esc(p.location)} · ${esc(p.projectType)}</p></div><div class="btn-row"><button class="btn secondary" data-action="generate-bq">Generate Draft BQ</button><button class="btn primary" data-action="download-csv">Download BQ CSV</button></div></div>
  <div class="grid cols-4">
    ${metric("Drawings", drawings.length, "Uploaded")}
    ${metric("Zones", zones.length, "Manual zones")}
    ${metric("BQ items", items.length, "Editable drafts")}
    ${metric("Open queries", queries.filter(q => q.status === "Open").length, "Clarifications")}
  </div>
  <div class="grid cols-2" style="margin-top:16px">
    <div class="card"><h2>Drawing Preview</h2><div class="preview-frame"><div class="placeholder">Static demo preview<br>A-101 Ground Floor Plan Rev C<br><br>Use the Node backend package for real PDF/image upload and Excel export.</div></div></div>
    <div class="card"><h2>Clarification Questions</h2>${queries.map(queryCard).join("")}</div>
  </div>
  <div class="card" style="margin-top:16px"><h2>Draft BQ Items</h2>${bqTable(items)}</div>
  <div class="card" style="margin-top:16px"><h2>Zones</h2>${simpleTable(zones, ["zoneName", "floorLevel", "zoneType", "areaM2", "perimeterM"])}</div>`;
}

function aiBrainPage() {
  return `<div class="page-title"><div><h1>AI Brain Rules</h1><p class="subtle">Rules learn decisions and wording only, never rates or cost.</p></div></div>
  <div class="card">${simpleTable([{ ruleName: "Toilet zones suggest waterproofing", ruleType: "Zone to BQ item", scope: "Developer company", status: "Draft" }], ["ruleName", "ruleType", "scope", "status"])}</div>`;
}

function suggestionsPage() {
  return `<div class="page-title"><div><h1>Learning Suggestions</h1><p class="subtle">Approve or reject learning suggestions before reuse.</p></div></div>
  <div class="grid">${db.suggestions.map(s => `<div class="card"><h2>${esc(s.title)}</h2><p>${esc(s.description)}</p><p>${badge(s.status, "pending")}</p><div class="btn-row"><button class="btn primary" data-action="suggestion" data-id="${s.id}" data-status="Approved">Approve</button><button class="btn danger" data-action="suggestion" data-id="${s.id}" data-status="Rejected">Reject</button></div></div>`).join("")}</div>`;
}

function assumptionsPage() {
  return `<div class="page-title"><div><h1>Measurement Assumptions</h1><p class="subtle">Editable assumptions for draft take-off logic.</p></div></div>
  <div class="card">${simpleTable(db.assumptions, ["assumptionName", "assumptionValue", "unit", "remarks"])}</div>`;
}

function auditPage() {
  return `<div class="page-title"><div><h1>Audit Log</h1><p class="subtle">Static demo records local browser actions.</p></div></div>
  <div class="card">${simpleTable(db.audit, ["createdAt", "userName", "action"])}</div>`;
}

function bqTable(items) {
  return `<div class="table-wrap"><table><thead><tr><th>Item</th><th>Category</th><th>Description</th><th>Zone</th><th>Qty</th><th>Unit</th><th>Confidence</th><th>Status</th><th>Rate RM</th><th>Amount RM</th></tr></thead><tbody>
  ${items.map(i => `<tr><td>${esc(i.itemNumber)}</td><td>${esc(i.category)}</td><td>${esc(i.description)}<div class="subtle">${esc(i.drawingReference)}</div></td><td>${esc(i.zoneLocation)}</td><td><input class="editable" data-qty="${i.id}" type="number" step="0.01" value="${i.quantity}"></td><td>${esc(i.unit)}</td><td>${badge(i.confidenceLevel, i.confidenceLevel.toLowerCase())}</td><td>${badge(i.reviewStatus, "pending")}</td><td class="muted">blank</td><td class="muted">=Qty x Rate</td></tr>`).join("")}
  </tbody></table></div>`;
}

function queryCard(q) {
  return `<div class="card question-card ${q.priority.toLowerCase()}"><div class="btn-row" style="justify-content:space-between"><h3>${esc(q.queryNumber)} · ${esc(q.queryType)}</h3>${badge(q.priority, q.priority.toLowerCase())}${badge(q.status, q.status.toLowerCase())}</div><p><strong>Issue:</strong> ${esc(q.issueDescription)}</p><p><strong>Question:</strong> ${esc(q.appQuestion)}</p><div class="options">${q.suggestedOptions.map(opt => `<button class="option" data-answer="${q.id}" data-value="${esc(opt)}">${esc(opt)}</button>`).join("")}</div><p class="subtle">${esc(q.impactOnBQ)}</p></div>`;
}

function metric(label, value, detail) {
  return `<div class="card stat"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="subtle">${esc(detail)}</div></div>`;
}

function listCard(title, rows) {
  const entries = Object.entries(rows);
  return `<div class="card"><h2>${esc(title)}</h2><div class="chart-row">${entries.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, v * 45)}%"></div></div><strong>${v}</strong></div>`).join("")}</div></div>`;
}

function simpleTable(rows, columns) {
  if (!rows.length) return `<p class="muted">No records.</p>`;
  return `<div class="table-wrap"><table><thead><tr>${columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${columns.map(c => `<td>${esc(r[c])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function field(label, name, value, type = "text") {
  return `<div class="field"><label>${esc(label)}</label><input name="${esc(name)}" type="${type}" value="${esc(value)}"></div>`;
}

function badge(text, tone) {
  return `<span class="badge ${esc(tone || "info")}">${esc(text)}</span>`;
}

function count(rows, key) {
  return rows.reduce((acc, row) => {
    acc[row[key] || "Unspecified"] = (acc[row[key] || "Unspecified"] || 0) + 1;
    return acc;
  }, {});
}

function bind() {
  document.querySelectorAll("[data-go]").forEach(el => el.addEventListener("click", () => go(el.dataset.go)));
  document.querySelector("[data-action='logout']")?.addEventListener("click", () => {
    db.user = null;
    save("User logout");
    go("/login");
  });
  document.getElementById("login-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const user = db.users.find(item => item.email === form.get("email") && item.password === form.get("password"));
    if (!user) return alert("Invalid demo login.");
    db.user = { name: user.name, email: user.email, role: user.role };
    save("User login");
    go("/dashboard");
  });
  document.getElementById("project-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const project = { ...form, id: `prj_${Date.now()}`, numberOfFloors: 2, basementIncluded: false, description: "Created in GitHub Pages demo." };
    db.projects.push(project);
    save("Project created");
    go(`/projects/${project.id}`);
  });
  document.querySelector("[data-action='generate-bq']")?.addEventListener("click", () => {
    alert("Draft BQ generation is already shown in the static demo. Use the Node backend version for real drawing upload and Excel export.");
  });
  document.querySelector("[data-action='download-csv']")?.addEventListener("click", downloadCsv);
  document.querySelectorAll("[data-answer]").forEach(button => button.addEventListener("click", () => {
    const query = db.queries.find(q => q.id === button.dataset.answer);
    query.userAnswer = button.dataset.value;
    query.status = button.dataset.value.toLowerCase().includes("provisional") ? "Converted to Provisional" : "Resolved";
    save("Clarification query answered");
    render();
  }));
  document.querySelectorAll("[data-action='suggestion']").forEach(button => button.addEventListener("click", () => {
    const suggestion = db.suggestions.find(s => s.id === button.dataset.id);
    suggestion.status = button.dataset.status;
    save(`AI Brain rule ${button.dataset.status.toLowerCase()}`);
    render();
  }));
}

function downloadCsv() {
  const header = ["Item No.", "Category", "Description", "Floor", "Zone", "Quantity", "Unit", "Rate RM", "Amount RM Formula", "Confidence", "Review Status"];
  const rows = db.bqItems.map(i => [i.itemNumber, i.category, i.description, i.floorLevel, i.zoneLocation, i.quantity, i.unit, "", `=${i.quantity}*Rate`, i.confidenceLevel, i.reviewStatus]);
  const csv = [header, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ai-qs-bq-generator-demo.csv";
  a.click();
  URL.revokeObjectURL(url);
  save("BQ CSV downloaded");
}

render();
