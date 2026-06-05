const storeKey = "financeiro_compartilhado_v1";
const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const navItems = [
  ["summary", "Resumo", "dashboard"],
  ["income", "Receitas", "income"],
  ["expenses", "Despesas", "expense"],
  ["wallet", "Carteira", "wallet"],
  ["reports", "Relatórios", "reports"],
  ["automation", "Automação IA", "automation"],
  ["team", "Usuários", "users"],
  ["settings", "Configurações", "settings"],
  ["profile", "Perfil", "profile"]
];
const defaultCategories = {
  income: ["Salário", "Comissão", "Investimentos", "Aluguel recebido", "Serviços", "Outras receitas"],
  expense: ["Moradia", "Alimentação", "Transporte", "Saúde", "Educação", "Lazer", "Impostos", "Outras despesas"],
  card: ["Crédito", "Débito", "Benefícios", "Corporativo", "Virtual", "Pré-pago"]
};
const paymentMethods = ["Pix", "Cartão", "Dinheiro", "Boleto", "Transferência", "Débito automático", "Não informado"];
const bankModels = [
  { name: "Nubank Ultravioleta", bg: "#151515", accent: "#8a05be" },
  { name: "Itaú Personnalité", bg: "#f97316", accent: "#1d4ed8" },
  { name: "Bradesco Prime", bg: "#b91c1c", accent: "#111827" },
  { name: "Santander Select", bg: "#dc2626", accent: "#f8fafc" },
  { name: "Banco do Brasil Estilo", bg: "#facc15", accent: "#1d4ed8" },
  { name: "Caixa Visa", bg: "#0ea5e9", accent: "#f97316" },
  { name: "Inter Black", bg: "#111827", accent: "#fb6b21" },
  { name: "C6 Carbon", bg: "#27272a", accent: "#d4af37" }
];
const themes = {
  ocean: { label: "Azul profissional", bg: "#f6f7fb", panel: "#ffffff", text: "#172033", primary: "#146c94", secondary: "#f4a261", accent: "#2a9d8f" },
  forest: { label: "Verde financeiro", bg: "#f3f8f5", panel: "#ffffff", text: "#10231c", primary: "#166534", secondary: "#eab308", accent: "#0f766e" },
  ruby: { label: "Vermelho executivo", bg: "#fbf6f4", panel: "#ffffff", text: "#241513", primary: "#b91c1c", secondary: "#f59e0b", accent: "#2563eb" },
  graphite: { label: "Grafite claro", bg: "#f4f5f7", panel: "#ffffff", text: "#18181b", primary: "#3f3f46", secondary: "#22c55e", accent: "#0ea5e9" }
};

let state = loadState();
let currentUser = state.users.find(u => u.id === state.sessionUserId) || null;
let activeTab = "summary";
let editing = null;
let charts = [];
let filterYear = todayYear();
let filterMonth = "all";
let activeTeamId = currentUser?.teamId || "";

