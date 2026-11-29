import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, BarChart3, Bell, Building2, ChevronDown,
  ClipboardList, FileSearch, FolderKanban, LayoutDashboard, LogOut,
  Menu, Moon, Search, Settings, ShieldCheck, Sun, Users, X, Plus,
  RefreshCw, LockKeyhole, FileText, CheckCircle2
} from "lucide-react";

const API = "/api/v1";
const modules = [
  { id: "dashboard", label: "Панели идоракунӣ", icon: LayoutDashboard },
  { id: "tenders", label: "Таҳлили тендерҳо", icon: ClipboardList },
  { id: "companies", label: "Таҳлили ширкатҳо", icon: Building2 },
  { id: "finance", label: "Таҳлили молиявӣ", icon: BarChart3 },
  { id: "documents", label: "Таҳлили ҳуҷҷатҳо", icon: FileSearch },
  { id: "cases", label: "Идоракунии парвандаҳо", icon: FolderKanban },
  { id: "analytics", label: "Харитаи хавфҳо", icon: Activity }
];

async function apiRequest(path, options = {}, token = "") {
  const headers = { ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || `Хатои сервер: ${response.status}`);
  return data;
}

function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const body = new URLSearchParams({ username, password });
      const result = await apiRequest(`${API}/auth/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
      onLogin(result.access_token);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="auth-screen">
    <form className="auth-card" onSubmit={submit}>
      <div className="brand-mark auth-mark"><ShieldCheck size={27}/></div>
      <div className="eyebrow">ANTI-CORRUPTION PLATFORM OF TAJIKISTAN</div>
      <h1>Воридшавӣ ба ACPT</h1>
      <p>Барои идомаи кор маълумоти ҳисоби худро ворид кунед.</p>
      <label>Номи корбар<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} required minLength={4}/></label>
      <label>Парол<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="primary-button" disabled={busy}>{busy ? "Санҷиш..." : "Ворид шудан"}</button>
      <small>Ҳисобҳои нав танҳо баъди тасдиқи администратор фаъол мешаванд.</small>
    </form>
  </div>;
}

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("acpt-token") || "");
  const [user, setUser] = useState(null);
  const [active, setActive] = useState("dashboard");
  const [theme, setTheme] = useState(() => localStorage.getItem("acpt-theme") || "dark");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [indicators, setIndicators] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [showCaseForm, setShowCaseForm] = useState(false);
  const [caseTitle, setCaseTitle] = useState("");
  const [caseDescription, setCaseDescription] = useState("");
  const [caseSeverity, setCaseSeverity] = useState("medium");
  const [selectedCase, setSelectedCase] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceSource, setEvidenceSource] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [users, setUsers] = useState([]);
  const [userRoleDraft, setUserRoleDraft] = useState({});

  const logout = useCallback(() => {
    sessionStorage.removeItem("acpt-token"); setToken(""); setUser(null);
    setIndicators([]); setCases([]);
  }, []);

  const loadData = useCallback(async (authToken) => {
    setLoading(true); setError("");
    try {
      const [me, indicatorData, caseData] = await Promise.all([
        apiRequest(`${API}/auth/me`, {}, authToken),
        apiRequest(`${API}/indicators?limit=100`, {}, authToken),
        apiRequest(`${API}/cases`, {}, authToken).catch(() => [])
      ]);
      setUser(me); setIndicators(indicatorData); setCases(caseData);
      if (me.role === "admin") {
        const userData = await apiRequest(`${API}/admin/users`, {}, authToken);
        setUsers(userData);
      } else { setUsers([]); }
    } catch (err) {
      if (err.message.includes("credentials") || err.message.includes("authentication")) logout();
      setError(err.message);
    } finally { setLoading(false); }
  }, [logout]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("acpt-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (token) { sessionStorage.setItem("acpt-token", token); loadData(token); }
  }, [token, loadData]);

  async function createCase(e) {
    e.preventDefault(); setError(""); setNotice("");
    try {
      await apiRequest(`${API}/cases`, { method: "POST", body: JSON.stringify({ title: caseTitle, description: caseDescription, severity: caseSeverity }) }, token);
      setCaseTitle(""); setCaseDescription(""); setCaseSeverity("medium"); setShowCaseForm(false);
      setNotice("Парванда ба система сабт шуд."); await loadData(token);
    } catch (err) { setError(err.message); }
  }

  async function openEvidence(caseItem) {
    setSelectedCase(caseItem); setEvidence([]); setEvidenceTitle(""); setEvidenceSource(""); setEvidenceNote("");
    try { const rows = await apiRequest(`${API}/cases/${caseItem.id}/evidence`, {}, token); setEvidence(rows); }
    catch (err) { setError(err.message); }
  }

  async function addEvidence(e) {
    e.preventDefault(); if (!selectedCase) return;
    try {
      await apiRequest(`${API}/cases/${selectedCase.id}/evidence`, {method:"POST",body:JSON.stringify({title:evidenceTitle,source_reference:evidenceSource,note:evidenceNote})}, token);
      setEvidenceTitle(""); setEvidenceSource(""); setEvidenceNote("");
      setEvidence(await apiRequest(`${API}/cases/${selectedCase.id}/evidence`,{},token));
      setNotice("Далел ба парванда илова шуд.");
    } catch(err) { setError(err.message); }
  }

  async function updateCase(caseId, patch) {
    try {
      await apiRequest(`${API}/cases/${caseId}`, {method:"PATCH",body:JSON.stringify(patch)}, token);
      setNotice("Маълумоти парванда нав шуд."); await loadData(token);
      if (selectedCase?.id === caseId) setSelectedCase(current => ({...current,...patch}));
    } catch(err) { setError(err.message); }
  }

  async function updateUserRole(userId) {
    const role = userRoleDraft[userId];
    if (!role) return;
    try {
      await apiRequest(`${API}/admin/users/${userId}?role=${encodeURIComponent(role)}`, {method:"PATCH"}, token);
      setNotice("Нақши корбар нав карда шуд."); await loadData(token);
    } catch(err) { setError(err.message); }
  }

  async function activateUser(userId) {
    try {
      await apiRequest(`${API}/admin/users/${userId}/activate`, {method:"POST"}, token);
      setNotice("Ҳисоби корбар фаъол шуд."); await loadData(token);
    } catch(err) { setError(err.message); }
  }

  const filteredIndicators = useMemo(() => indicators.filter(x => [x.title,x.category,x.description,x.source_reference].join(" ").toLowerCase().includes(query.toLowerCase())), [indicators,query]);
  const current = modules.find(item => item.id === active) || (active === "admin" ? { label: "Идоракунии корбарон" } : modules[0]);
  if (!token || !user) return <LoginScreen onLogin={setToken}/>;

  const highCount = indicators.filter(x=>x.risk_level==="high").length;
  const mediumCount = indicators.filter(x=>x.risk_level==="medium").length;
  const metrics = [
    {label:"Нишонаҳои сабтшуда",value:indicators.length,note:"Аз PostgreSQL",icon:ShieldCheck},
    {label:"Хавфи баланд",value:highCount,note:"Нишонаҳои санҷишталаб",icon:AlertTriangle},
    {label:"Парвандаҳои кушода",value:cases.filter(x=>x.status==="open").length,note:"Аз базаи маълумот",icon:FolderKanban},
    {label:"Хавфи миёна",value:mediumCount,note:"Нишонаҳои миёна",icon:Activity}
  ];

  return <div className="app-shell">
    {mobileOpen && <button className="mobile-backdrop" aria-label="Пӯшидани меню" onClick={()=>setMobileOpen(false)}/>}
    <aside className={`sidebar ${mobileOpen?"sidebar-open":""}`}>
      <div className="brand"><div className="brand-mark"><ShieldCheck size={23}/></div><div><strong>ACPT</strong><span>MONITORING PLATFORM</span></div><button className="icon-button close-menu" onClick={()=>setMobileOpen(false)} aria-label="Пӯшидан"><X size={19}/></button></div>
      <div className="workspace-label">АСОСӢ</div>
      <nav className="nav-list">{modules.map(item=>{const Icon=item.icon;return <button key={item.id} className={`nav-item ${active===item.id?"active":""}`} onClick={()=>{setActive(item.id);setMobileOpen(false);}}><Icon size={18}/><span>{item.label}</span></button>;})}
        {user.role==="admin" && <button className={`nav-item ${active==="admin"?"active":""}`} onClick={()=>{setActive("admin");setMobileOpen(false);}}><Users size={18}/><span>Идоракунии корбарон</span></button>}
      </nav>
      <div className="sidebar-bottom"><div className="security-note"><ShieldCheck size={17}/><span>Таҳлил бо далел ва шаффофият</span></div><button className="nav-item"><Settings size={18}/><span>Танзимот</span></button><div className="version">ACPT · v0.3.0</div></div>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left"><button className="icon-button mobile-menu" onClick={()=>setMobileOpen(true)} aria-label="Меню"><Menu size={20}/></button><div className="breadcrumb">ACPT <span>/</span> {current.label}</div></div>
        <div className="topbar-actions"><label className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ҷустуҷӯи нишонаҳо..."/></label><button className="icon-button" onClick={()=>loadData(token)} aria-label="Навсозӣ"><RefreshCw size={17}/></button><button className="icon-button" onClick={()=>setTheme(theme==="dark"?"light":"dark")} aria-label="Тағйири мавзӯъ">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button><button className="profile-button" onClick={logout}><span className="avatar">{user.username.slice(0,1).toUpperCase()}</span><span className="profile-name">{user.username}</span><LogOut size={15}/></button></div>
      </header>
      <section className="content">
        <div className="page-heading"><div><div className="eyebrow">ANTI-CORRUPTION PLATFORM OF TAJIKISTAN</div><h1>{current.label}</h1><p>Маълумоти воқеӣ аз API ва PostgreSQL. Ҳар нишона танҳо барои санҷиши инсонӣ аст.</p></div><div className="demo-badge"><span/> {user.role.toUpperCase()}</div></div>
        {notice && <div className="success-message"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice("")}>×</button></div>}
        {error && <div className="form-error global-error" role="alert">{error}<button onClick={()=>setError("")}>×</button></div>}
        {loading && <div className="loading-line">Маълумот бор шуда истодааст...</div>}
        {active==="dashboard" && <>
          <div className="metric-grid">{metrics.map(m=>{const Icon=m.icon;return <article className="metric-card" key={m.label}><div className="metric-top"><span>{m.label}</span><div className="metric-icon"><Icon size={19}/></div></div><strong>{m.value}</strong><small>{m.note}</small></article>;})}</div>
          <div className="section-grid">
            <article className="panel overview-panel"><div className="panel-heading"><div><h2>Тақсимоти нишонаҳо</h2><p>Аз маълумоти сабтшуда дар база</p></div></div>
              <div className="risk-summary"><div><span className="risk-dot high"/><b>Баланд</b><strong>{highCount}</strong></div><div><span className="risk-dot medium"/><b>Миёна</b><strong>{mediumCount}</strong></div><div><span className="risk-dot low"/><b>Паст</b><strong>{indicators.filter(x=>x.risk_level==="low").length}</strong></div></div>
              <p className="muted-note">Ин ҳисобот танҳо аз нишонаҳое иборат аст, ки ба ACPT ворид шудаанд.</p>
            </article>
            <article className="panel alerts-panel"><div className="panel-heading"><div><h2>Парвандаҳои охирин</h2><p>Аз пойгоҳи маълумот</p></div><button className="text-button" onClick={()=>setActive("cases")}>Ҳамааш →</button></div>
              {cases.slice(0,4).length ? cases.slice(0,4).map(c=><div className="alert-row" key={c.id}><span className={`risk-dot ${c.severity}`}/><div><strong>{c.title}</strong><small>Парвандаи #{c.id}</small></div><b className="risk-label">{c.status==="open"?"Кушода":c.status}</b></div>) : <p className="empty-state">Ҳоло парванда сабт нашудааст.</p>}
            </article>
          </div>
          <IndicatorsTable items={filteredIndicators}/>
        </>}
        {active==="cases" && <article className="panel table-panel">
          <div className="panel-heading"><div><h2>Парвандаҳои санҷишӣ</h2><p>Парвандаҳои воқеан сабтшуда дар PostgreSQL</p></div><button className="primary-button compact" onClick={()=>setShowCaseForm(!showCaseForm)}><Plus size={15}/> Парвандаи нав</button></div>
          {showCaseForm && <form className="case-form" onSubmit={createCase}><label>Номи парванда<input value={caseTitle} onChange={e=>setCaseTitle(e.target.value)} minLength={4} maxLength={180} required/></label><label>Тавсиф<textarea value={caseDescription} onChange={e=>setCaseDescription(e.target.value)} minLength={10} maxLength={5000} required/></label><label>Дараҷаи хавф<select value={caseSeverity} onChange={e=>setCaseSeverity(e.target.value)}><option value="low">Паст</option><option value="medium">Миёна</option><option value="high">Баланд</option></select></label><div className="form-actions"><button className="primary-button compact">Сабт кардан</button><button type="button" className="outline-button" onClick={()=>setShowCaseForm(false)}>Бекор кардан</button></div></form>}
          <div className="table-wrap"><table><thead><tr><th>ID</th><th>Номи парванда</th><th>Дараҷаи хавф</th><th>Ҳолат</th><th>Сана</th><th>Амал</th></tr></thead><tbody>{cases.map(c=><tr key={c.id}><td>#{c.id}</td><td>{c.title}</td><td><span className={`status ${c.severity}-status`}>{c.severity}</span></td><td><span className="status pending">{c.status}</span></td><td>{new Date(c.created_at).toLocaleDateString("tg-TJ")}</td><td><button className="text-button" onClick={()=>openEvidence(c)}>Далелҳо / Тафсилот</button></td></tr>)}</tbody></table></div>
          {selectedCase && <section className="case-detail">
            <div className="panel-heading"><div><h2>Парвандаи #{selectedCase.id}: {selectedCase.title}</h2><p>{selectedCase.description}</p></div><button className="outline-button" onClick={()=>setSelectedCase(null)}>Пӯшидан</button></div>
            <div className="case-controls">
              <label>Марҳилаи парванда<select value={selectedCase.status} onChange={e=>updateCase(selectedCase.id,{status:e.target.value})}><option value="open">Кушода</option><option value="in_review">Дар баррасӣ</option><option value="resolved">Ҳалшуда</option><option value="closed">Баста</option></select></label>
              {["admin","investigator"].includes(user.role) && <label>Масъул<select value={selectedCase.assigned_to||""} onChange={e=>updateCase(selectedCase.id,{assigned_to:e.target.value?Number(e.target.value):null})}><option value="">Масъул таъин нашудааст</option>{users.filter(u=>u.is_active&&["admin","investigator"].includes(u.role)).map(u=><option key={u.id} value={u.id}>{u.username} · {u.role}</option>)}</select></label>}
            </div>
            <h3>Далелҳо ва манбаъҳо</h3>
            <div className="evidence-list">{evidence.map(ev=><div className="evidence-item" key={ev.id}><FileText size={17}/><div><strong>{ev.title}</strong><small>{ev.source_reference}</small><p>{ev.note}</p></div></div>)}{!evidence.length&&<p className="empty-state">Барои ин парванда ҳоло далел сабт нашудааст.</p>}</div>
            {["admin","investigator"].includes(user.role) && <form className="case-form" onSubmit={addEvidence}><h3>Иловаи далели нав</h3><label>Номи далел<input value={evidenceTitle} onChange={e=>setEvidenceTitle(e.target.value)} minLength={3} maxLength={180} required/></label><label>Манбаъ ё рақами ҳуҷҷат<input value={evidenceSource} onChange={e=>setEvidenceSource(e.target.value)} minLength={5} maxLength={500} required/></label><label>Шарҳ<textarea value={evidenceNote} onChange={e=>setEvidenceNote(e.target.value)} minLength={5} maxLength={5000} required/></label><button className="primary-button compact">Сабти далел</button></form>}
          </section>}
          {!cases.length && <p className="empty-state">Парвандаҳо ҳоло вуҷуд надоранд. Барои сохтани парвандаи аввал тугмаи «Парвандаи нав»-ро пахш кунед.</p>}
        </article>}
{active==="admin" && user.role==="admin" && <article className="panel table-panel">
          <div className="panel-heading"><div><h2>Идоракунии корбарон</h2><p>Фаъолсозии ҳисобҳо ва идоракунии нақшҳо</p></div><button className="outline-button" onClick={()=>loadData(token)}><RefreshCw size={14}/> Навсозӣ</button></div>
          <div className="table-wrap"><table><thead><tr><th>ID</th><th>Корбар</th><th>Нақш</th><th>Ҳолат</th><th>Амал</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>#{u.id}</td><td>{u.username}</td><td><select className="inline-select" value={userRoleDraft[u.id]||u.role} onChange={e=>setUserRoleDraft(v=>({...v,[u.id]:e.target.value}))}><option value="viewer">viewer</option><option value="analyst">analyst</option><option value="investigator">investigator</option><option value="admin">admin</option></select></td><td><span className={`status ${u.is_active?"complete":"pending"}`}>{u.is_active?"Фаъол":"Интизор"}</span></td><td><div className="inline-actions">{!u.is_active&&<button className="text-button" onClick={()=>activateUser(u.id)}>Фаъолсозӣ</button>}<button className="text-button" onClick={()=>updateUserRole(u.id)}>Сабти нақш</button></div></td></tr>)}</tbody></table></div>
          {!users.length&&<p className="empty-state">Корбарон ёфт нашуданд.</p>}
        </article>}
                {["tenders","companies","finance","documents","analytics"].includes(active) && <article className="panel module-placeholder"><div className="placeholder-icon"><current.icon size={28}/></div><h2>{current.label}</h2><p>Ин модул дар марҳилаи татбиқ қарор дорад. Пайвасти API ва маълумоти воқеӣ барои ин бахш дар марҳилаи навбатӣ илова мешавад.</p><span className="status pending">Дар марҳилаи таҳия</span></article>}
        {active==="dashboard" && <div className="disclaimer"><ShieldCheck size={17}/><p><strong>Муҳим:</strong> ACPT танҳо нишонаҳои эҳтимолии хавфро муайян мекунад. Натиҷаи алгоритм далели коррупсия ё гунаҳкор будани шахс нест. Ҳар ҳолат бояд аз ҷониби мутахассиси ваколатдор санҷида шавад.</p></div>}
        <footer>© 2026 ACPT · Маълумот аз сервери пайвастшуда · Ҳамаи ҳуқуқҳо ҳифз шудаанд</footer>
      </section>
    </main>
  </div>;
}

function IndicatorsTable({items}) {
  return <article className="panel table-panel"><div className="panel-heading"><div><h2>Нишонаҳои хавфи сабтшуда</h2><p>Рӯйхати нишонаҳо аз API</p></div></div><div className="table-wrap"><table><thead><tr><th>Объект</th><th>Категория</th><th>Сатҳи хавф</th><th>Манбаъ</th><th>Ҳолат</th></tr></thead><tbody>{items.map(x=><tr key={x.id}><td>{x.title}</td><td>{x.category}</td><td><span className={`status ${x.risk_level}-status`}>{x.risk_level}</span></td><td>{x.source_reference}</td><td><span className="status pending">{x.status}</span></td></tr>)}</tbody></table></div>{!items.length&&<p className="empty-state">Нишонаҳо ёфт нашуданд. Маълумот метавонад ҳанӯз ворид нашуда бошад.</p>}</article>;
}

export default App;