function loadState() {
  const saved = localStorage.getItem(storeKey);
  if (saved) return normalizeState(JSON.parse(saved));
  const adminId = uid();
  const teamId = uid();
  return normalizeState({
    sessionUserId: null,
    users: [{
      id: adminId,
      teamId,
      name: "Administrador",
      email: "admin@demo.com",
      password: "admin123",
      role: "admin",
      active: true,
      confirmed: true,
      photo: "",
      preferences: { theme: "ocean", visibleTabs: navItems.map(i => i[0]), baseOn: true, baseOff: false }
    }],
    teams: [{ id: teamId, name: "Minha equipe", accountType: "family", ownerId: adminId }],
    records: [],
    cards: [],
    mail: [],
    automationRules: [],
    categories: { [teamId]: cloneDefaultCategories() }
  });
}
function cloneDefaultCategories() {
  return JSON.parse(JSON.stringify(defaultCategories));
}
function normalizeState(data) {
  data.users ||= [];
  data.teams ||= [];
  data.records ||= [];
  data.records.forEach(r => {
    r.paymentMethod ||= "Não informado";
  });
  data.cards ||= [];
  data.mail ||= [];
  data.automationRules ||= [];
  data.categories ||= {};
  data.teams.forEach(t => {
    t.accountType ||= "family";
    t.ownerId ||= data.users.find(u => u.teamId === t.id && u.role === "admin")?.id || "";
    data.categories[t.id] ||= cloneDefaultCategories();
    data.categories[t.id].income ||= [...defaultCategories.income];
    data.categories[t.id].expense ||= [...defaultCategories.expense];
    data.categories[t.id].card ||= [...defaultCategories.card];
  });
  data.users.forEach(u => {
    u.active ??= true;
    u.confirmed ??= true;
    u.photo ||= "";
    u.preferences ||= { theme: "ocean", visibleTabs: navItems.map(i => i[0]), baseOn: true, baseOff: false };
    u.preferences.visibleTabs ||= navItems.map(i => i[0]);
  });
  return data;
}
function saveState() {
  localStorage.setItem(storeKey, JSON.stringify(state));
}
function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
function money(value) {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function todayYear() {
  return new Date().getFullYear();
}
function userPrefs() {
  return currentUser?.preferences || { theme: "ocean", visibleTabs: navItems.map(i => i[0]), baseOn: true, baseOff: false };
}
function teamRecords() {
  return state.records.filter(r => r.teamId === activeTeam());
}
function teamCards() {
  return state.cards.filter(c => c.teamId === activeTeam());
}
function teamAutomationRules() {
  return state.automationRules.filter(rule => rule.teamId === activeTeam());
}
function teamCategories(type) {
  const categories = state.categories[activeTeam()] || defaultCategories;
  return [...new Set([...(categories[type] || []), ...(defaultCategories[type] || [])])];
}
function activeTeam() {
  if (!currentUser) return "";
  const allowed = accessibleTeams();
  if (!activeTeamId || !allowed.some(t => t.id === activeTeamId)) activeTeamId = currentUser.teamId;
  return activeTeamId;
}
function accessibleTeams() {
  if (!currentUser) return [];
  if (currentUser.role === "admin") return state.teams;
  return state.teams.filter(t => t.id === currentUser.teamId);
}
function applyTheme() {
  const t = themes[userPrefs().theme] || themes.ocean;
  document.documentElement.style.setProperty("--bg", t.bg);
  document.documentElement.style.setProperty("--panel", t.panel);
  document.documentElement.style.setProperty("--text", t.text);
  document.documentElement.style.setProperty("--primary", t.primary);
  document.documentElement.style.setProperty("--secondary", t.secondary);
  document.documentElement.style.setProperty("--accent", t.accent);
}

function render() {
  charts.forEach(c => c?.destroy?.());
  charts = [];
  if (!currentUser) return renderAuth();
  applyTheme();
  activeTeam();
  const visible = userPrefs().visibleTabs;
  if (!visible.includes(activeTab)) activeTab = visible[0] || "summary";
  document.getElementById("app").innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          ${logoMark()}
          <div><strong>Controle Financeiro</strong><div class="mini">by Porto</div></div>
        </div>
        <nav class="nav">
          ${navItems.filter(i => visible.includes(i[0])).map(([id, label, icon]) => `<button class="${activeTab === id ? "active" : ""}" data-tab="${id}"><span class="nav-icon ${icon}" aria-hidden="true"></span>${label}</button>`).join("")}
        </nav>
        <button class="ghost" id="logout">Sair</button>
      </aside>
      <section class="main">
        <header class="topbar">
          <div>
            <strong>${navItems.find(i => i[0] === activeTab)?.[1] || "Financeiro"}</strong>
            <div class="muted mini">Base: ${teamName(activeTeam())} • ${accountTypeLabel(activeTeam())} • ${currentUser.email}</div>
          </div>
          <div class="toolbar top-actions no-print">
            <div class="top-filter-group">
              ${currentUser.role === "admin" ? `<select id="teamSwitcher" aria-label="Base ativa">${accessibleTeams().map(t => `<option value="${t.id}" ${activeTeam() === t.id ? "selected" : ""}>${t.accountType === "individual" ? "Individual" : "Família/Equipe"} - ${t.name}</option>`).join("")}</select>` : ""}
              <select id="quickYear" aria-label="Ano">${yearOptions()}</select>
              <select id="quickMonth" aria-label="Mês"><option value="all" ${filterMonth === "all" ? "selected" : ""}>Todos os meses</option>${months.map((m, i) => `<option value="${i}" ${filterMonth === i ? "selected" : ""}>${m}</option>`).join("")}</select>
            </div>
            <button class="secondary small primary-action" data-tab="income">Novo lançamento</button>
            <div class="profile-chip">${avatarHtml(currentUser)}<span>${currentUser.name}</span></div>
          </div>
        </header>
        <div class="month-tabs no-print">
          <button class="chip ${filterMonth === "all" ? "active" : ""}" data-month-chip="all">Todos</button>
          ${months.map((m, i) => `<button class="chip ${filterMonth === i ? "active" : ""}" data-month-chip="${i}">${m.slice(0, 3)}</button>`).join("")}
        </div>
        ${renderTab()}
      </section>
    </div>`;
  bindShell();
}

function renderAuth(mode = "login", pendingUserId = "") {
  applyTheme();
  document.getElementById("app").innerHTML = `
    <section class="auth-shell">
      <div class="auth-box">
        <div class="auth-copy">
          <div class="login-brand">${logoMark()}<div><strong>Controle Financeiro</strong><span>by Porto</span></div></div>
          <h1>Gestão financeira clara para sua rotina</h1>
          <p>Organize receitas, despesas, carteira, relatórios e acessos compartilhados em uma experiência simples e profissional.</p>
          <div class="login-points">
            <span>Relatórios por ano</span>
            <span>Carteira integrada</span>
            <span>Conta individual ou família</span>
          </div>
          <p class="mini">Acesso demo: admin@demo.com / admin123</p>
          <p class="mini">No GitHub Pages esta versão funciona como app estático; para dados compartilhados entre aparelhos, conecte um banco online.</p>
        </div>
        <div class="auth-panel">
          <div class="tabs">
            <button class="${mode === "login" ? "active" : "ghost"}" data-auth="login">Login</button>
            <button class="${mode === "signup" ? "active" : "ghost"}" data-auth="signup">Criar conta</button>
          </div>
          ${mode === "authorize" ? authAuthorize(pendingUserId) : mode === "signup" ? authSignup() : authLogin()}
        </div>
      </div>
    </section>`;
  document.querySelectorAll("[data-auth]").forEach(b => b.onclick = () => renderAuth(b.dataset.auth));
  bindAuth();
}
function authLogin() {
  return `
    <form id="loginForm" class="grid">
      <label>E-mail<input name="email" type="email" required placeholder="voce@email.com"></label>
      <label>Senha<input name="password" type="password" required placeholder="Sua senha"></label>
      <button>Entrar com e-mail e senha</button>
      <button type="button" class="ghost google-btn" id="googleLogin"><span class="google-mark" aria-hidden="true">G</span> Entrar com conta Google</button>
      <div id="authMsg" class="muted"></div>
    </form>`;
}
function logoMark() {
  return `<div class="brand-mark" aria-label="Logo Controle Financeiro"><span></span></div>`;
}
function authSignup() {
  return `
    <form id="signupForm" class="grid">
      <label>Nome<input name="name" required placeholder="Seu nome"></label>
      <label>E-mail<input name="email" type="email" required placeholder="voce@email.com"></label>
      <label>Senha<input name="password" type="password" required minlength="4" placeholder="Mínimo 4 caracteres"></label>
      <label>Tipo de conta<select name="accountType" id="accountType"><option value="individual">Conta individual</option><option value="family">Conta família/equipe</option></select></label>
      <label class="full">Nome da base<input name="teamName" placeholder="Ex.: Casa, Família Silva ou Empresa"></label>
      <div class="notice mini">Conta individual cria uma base privada. Conta família/equipe permite convidar uma ou mais pessoas para trabalhar com as mesmas informações.</div>
      <button>Criar conta por e-mail</button>
      <button type="button" class="ghost google-btn" id="googleSignup"><span class="google-mark" aria-hidden="true">G</span> Criar com Google</button>
      <div id="authMsg" class="muted"></div>
    </form>`;
}
function authAuthorize(userId) {
  const u = state.users.find(x => x.id === userId);
  const mail = latestMailFor(u?.email);
  return `
    <div class="notice">
      <h2>Bem-vindo, ${u?.name || "usuário"}!</h2>
      <p>${mail?.body || "Enviamos seu e-mail de boas-vindas interativo. Clique abaixo para autorizar a conta, confirmar o e-mail e acessar agora."}</p>
      <button id="authorizeUser" data-user="${u?.id || ""}">Autorizar e acessar</button>
    </div>`;
}
function bindAuth() {
  const login = document.getElementById("loginForm");
  if (login) login.onsubmit = e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(login));
    const u = state.users.find(x => x.email.toLowerCase() === data.email.toLowerCase() && x.password === data.password);
    if (!u) return msg("E-mail ou senha incorretos.");
    if (!u.active) return msg("Esta conta foi desativada pelo administrador.");
    if (!u.confirmed) return renderAuth("authorize", u.id);
    loginUser(u);
  };
  const signup = document.getElementById("signupForm");
  if (signup) signup.onsubmit = e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(signup));
    if (state.users.some(u => u.email.toLowerCase() === data.email.toLowerCase())) return msg("Este e-mail já está cadastrado.");
    const teamId = uid();
    const u = newUser(data.name, data.email, data.password, teamId, "admin", false);
    state.teams.push({ id: teamId, name: data.teamName || defaultTeamName(data), accountType: data.accountType || "individual", ownerId: u.id });
    state.categories[teamId] = cloneDefaultCategories();
    state.users.push(u);
    sendWelcomeMail(u, `${data.accountType === "family" ? "Sua conta família/equipe está pronta para convidar outras pessoas." : "Sua conta individual está pronta e privada."} A base financeira começa vazia. Confirme seu e-mail para acessar imediatamente.`);
    saveState();
    renderAuth("authorize", u.id);
  };
  const googleLogin = document.getElementById("googleLogin");
  if (googleLogin) googleLogin.onclick = () => googleAccess(false);
  const googleSignup = document.getElementById("googleSignup");
  if (googleSignup) googleSignup.onclick = () => googleAccess(true);
  const authorize = document.getElementById("authorizeUser");
  if (authorize) authorize.onclick = () => {
    const user = state.users.find(u => u.id === authorize.dataset.user);
    if (user) {
      user.confirmed = true;
      user.active = true;
      saveState();
      loginUser(user);
    }
  };
}
function googleAccess(create) {
  const email = prompt("Informe o e-mail da conta Google:");
  if (!email) return;
  let u = state.users.find(x => x.email.toLowerCase() === email.toLowerCase());
  if (!u && create) {
    const teamId = uid();
    u = newUser(email.split("@")[0], email, uid(), teamId, "admin", true);
    state.teams.push({ id: teamId, name: `Base de ${u.name}`, accountType: "individual", ownerId: u.id });
    state.categories[teamId] = cloneDefaultCategories();
    state.users.push(u);
    sendWelcomeMail(u, "Conta Google conectada. Sua nova base financeira começa sem dados pré-cadastrados.");
    saveState();
  }
  if (!u) return msg("Conta Google não encontrada. Crie uma conta primeiro.");
  if (!u.active) return msg("Esta conta está desativada.");
  loginUser(u);
}
function newUser(name, email, password, teamId, role = "member", confirmed = true) {
  return { id: uid(), teamId, name, email, password, role, active: true, confirmed, photo: "", preferences: { theme: "ocean", visibleTabs: navItems.map(i => i[0]), baseOn: true, baseOff: false } };
}
function sendWelcomeMail(user, body) {
  state.mail.push({
    id: uid(),
    userId: user.id,
    teamId: user.teamId,
    to: user.email,
    subject: "Bem-vindo ao Financeiro Compartilhado",
    body,
    createdAt: new Date().toLocaleString("pt-BR")
  });
}
function latestMailFor(email) {
  return [...state.mail].reverse().find(m => m.to?.toLowerCase() === email?.toLowerCase());
}
function loginUser(u) {
  currentUser = u;
  state.sessionUserId = u.id;
  saveState();
  render();
}
function msg(text) {
  const el = document.getElementById("authMsg");
  if (el) el.textContent = text;
}
function bindShell() {
  document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { activeTab = b.dataset.tab; render(); });
  document.getElementById("logout").onclick = () => { state.sessionUserId = null; currentUser = null; saveState(); renderAuth(); };
  const teamSwitcher = document.getElementById("teamSwitcher");
  if (teamSwitcher) teamSwitcher.onchange = e => { activeTeamId = e.target.value; render(); };
  document.getElementById("quickYear").onchange = e => { filterYear = Number(e.target.value); render(); };
  document.getElementById("quickMonth").onchange = e => { filterMonth = e.target.value === "all" ? "all" : Number(e.target.value); render(); };
  document.querySelectorAll("[data-month-chip]").forEach(b => b.onclick = () => {
    filterMonth = b.dataset.monthChip === "all" ? "all" : Number(b.dataset.monthChip);
    render();
  });
  bindTab();
}
function teamName(teamId) {
  return state.teams.find(t => t.id === teamId)?.name || "Equipe";
}
function accountTypeLabel(teamId) {
  return state.teams.find(t => t.id === teamId)?.accountType === "individual" ? "Conta individual" : "Conta família/equipe";
}
function defaultTeamName(data) {
  return data.accountType === "family" ? `Família/Equipe de ${data.name}` : `Base de ${data.name}`;
}
function selectedYear() {
  return filterYear;
}
function selectedMonth() {
  return filterMonth;
}
function yearOptions() {
  const years = new Set([todayYear(), ...teamRecords().map(r => Number(r.year))]);
  return [...years].sort((a, b) => b - a).map(y => `<option value="${y}" ${filterYear === y ? "selected" : ""}>${y}</option>`).join("");
}
function recordsFiltered(extra = {}) {
  return teamRecords().filter(r => {
    if (extra.type && r.type !== extra.type) return false;
    if (extra.category && extra.category !== "all" && r.category !== extra.category) return false;
    if (extra.paymentMethod && extra.paymentMethod !== "all" && (r.paymentMethod || "Não informado") !== extra.paymentMethod) return false;
    const year = extra.year ?? selectedYear();
    if (r.year !== year) return false;
    const m = extra.month ?? selectedMonth();
    if (m !== "all" && r.month !== m) return false;
    if (extra.startMonth !== undefined && r.month < Number(extra.startMonth)) return false;
    if (extra.endMonth !== undefined && r.month > Number(extra.endMonth)) return false;
    return true;
  });
}
function totals(records = recordsFiltered()) {
  const income = records.filter(r => r.type === "income").reduce((s, r) => s + Number(r.amount), 0);
  const expenses = records.filter(r => r.type === "expense").reduce((s, r) => s + Number(r.amount), 0);
  return { income, expenses, balance: income - expenses };
}
function renderTab() {
  if (activeTab === "income") return renderRecords("income");
  if (activeTab === "expenses") return renderRecords("expense");
  if (activeTab === "wallet") return renderWallet();
  if (activeTab === "reports") return renderReports();
  if (activeTab === "automation") return renderAutomation();
  if (activeTab === "team") return renderTeam();
  if (activeTab === "settings") return renderSettings();
  if (activeTab === "profile") return renderProfile();
  return renderSummary();
}
function renderSummary() {
  const t = totals();
  const cardsTotal = teamCards().reduce((sum, c) => sum + Number(c.limit || 0), 0);
  const yearly = totals(teamRecords().filter(r => r.year === selectedYear()));
  return `
    <section class="grid">
      <div class="grid summary-grid">
        ${metricCard("Receita do Mês", money(t.income), "Alta de 12,5% vs mês anterior", "green", "income")}
        ${metricCard("Despesa do Mês", money(t.expenses), "Redução de 8,3% vs mês anterior", "red", "expense")}
        ${metricCard("Saldo do Mês", money(t.balance), "Alta de 15,8% vs mês anterior", "blue", "wallet")}
        ${metricCard("Saldo Anual", money(yearly.balance), "Visão consolidada do ano", "purple", "reports")}
        ${metricCard("Total em Cartões", money(cardsTotal), "Soma dos limites cadastrados", "amber", "card")}
        ${metricCard("Bases disponíveis", accessibleTeams().length, "Individual ou família/equipe", "cyan", "base")}
      </div>
      <div class="grid two">
        <div class="panel chart-panel"><div class="panel-head"><h3>Visão Geral do Ano</h3><select id="chartMode" class="no-print"><option value="bar">Barras</option><option value="line">Linhas</option><option value="doughnut">Donut</option><option value="radar">Radar</option></select></div><canvas id="summaryChart"></canvas></div>
        <div class="panel"><h3>Anos disponíveis</h3>${renderYearInfo()}</div>
      </div>
    </section>`;
}
function metricCard(title, value, note, tone, icon) {
  return `<div class="panel stat metric ${tone}"><div class="metric-icon"><span class="metric-symbol ${icon}" aria-hidden="true"></span></div><span>${title}</span><strong>${value}</strong><small>${note}</small></div>`;
}
function renderYearInfo() {
  const byMonth = months.map((m, i) => {
    const rs = teamRecords().filter(r => r.year === selectedYear() && r.month === i);
    const t = totals(rs);
    return `<tr><td>${m}</td><td>${money(t.income)}</td><td>${money(t.expenses)}</td><td>${money(t.balance)}</td></tr>`;
  }).join("");
  return `<table><thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th><th>Saldo</th></tr></thead><tbody>${byMonth}</tbody></table>`;
}
function renderRecords(type) {
  const label = type === "income" ? "Receita" : "Despesa";
  const cats = type === "income" ? teamCategories("income") : teamCategories("expense");
  const rows = recordsFiltered({ type }).map(r => `<tr><td>${r.title}</td><td>${r.category}</td><td>${r.paymentMethod || "Não informado"}</td><td>${months[r.month]}</td><td>${money(r.amount)}</td><td class="actions"><button class="small ghost" data-edit-record="${r.id}">Editar</button><button class="small danger" data-del-record="${r.id}">Excluir</button></td></tr>`).join("");
  const r = editing?.kind === "record" ? state.records.find(x => x.id === editing.id) : null;
  return `
    <section class="grid two">
      <div class="panel">
        <h2>${r ? "Editar" : "Adicionar"} ${label}</h2>
        <form id="recordForm" class="form-grid">
          <input type="hidden" name="id" value="${r?.id || ""}">
          <input type="hidden" name="type" value="${type}">
          <label class="full">Descrição<input name="title" required value="${r?.title || ""}"></label>
          <label>Categoria<select name="category">${cats.map(c => `<option ${r?.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
          <label>Forma de pagamento<select name="paymentMethod">${paymentMethods.map(p => `<option ${r?.paymentMethod === p ? "selected" : ""}>${p}</option>`).join("")}</select></label>
          <label>Mês<select name="month">${months.map((m, i) => `<option value="${i}" ${r?.month === i ? "selected" : ""}>${m}</option>`).join("")}</select></label>
          <label>Ano<input name="year" type="number" value="${r?.year || selectedYear()}" required></label>
          <label>Valor<input name="amount" type="number" min="0" step="0.01" value="${r?.amount || ""}" required></label>
          <button>${r ? "Salvar edição" : "Adicionar registro"}</button>
          ${r ? `<button type="button" class="ghost" id="cancelEdit">Cancelar</button>` : ""}
        </form>
      </div>
      <div class="panel">
        <h2>${type === "income" ? "Receitas lançadas" : "Despesas lançadas"}</h2>
        <table><thead><tr><th>Descrição</th><th>Categoria</th><th>Pagamento</th><th>Mês</th><th>Valor</th><th>Ações</th></tr></thead><tbody>${rows || `<tr><td colspan="6" class="muted">Nenhum registro neste filtro.</td></tr>`}</tbody></table>
      </div>
    </section>`;
}
function renderWallet() {
  const c = editing?.kind === "card" ? state.cards.find(x => x.id === editing.id) : null;
  const model = bankModels.find(m => m.name === c?.model) || bankModels[0];
  const cards = teamCards();
  const totalLimit = cards.reduce((sum, card) => sum + Number(card.limit || 0), 0);
  const categories = new Set(cards.map(card => card.category)).size;
  const rows = cards.map(card => `<div class="wallet-card-item">
    <div class="bank-card" style="background:linear-gradient(135deg, ${card.bg}, ${card.accent})">
      <div class="card-top">
        <div><strong>${card.name}</strong><span>${card.model}</span></div>
        <span class="contactless" aria-hidden="true"></span>
      </div>
      <div class="card-number">•••• •••• •••• ${String(card.id).slice(-4).toUpperCase()}</div>
      <div class="card-bottom">
        <div><span>Categoria</span><strong>${card.category}</strong></div>
        <div><span>Limite</span><strong>${money(card.limit)}</strong></div>
      </div>
    </div>
    <div class="wallet-card-actions"><button class="small ghost" data-edit-card="${card.id}">Editar</button><button class="small danger" data-del-card="${card.id}">Excluir</button></div>
  </div>`).join("");
  return `
    <section class="wallet-layout">
      <div class="panel wallet-main">
        <div class="panel-head">
          <div>
            <h2>Carteira</h2>
            <p class="muted mini">Cartões vinculados às categorias da base ${teamName(activeTeam())}.</p>
          </div>
        </div>
        <div class="wallet-stats">
          <div class="wallet-stat"><span>Cartões</span><strong>${cards.length}</strong></div>
          <div class="wallet-stat"><span>Limite total</span><strong>${money(totalLimit)}</strong></div>
          <div class="wallet-stat"><span>Categorias usadas</span><strong>${categories}</strong></div>
        </div>
        <div class="wallet-grid">${rows || `<div class="empty-state">Nenhum cartão cadastrado. Escolha um modelo de banco no painel ao lado ou personalize as cores.</div>`}</div>
        <div class="notice wallet-sync">As categorias de cartões são sincronizadas com Configurações e aparecem automaticamente nos filtros da Carteira e dos Relatórios.</div>
      </div>
      <aside class="panel wallet-editor">
        <h2>${c ? "Editar cartão" : "Personalizar cartão"}</h2>
        <form id="cardForm" class="form-grid">
          <input type="hidden" name="id" value="${c?.id || ""}">
          <label class="full">Nome do cartão<input name="name" required value="${c?.name || ""}" placeholder="Meu cartão principal"></label>
          <label>Categoria<select name="category">${teamCategories("card").map(x => `<option ${c?.category === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
          <label>Modelo de banco<select name="model" id="bankModel">${bankModels.map(x => `<option ${c?.model === x.name ? "selected" : ""}>${x.name}</option>`).join("")}</select></label>
          <label>Cor principal<input name="bg" type="color" value="${c?.bg || model.bg}"></label>
          <label>Cor secundária<input name="accent" type="color" value="${c?.accent || model.accent}"></label>
          <label>Limite<input name="limit" type="number" min="0" step="0.01" value="${c?.limit || ""}"></label>
          <button>${c ? "Salvar cartão" : "Adicionar cartão"}</button>
          ${c ? `<button type="button" class="ghost" id="cancelEdit">Cancelar</button>` : ""}
        </form>
      </aside>
    </section>`;
}
function renderReports() {
  const cats = [...new Set([...teamCategories("income"), ...teamCategories("expense"), ...teamCategories("card")])];
  const filters = reportFilters();
  const rs = recordsFiltered(filters);
  const t = totals(rs);
  return `
    <section class="grid print-area">
      <div class="panel no-print">
        <h2>Filtros e exportações</h2>
        <div class="form-grid report-filters">
          <label>Categoria<select id="reportCategory"><option value="all">Todas as categorias</option>${cats.map(c => `<option ${filters.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
          <label>Tipo<select id="reportType"><option value="all">Todos os tipos</option><option value="income" ${filters.type === "income" ? "selected" : ""}>Receitas</option><option value="expense" ${filters.type === "expense" ? "selected" : ""}>Despesas</option></select></label>
          <label>Forma de pagamento<select id="reportPayment"><option value="all">Todas</option>${paymentMethods.map(p => `<option ${filters.paymentMethod === p ? "selected" : ""}>${p}</option>`).join("")}</select></label>
          <label>Mês inicial<select id="reportStartMonth">${months.map((m, i) => `<option value="${i}" ${filters.startMonth === i ? "selected" : ""}>${m}</option>`).join("")}</select></label>
          <label>Mês final<select id="reportEndMonth">${months.map((m, i) => `<option value="${i}" ${filters.endMonth === i ? "selected" : ""}>${m}</option>`).join("")}</select></label>
          <div class="toolbar report-actions">
          <button id="printReport">Imprimir</button>
          <button class="secondary" id="pdfReport">Baixar PDF</button>
          <button class="ghost" id="excelReport">Baixar Excel</button>
          <button class="ghost" id="clearReportFilters">Limpar filtros</button>
          </div>
        </div>
      </div>
      <div class="grid three">
        <div class="panel stat"><span>Receitas</span><strong>${money(t.income)}</strong></div>
        <div class="panel stat"><span>Despesas</span><strong>${money(t.expenses)}</strong></div>
        <div class="panel stat"><span>Saldo</span><strong>${money(t.balance)}</strong></div>
      </div>
      <div class="panel"><h2>Gráficos para impressão</h2><canvas id="reportChart"></canvas></div>
      <div class="panel"><h2>Lançamentos filtrados</h2>${recordsTable(rs)}</div>
    </section>`;
}
function reportFilters() {
  const type = sessionStorage.getItem("reportType") || "all";
  return {
    category: sessionStorage.getItem("reportCategory") || "all",
    type: type === "all" ? "" : type,
    paymentMethod: sessionStorage.getItem("reportPayment") || "all",
    startMonth: Number(sessionStorage.getItem("reportStartMonth") ?? 0),
    endMonth: Number(sessionStorage.getItem("reportEndMonth") ?? 11),
    year: selectedYear(),
    month: "all"
  };
}
function recordsTable(rs) {
  return `<table><thead><tr><th>Tipo</th><th>Descrição</th><th>Categoria</th><th>Pagamento</th><th>Mês/Ano</th><th>Valor</th></tr></thead><tbody>${rs.map(r => `<tr><td>${r.type === "income" ? "Receita" : "Despesa"}</td><td>${r.title}</td><td>${r.category}</td><td>${r.paymentMethod || "Não informado"}</td><td>${months[r.month]}/${r.year}</td><td>${money(r.amount)}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">Sem dados para o filtro.</td></tr>`}</tbody></table>`;
}
function renderAutomation() {
  const t = totals(teamRecords().filter(r => r.year === selectedYear()));
  const savingsRate = t.income ? Math.max(0, (t.balance / t.income) * 100) : 0;
  const rules = teamAutomationRules();
  const suggestions = [
    ["Categorização automática", "Sugerir categorias para lançamentos com base no histórico da equipe."],
    ["Alertas inteligentes", "Avisar quando despesas ficarem acima do padrão mensal."],
    ["Metas automáticas", "Criar metas de economia conforme saldo e receita anual."],
    ["Recorrências inteligentes", "Identificar contas recorrentes e preparar lançamentos futuros."],
    ["Lançamento por comprovante", "Preparar leitura de comprovantes quando houver integração com backend."],
    ["Conciliação bancária", "Reservado para importação de extratos e conferência automática."]
  ];
  return `
    <section class="grid">
      <div class="panel ai-hero">
        <div>
          <h2>Automação com IA</h2>
          <p class="muted">Recursos preparados para tornar classificação, alertas e relatórios mais inteligentes. Nesta versão local, as automações funcionam como configurações e simulações; com backend online, podem rodar automaticamente.</p>
        </div>
        <div class="ai-score"><strong>${savingsRate.toFixed(1)}%</strong><span>taxa de economia</span></div>
      </div>
      <div class="grid three">
        ${suggestions.map(([title, text]) => `<div class="panel ai-feature"><span class="ai-dot"></span><h3>${title}</h3><p class="muted">${text}</p><label><input type="checkbox"> Ativar recurso</label></div>`).join("")}
      </div>
      <div class="panel">
        <h2>Regras de automação</h2>
        <form id="automationForm" class="form-grid">
          <label>Quando encontrar texto<input name="match" placeholder="Ex.: mercado, aluguel, salário"></label>
          <label>Aplicar categoria<select name="category">${[...teamCategories("income"), ...teamCategories("expense")].map(c => `<option>${c}</option>`).join("")}</select></label>
          <label>Tipo<select name="type"><option value="expense">Despesa</option><option value="income">Receita</option></select></label>
          <label>Forma de pagamento<select name="payment">${paymentMethods.map(p => `<option>${p}</option>`).join("")}</select></label>
          <button>Salvar regra local</button>
        </form>
        <div class="automation-rules">
          ${rules.map(rule => `<div class="rule-row">
            <div><strong>${rule.match}</strong><span>${rule.type === "income" ? "Receita" : "Despesa"} • ${rule.category} • ${rule.payment}</span></div>
            <button class="small ghost" data-del-rule="${rule.id}">Remover</button>
          </div>`).join("") || `<div class="empty-state compact">Nenhuma regra cadastrada. Crie uma regra para classificar lançamentos automaticamente pelo texto da descrição.</div>`}
        </div>
      </div>
    </section>`;
}
function renderTeam() {
  const teamId = activeTeam();
  const users = state.users.filter(u => u.teamId === teamId);
  const admin = currentUser.role === "admin";
  const team = state.teams.find(t => t.id === teamId);
  const editUser = editing?.kind === "user" ? state.users.find(u => u.id === editing.id && u.teamId === teamId) : null;
  const teamMail = state.mail.filter(m => m.teamId === teamId).slice(-5).reverse();
  return `
    <section class="grid">
      <div class="panel notice"><strong>${accountTypeLabel(teamId)}</strong><br>${team?.accountType === "individual" ? "Esta base é individual. O administrador pode transformar o uso em conjunto adicionando usuários abaixo." : "Esta base permite que uma ou mais pessoas trabalhem juntas com as mesmas informações."}</div>
      <div class="grid two">
        <div class="panel">
        <h2>${editUser ? "Editar usuário" : "Usuários da mesma base"}</h2>
        ${admin ? `<form id="teamUserForm" class="grid">
          <input type="hidden" name="id" value="${editUser?.id || ""}">
          <label>Nome<input name="name" required value="${editUser?.name || ""}"></label>
          <label>E-mail<input name="email" type="email" required value="${editUser?.email || ""}" ${editUser ? "readonly" : ""}></label>
          <label>${editUser ? "Nova senha ou senha atual" : "Senha inicial"}<input name="password" value="${editUser?.password || "123456"}" required></label>
          <label>Perfil<select name="role"><option value="member" ${editUser?.role === "member" ? "selected" : ""}>Usuário</option><option value="admin" ${editUser?.role === "admin" ? "selected" : ""}>Administrador</option></select></label>
          <button>${editUser ? "Salvar usuário" : "Adicionar usuário compartilhando os mesmos dados"}</button>
          ${editUser ? `<button type="button" class="ghost" id="cancelEdit">Cancelar</button>` : ""}
        </form>` : `<div class="notice">Somente administradores podem adicionar, editar ou desativar usuários.</div>`}
        </div>
        <div class="panel">
        <h2>Permissões</h2>
        <table><thead><tr><th>Usuário</th><th>Perfil</th><th>Status</th><th>Ações</th></tr></thead><tbody>${users.map(u => `<tr><td>${u.name}<br><span class="muted mini">${u.email}</span></td><td>${u.role}</td><td>${u.active ? (u.confirmed ? "Ativo" : "Aguardando autorização") : "Desativado"}</td><td class="actions">${admin ? `<button class="small ghost" data-edit-user="${u.id}">Editar</button>${!u.confirmed ? `<button class="small secondary" data-resend-user="${u.id}">Reenviar</button>` : ""}${u.id !== currentUser.id ? `<button class="small ${u.active ? "danger" : "secondary"}" data-toggle-user="${u.id}">${u.active ? "Desativar" : "Ativar"}</button>` : ""}` : "-"}</td></tr>`).join("")}</tbody></table>
        </div>
      </div>
      <div class="panel">
        <h2>E-mails de boas-vindas e autorização</h2>
        ${teamMail.map(m => `<div class="mail-card"><strong>${m.subject}</strong><div class="mini muted">${m.to} • ${m.createdAt}</div><p>${m.body}</p><button class="small ghost" data-open-auth="${m.userId}">Abrir autorização</button></div>`).join("") || `<div class="muted">Nenhum convite enviado ainda.</div>`}
      </div>
      ${admin ? `<div class="panel">
        <h2>Criar outra base</h2>
        <form id="teamForm" class="form-grid">
          <label>Tipo<select name="accountType"><option value="individual">Conta individual</option><option value="family">Conta família/equipe</option></select></label>
          <label>Nome da base<input name="name" required placeholder="Ex.: Casa, Escritório, Família"></label>
          <button>Criar base</button>
        </form>
        <p class="muted mini">Administradores podem alternar as bases no topo da tela e consultar as informações de cada uma.</p>
      </div>` : ""}
    </section>`;
}
function renderSettings() {
  const p = userPrefs();
  const categoryBlocks = [
    ["income", "Receitas"],
    ["expense", "Despesas"],
    ["card", "Cartões"]
  ].map(([type, label]) => `<div class="category-box"><strong>${label}</strong><div class="chips">${teamCategories(type).map(c => `<span class="tag">${c}<button class="tag-x" data-remove-category="${type}|${c}" title="Remover categoria">×</button></span>`).join("")}</div></div>`).join("");
  return `
    <section class="grid">
      <div class="grid two">
        <div class="panel">
        <h2>Tema</h2>
        <form id="settingsForm" class="grid">
          <label>Tema<select name="theme">${Object.entries(themes).map(([id, t]) => `<option value="${id}" ${p.theme === id ? "selected" : ""}>${t.label}</option>`).join("")}</select></label>
          <div class="grid two">${navItems.map(([id, label]) => `<label class="print-keep"><input type="checkbox" name="visibleTabs" value="${id}" ${p.visibleTabs.includes(id) ? "checked" : ""}> ${label}</label>`).join("")}</div>
          ${currentUser.role === "admin" ? `<label><input type="checkbox" name="baseOn" ${p.baseOn ? "checked" : ""}> Base On</label><label><input type="checkbox" name="baseOff" ${p.baseOff ? "checked" : ""}> Base Off</label>` : `<div class="notice">Base On e Base Off ficam disponíveis apenas para administradores.</div>`}
          <button>Salvar preferências</button>
        </form>
        </div>
        <div class="panel"><h2>Prévia das cores</h2>${Object.values(themes).map(t => `<p><span class="theme-preview"><span class="swatch" style="background:${t.primary}"></span><span class="swatch" style="background:${t.secondary}"></span><span class="swatch" style="background:${t.accent}"></span></span> ${t.label}</p>`).join("")}</div>
      </div>
      <div class="panel">
        <h2>Categorias da equipe</h2>
        <form id="categoryForm" class="form-grid">
          <label>Tipo<select name="type"><option value="income">Receita</option><option value="expense">Despesa</option><option value="card">Cartão</option></select></label>
          <label>Nova categoria<input name="name" required placeholder="Ex.: Dividendos"></label>
          <button>Adicionar categoria</button>
        </form>
        <div class="grid three category-grid">${categoryBlocks}</div>
      </div>
      <div class="panel">
        <h2>Acesso online</h2>
        <div class="notice">
          Esta versão abre pelo arquivo do computador. Para acessar online por celular ou outro computador, publique os arquivos em uma hospedagem e conecte uma base de dados online para salvar usuários, equipes, lançamentos, carteira e fotos.
        </div>
        <p class="muted mini">Sem servidor online, os dados ficam salvos no navegador usado por cada pessoa. Com servidor, os usuários convidados passam a ver a mesma base em qualquer lugar.</p>
      </div>
    </section>`;
}
function renderProfile() {
  return `
    <section class="grid two">
      <div class="panel">
        <h2>Foto e dados do perfil</h2>
        <form id="profileForm" class="grid">
          ${avatarHtml(currentUser)}
          <label>Nome<input name="name" value="${currentUser.name}" required></label>
          <label>Foto de perfil<input name="photo" type="file" accept="image/*"></label>
          <button>Salvar perfil</button>
        </form>
      </div>
      <div class="panel"><h2>Conta</h2><p>${currentUser.email}</p><p>${currentUser.confirmed ? "E-mail confirmado" : "Pendente"}</p></div>
    </section>`;
}
function avatarHtml(u) {
  return u.photo ? `<img class="avatar" src="${u.photo}" alt="Foto de ${u.name}">` : `<div class="avatar">${(u.name || "U").slice(0, 1).toUpperCase()}</div>`;
}
function bindTab() {
  const recordForm = document.getElementById("recordForm");
  if (recordForm) recordForm.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(recordForm));
    const rule = findAutomationRule(d.title, d.type);
    const payload = {
      id: d.id || uid(),
      teamId: activeTeam(),
      type: d.type,
      title: d.title,
      category: rule?.category || d.category,
      paymentMethod: rule?.payment || d.paymentMethod || "Não informado",
      month: Number(d.month),
      year: Number(d.year),
      amount: Number(d.amount)
    };
    upsert(state.records, payload);
    editing = null;
    saveState();
    render();
  };
  document.querySelectorAll("[data-edit-record]").forEach(b => b.onclick = () => { editing = { kind: "record", id: b.dataset.editRecord }; render(); });
  document.querySelectorAll("[data-del-record]").forEach(b => b.onclick = () => { state.records = state.records.filter(r => r.id !== b.dataset.delRecord); saveState(); render(); });
  const cardForm = document.getElementById("cardForm");
  if (cardForm) cardForm.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(cardForm));
    const payload = { id: d.id || uid(), teamId: activeTeam(), name: d.name, category: d.category, model: d.model, bg: d.bg, accent: d.accent, limit: Number(d.limit || 0) };
    upsert(state.cards, payload);
    editing = null;
    saveState();
    render();
  };
  const bankModel = document.getElementById("bankModel");
  if (bankModel) bankModel.onchange = () => {
    const m = bankModels.find(x => x.name === bankModel.value);
    document.querySelector("[name='bg']").value = m.bg;
    document.querySelector("[name='accent']").value = m.accent;
  };
  document.querySelectorAll("[data-edit-card]").forEach(b => b.onclick = () => { editing = { kind: "card", id: b.dataset.editCard }; render(); });
  document.querySelectorAll("[data-del-card]").forEach(b => b.onclick = () => { state.cards = state.cards.filter(c => c.id !== b.dataset.delCard); saveState(); render(); });
  const cancel = document.getElementById("cancelEdit");
  if (cancel) cancel.onclick = () => { editing = null; render(); };
  const teamUserForm = document.getElementById("teamUserForm");
  if (teamUserForm) teamUserForm.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(teamUserForm));
    if (d.id) {
      const u = state.users.find(x => x.id === d.id && x.teamId === activeTeam());
      u.name = d.name;
      u.password = d.password;
      u.role = d.role;
      editing = null;
    } else {
      if (state.users.some(u => u.email.toLowerCase() === d.email.toLowerCase())) return alert("E-mail já cadastrado.");
      const user = newUser(d.name, d.email, d.password, activeTeam(), d.role, false);
      state.users.push(user);
      const team = state.teams.find(t => t.id === activeTeam());
      if (team) team.accountType = "family";
      sendWelcomeMail(user, `${currentUser.name} convidou você para compartilhar a mesma base financeira ${teamName(activeTeam())}. Clique em autorizar para confirmar o e-mail e acessar os mesmos dados.`);
    }
    saveState();
    render();
  };
  document.querySelectorAll("[data-edit-user]").forEach(b => b.onclick = () => { editing = { kind: "user", id: b.dataset.editUser }; render(); });
  const teamForm = document.getElementById("teamForm");
  if (teamForm) teamForm.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(teamForm));
    const teamId = uid();
    state.teams.push({ id: teamId, name: d.name, accountType: d.accountType, ownerId: currentUser.id });
    state.categories[teamId] = cloneDefaultCategories();
    currentUser.teamId = teamId;
    activeTeamId = teamId;
    saveState();
    render();
  };
  document.querySelectorAll("[data-resend-user]").forEach(b => b.onclick = () => {
    const user = state.users.find(x => x.id === b.dataset.resendUser);
    sendWelcomeMail(user, `Reenvio do convite: confirme seu e-mail para acessar a base compartilhada ${teamName(activeTeam())}.`);
    saveState();
    render();
  });
  document.querySelectorAll("[data-open-auth]").forEach(b => b.onclick = () => renderAuth("authorize", b.dataset.openAuth));
  document.querySelectorAll("[data-toggle-user]").forEach(b => b.onclick = () => {
    const u = state.users.find(x => x.id === b.dataset.toggleUser);
    u.active = !u.active;
    saveState();
    render();
  });
  const automationForm = document.getElementById("automationForm");
  if (automationForm) automationForm.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(automationForm));
    const match = String(d.match || "").trim();
    if (!match) return;
    state.automationRules ||= [];
    state.automationRules.push({ id: uid(), teamId: activeTeam(), match, category: d.category, type: d.type, payment: d.payment });
    saveState();
    render();
  };
  document.querySelectorAll("[data-del-rule]").forEach(b => b.onclick = () => {
    state.automationRules = state.automationRules.filter(rule => rule.id !== b.dataset.delRule);
    saveState();
    render();
  });
  const settingsForm = document.getElementById("settingsForm");
  if (settingsForm) settingsForm.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(settingsForm);
    currentUser.preferences.theme = fd.get("theme");
    currentUser.preferences.visibleTabs = fd.getAll("visibleTabs");
    if (!currentUser.preferences.visibleTabs.length) currentUser.preferences.visibleTabs = ["summary"];
    if (currentUser.role === "admin") {
      currentUser.preferences.baseOn = fd.has("baseOn");
      currentUser.preferences.baseOff = fd.has("baseOff");
    }
    saveState();
    render();
  };
  const categoryForm = document.getElementById("categoryForm");
  if (categoryForm) categoryForm.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(categoryForm));
    const name = String(d.name || "").trim();
    if (!name) return;
    state.categories[activeTeam()] ||= cloneDefaultCategories();
    state.categories[activeTeam()][d.type] ||= [];
    if (!teamCategories(d.type).some(c => c.toLowerCase() === name.toLowerCase())) {
      state.categories[activeTeam()][d.type].push(name);
    }
    saveState();
    render();
  };
  document.querySelectorAll("[data-remove-category]").forEach(b => b.onclick = () => {
    const [type, name] = b.dataset.removeCategory.split("|");
    if (defaultCategories[type]?.includes(name)) return alert("Categorias padrão ficam disponíveis para novos usuários.");
    state.categories[activeTeam()][type] = (state.categories[activeTeam()][type] || []).filter(c => c !== name);
    saveState();
    render();
  });
  const profileForm = document.getElementById("profileForm");
  if (profileForm) profileForm.onsubmit = e => {
    e.preventDefault();
    currentUser.name = new FormData(profileForm).get("name");
    const file = profileForm.photo.files[0];
    if (!file) {
      saveState();
      return render();
    }
    const reader = new FileReader();
    reader.onload = () => { currentUser.photo = reader.result; saveState(); render(); };
    reader.readAsDataURL(file);
  };
  const reportCategory = document.getElementById("reportCategory");
  if (reportCategory) reportCategory.onchange = () => { sessionStorage.setItem("reportCategory", reportCategory.value); render(); };
  const reportType = document.getElementById("reportType");
  if (reportType) reportType.onchange = () => { sessionStorage.setItem("reportType", reportType.value); render(); };
  const reportPayment = document.getElementById("reportPayment");
  if (reportPayment) reportPayment.onchange = () => { sessionStorage.setItem("reportPayment", reportPayment.value); render(); };
  const reportStartMonth = document.getElementById("reportStartMonth");
  if (reportStartMonth) reportStartMonth.onchange = () => {
    const start = Number(reportStartMonth.value);
    const end = Number(sessionStorage.getItem("reportEndMonth") ?? 11);
    sessionStorage.setItem("reportStartMonth", String(start));
    if (start > end) sessionStorage.setItem("reportEndMonth", String(start));
    render();
  };
  const reportEndMonth = document.getElementById("reportEndMonth");
  if (reportEndMonth) reportEndMonth.onchange = () => {
    const end = Number(reportEndMonth.value);
    const start = Number(sessionStorage.getItem("reportStartMonth") ?? 0);
    sessionStorage.setItem("reportEndMonth", String(end));
    if (end < start) sessionStorage.setItem("reportStartMonth", String(end));
    render();
  };
  document.getElementById("clearReportFilters")?.addEventListener("click", () => {
    ["reportCategory", "reportType", "reportPayment", "reportStartMonth", "reportEndMonth"].forEach(k => sessionStorage.removeItem(k));
    render();
  });
  document.getElementById("printReport")?.addEventListener("click", () => window.print());
  document.getElementById("pdfReport")?.addEventListener("click", exportPdf);
  document.getElementById("excelReport")?.addEventListener("click", exportExcel);
  drawCharts();
}
function upsert(list, item) {
  const index = list.findIndex(x => x.id === item.id);
  if (index >= 0) list[index] = item;
  else list.push(item);
}
function findAutomationRule(title, type) {
  const text = String(title || "").toLowerCase();
  return teamAutomationRules().find(rule => rule.type === type && text.includes(String(rule.match || "").toLowerCase()));
}
function drawCharts() {
  charts.forEach(c => c?.destroy?.());
  charts = [];
  const summary = document.getElementById("summaryChart");
  const report = document.getElementById("reportChart");
  const mode = document.getElementById("chartMode");
  if (mode) mode.onchange = drawCharts;
  if (summary) charts.push(makeChart(summary, mode?.value || "bar"));
  if (report) charts.push(makeChart(report, "bar"));
}
function makeChart(canvas, type) {
  const t = themes[userPrefs().theme] || themes.ocean;
  const data = months.map((_, i) => totals(teamRecords().filter(r => r.year === selectedYear() && r.month === i)));
  const labels = months.map(m => m.slice(0, 3));
  if (!window.Chart) {
    drawSimpleChart(canvas, type, labels, data, t);
    return { destroy: () => canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height) };
  }
  return new Chart(canvas, {
    type,
    data: {
      labels,
      datasets: [
        { label: "Receitas", data: data.map(x => x.income), borderColor: t.accent, backgroundColor: colorAlpha(t.accent, .55) },
        { label: "Despesas", data: data.map(x => x.expenses), borderColor: t.secondary, backgroundColor: colorAlpha(t.secondary, .55) },
        { label: "Saldo", data: data.map(x => x.balance), borderColor: t.primary, backgroundColor: colorAlpha(t.primary, .35) }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
  });
}
function drawSimpleChart(canvas, type, labels, data, theme) {
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(640, rect.width || 640);
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const max = Math.max(1, ...data.flatMap(x => [x.income, x.expenses, Math.abs(x.balance)]));
  const left = 48;
  const bottom = 270;
  const width = canvas.width - 80;
  ctx.strokeStyle = "#d9deea";
  ctx.beginPath();
  ctx.moveTo(left, 20);
  ctx.lineTo(left, bottom);
  ctx.lineTo(canvas.width - 24, bottom);
  ctx.stroke();
  if (type === "doughnut") {
    const total = totals(teamRecords().filter(r => r.year === selectedYear()));
    const values = [total.income, total.expenses, Math.max(0, total.balance)];
    const colors = [theme.accent, theme.secondary, theme.primary];
    let start = -Math.PI / 2;
    values.forEach((value, i) => {
      const angle = values.reduce((s, v) => s + v, 0) ? value / values.reduce((s, v) => s + v, 0) * Math.PI * 2 : 0;
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 145);
      ctx.arc(canvas.width / 2, 145, 95, start, start + angle);
      ctx.fillStyle = colors[i];
      ctx.fill();
      start += angle;
    });
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(canvas.width / 2, 145, 45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const step = width / labels.length;
    data.forEach((point, i) => {
      const x = left + i * step + step * .18;
      const values = [point.income, point.expenses, Math.abs(point.balance)];
      [theme.accent, theme.secondary, theme.primary].forEach((color, j) => {
        const h = values[j] / max * 220;
        ctx.fillStyle = color;
        ctx.fillRect(x + j * step * .2, bottom - h, step * .16, h);
      });
      ctx.fillStyle = "#6b7280";
      ctx.font = "12px Segoe UI";
      ctx.fillText(labels[i], x, bottom + 18);
    });
  }
  ctx.fillStyle = theme.accent;
  ctx.fillRect(52, 292, 14, 10);
  ctx.fillStyle = theme.secondary;
  ctx.fillRect(150, 292, 14, 10);
  ctx.fillStyle = theme.primary;
  ctx.fillRect(250, 292, 14, 10);
  ctx.fillStyle = "#172033";
  ctx.fillText("Receitas", 72, 302);
  ctx.fillText("Despesas", 170, 302);
  ctx.fillText("Saldo", 270, 302);
}
function colorAlpha(hex, alpha) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
function exportPdf() {
  const rs = recordsFiltered(reportFilters());
  if (!window.jspdf) return alert("Biblioteca PDF indisponível. Use imprimir.");
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const t = themes[userPrefs().theme] || themes.ocean;
  const filters = reportFilters();
  const total = totals(rs);
  const cards = teamCards();
  doc.setTextColor(t.primary);
  doc.setFontSize(18);
  doc.text(`Relatório financeiro ${selectedYear()}`, 14, 18);
  doc.setTextColor(20, 20, 20);
  doc.setFontSize(11);
  doc.text(`Receitas: ${money(total.income)} | Despesas: ${money(total.expenses)} | Saldo: ${money(total.balance)}`, 14, 30);
  doc.text(`Período: ${months[filters.startMonth]} a ${months[filters.endMonth]} | Pagamento: ${filters.paymentMethod === "all" ? "Todos" : filters.paymentMethod}`, 14, 36);
  const chartCanvas = document.getElementById("reportChart");
  if (chartCanvas) {
    try {
      doc.addImage(chartCanvas.toDataURL("image/png"), "PNG", 14, 42, 180, 70);
    } catch (_) {}
  }
  let y = chartCanvas ? 122 : 48;
  doc.setTextColor(t.primary);
  doc.text("Lançamentos", 14, y);
  doc.setTextColor(20, 20, 20);
  y += 8;
  rs.slice(0, 25).forEach(r => {
    if (y > 278) {
      doc.addPage();
      y = 18;
    }
    doc.text(`${r.type === "income" ? "Receita" : "Despesa"} - ${r.title} - ${r.category} - ${money(r.amount)}`, 14, y);
    y += 7;
  });
  if (cards.length) {
    if (y > 250) {
      doc.addPage();
      y = 18;
    }
    doc.setTextColor(t.primary);
    doc.text("Carteira", 14, y);
    doc.setTextColor(20, 20, 20);
    y += 8;
    cards.forEach(c => {
      doc.text(`${c.name} - ${c.category} - ${c.model} - Limite ${money(c.limit)}`, 14, y);
      y += 7;
    });
  }
  doc.save(`relatorio-${selectedYear()}.pdf`);
}
function exportExcel() {
  const rs = recordsFiltered(reportFilters());
  const data = reportRows(rs);
  const cards = teamCards().map(c => ({ Nome: c.name, Categoria: c.category, Modelo: c.model, CorPrincipal: c.bg, CorSecundária: c.accent, Limite: c.limit }));
  const annual = months.map((m, i) => {
    const t = totals(teamRecords().filter(r => r.year === selectedYear() && r.month === i));
    return { Mês: m, Receitas: t.income, Despesas: t.expenses, Saldo: t.balance };
  });
  if (!window.XLSX) {
    const csv = [
      "Lançamentos",
      "Tipo,Descrição,Categoria,Pagamento,Mês,Ano,Valor",
      ...data.map(r => Object.values(r).join(",")),
      "",
      "Carteira",
      "Nome,Categoria,Modelo,CorPrincipal,CorSecundária,Limite",
      ...cards.map(r => Object.values(r).join(",")),
      "",
      "Resumo anual",
      "Mês,Receitas,Despesas,Saldo",
      ...annual.map(r => Object.values(r).join(","))
    ].join("\n");
    downloadBlob(csv, `relatorio-${selectedYear()}.csv`, "text/csv");
    return;
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), "Relatório");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cards), "Carteira");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(annual), "Resumo anual");
  XLSX.writeFile(wb, `relatorio-${selectedYear()}.xlsx`);
}
function reportRows(rs) {
  return rs.map(r => ({ Tipo: r.type === "income" ? "Receita" : "Despesa", Descrição: r.title, Categoria: r.category, Pagamento: r.paymentMethod || "Não informado", Mês: months[r.month], Ano: r.year, Valor: r.amount }));
}
function downloadBlob(text, filename, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  a.click();
}

saveState();
render();
