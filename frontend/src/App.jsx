import { useCallback, useEffect, useMemo, useState } from "react";
import RiskMap from "./MapView.jsx";
import {
  Activity, AlertTriangle, BarChart3, Bell, Building2, ChevronDown,
  ClipboardList, FileSearch, FolderKanban, LayoutDashboard, LogOut,
  Menu, Moon, Search, Settings, ShieldCheck, Sun, Users, X, Plus,
  RefreshCw, LockKeyhole, FileText, CheckCircle2
} from "lucide-react";

const API = `${import.meta.env.VITE_API_BASE_URL || "https://acpt-api.onrender.com"}/api/v1`;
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

function ACPTLogo({ small = false }) {
  return <div className={`brand-mark acpt-logo ${small ? "acpt-logo-small" : ""}`} aria-label="ACPT logo">
    <svg viewBox="0 0 48 48" role="img" aria-hidden="true">
      <path d="M24 3.5 40 9v12.2c0 10.2-6.4 18.3-16 23.3C14.4 39.5 8 31.4 8 21.2V9L24 3.5Z" fill="none" stroke="currentColor" strokeWidth="2.2"/>
      <path d="m15.5 24.5 5.4 5.2 11.8-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M24 9v7" stroke="currentColor" strokeWidth="1.5" opacity=".65"/>
    </svg>
  </div>;
}

function DashboardPortrait() {
  return <div className="dashboard-portrait" aria-label="Намои рамзии шаффофият">
    <div className="portrait-orbit orbit-one"/><div className="portrait-orbit orbit-two"/>
    <svg viewBox="0 0 300 330" role="img" aria-hidden="true">
      <defs><linearGradient id="tower" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f4d38c"/><stop offset="1" stopColor="#b98742"/></linearGradient><linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#a6d6e5"/><stop offset="1" stopColor="#315d79"/></linearGradient></defs>
      <circle cx="153" cy="107" r="72" fill="#d5ae65" opacity=".12"/>
      <path d="M25 285h250" stroke="#d5ae65" strokeWidth="2" opacity=".65"/>
      <path d="M55 285V164h42v121M203 285V142h42v143" fill="#18364c" stroke="#d5ae65" strokeWidth="1.5"/>
      <path d="M64 180h24m-24 18h24m-24 18h24m-24 18h24m-24 18h24m119-128h58l-29-34-29 34Zm7 0v132m44-132v132m-44-105h44m-44 28h44m-44 28h44m-44 28h44" fill="none" stroke="url(#tower)" strokeWidth="3"/>
      <path d="M104 285V117h92v168" fill="#102a40" stroke="#d5ae65" strokeWidth="2"/>
      <path d="M116 132h68v14h-68zm0 29h68v14h-68zm0 29h68v14h-68zm0 29h68v14h-68z" fill="url(#glass)" opacity=".75"/>
      <path d="M141 285v-36a9 9 0 0 1 18 0v36" fill="#d5ae65"/>
      <path d="m150 70 9 18 20 3-14 14 3 20-18-10-18 10 3-20-14-14 20-3z" fill="#f2d69b" opacity=".9"/>
      <path d="M39 265h-9v-27h9m231 27h-9v-27h9" stroke="#d5ae65" strokeWidth="2" fill="none"/>
    </svg>
    <span className="portrait-caption">ШАФФОФИЯ · МАСЪУЛИЯТ · НАЗОРАТ</span>
  </div>;
}

function LoginScreen({ onLogin, onDemo }) {
  const [mode,setMode]=useState("login");
  const [username,setUsername]=useState("");
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [showPassword,setShowPassword]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  async function submit(e) {
    e.preventDefault();setError("");setMessage("");setBusy(true);
    try {
      if(mode==="register"){
        if(password!==confirm) throw new Error("Паролҳо мувофиқат намекунанд.");
        if(password.length<12) throw new Error("Парол бояд на камтар аз 12 аломат дошта бошад.");
        await apiRequest(`${API}/auth/register`,{method:"POST",body:JSON.stringify({username,password})});
        setMessage("Дархости бақайдгирӣ қабул шуд. Ҳисоб баъди фаъолсозии администратор дастрас мешавад.");
        setMode("login");setPassword("");setConfirm("");
      } else {
        const body=new URLSearchParams({username,password});
        const result=await apiRequest(`${API}/auth/token`,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
        onLogin(result.access_token);
      }
    } catch(err){setError(err.message);}
    finally{setBusy(false);}
  }
  return <div className="auth-screen">
    <div className="auth-ambient auth-ambient-one"/><div className="auth-ambient auth-ambient-two"/>
    <div className="auth-layout">
      <aside className="auth-showcase">
        <div className="auth-brand"><ACPTLogo/><div><strong>ACPT</strong><small>ANTI-CORRUPTION PLATFORM</small></div></div>
        <div className="auth-showcase-copy"><span className="auth-kicker"><i/> СИСТЕМАИ ТАҲЛИЛИ РАҚАМӢ</span><h2>Шаффофият.<br/><em>Назорат.</em><br/>Эътимод.</h2><p>Платформаи таҳлил ва мониторинги хавфҳои эҳтимолии коррупсионӣ дар Тоҷикистон.</p></div>
        <div className="auth-feature-list"><div><ShieldCheck/><span><b>Таҳлили шарҳшаванда</b><small>Ҳар нишона бо сабаб ва манбаъ</small></span></div><div><Activity/><span><b>Мониторинги хавф</b><small>Маълумот ва нишондиҳандаҳои санҷишӣ</small></span></div><div><LockKeyhole/><span><b>Дастрасии муҳофизатшуда</b><small>Нақшҳо ва назорати корбарон</small></span></div></div>
        <div className="auth-showcase-footer">ACPT · TAJIKISTAN <span>v0.3</span></div>
      </aside>
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-mobile-brand"><ACPTLogo/><strong>ACPT</strong></div>
        <span className="auth-form-kicker">{mode==="login"?"ХУШ ОМАДЕД":"ҲИСОБИ НАВ"}</span>
        <h1>{mode==="login"?"Воридшавӣ ба система":"Эҷоди ҳисоб"}</h1>
        <p>{mode==="login"?"Барои идомаи кор маълумоти ҳисоби худро ворид кунед.":"Маълумоти худро ворид кунед, то дархости бақайдгирӣ фиристода шавад."}</p>
        <label>Номи корбар<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} required minLength={4} maxLength={60} placeholder="Номи корбар"/></label>
        <label>Парол<div className="auth-password-wrap"><input type={showPassword?"text":"password"} autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode==="register"?12:1} placeholder={mode==="register"?"На камтар аз 12 аломат":"Пароли шумо"}/><button type="button" className="auth-eye" onClick={()=>setShowPassword(v=>!v)} aria-label="Намоиши парол">{showPassword?"Пинҳон":"Намоиш"}</button></div></label>
        {mode==="register"&&<label>Такрори парол<input type={showPassword?"text":"password"} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required placeholder="Паролро такрор кунед"/></label>}
        {error&&<div className="form-error" role="alert">{error}</div>}
        {message&&<div className="success-message" role="status">{message}</div>}
        <button className="primary-button auth-submit" disabled={busy}>{busy?(mode==="login"?"Санҷиш...":"Фиристодан..."):(mode==="login"?"Ворид шудан":"Эҷоди ҳисоб")} <span>→</span></button>
        <div className="auth-switch">{mode==="login"?"Ҳисоб надоред?":"Аллакай ҳисоб доред?"}<button type="button" onClick={()=>{setMode(v=>v==="login"?"register":"login");setError("");setMessage("");}}> {mode==="login"?"Бақайдгирӣ":"Воридшавӣ"}</button></div>
        <div className="auth-divider"><span>ё</span></div>
        <button type="button" className="demo-button" onClick={onDemo}>Кушодани намоиши ACPT <span>→</span></button>
        <small className="auth-footnote">Ҳисоби нав то фаъолсозии администратор маҳдуд мемонад. Тасдиқи Gmail ҳанӯз ба сервер пайваст нашудааст.</small>
      </form>
    </div>
  </div>;
}

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("acpt-token") || "");
  const [user, setUser] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [active, setActive] = useState("dashboard");
  const [theme, setTheme] = useState(() => localStorage.getItem("acpt-theme") || "dark");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [indicators, setIndicators] = useState([]);
  const [tenders, setTenders] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [priceComparisons, setPriceComparisons] = useState([]);
  const [documentFile, setDocumentFile] = useState(null);
  const [documentResult, setDocumentResult] = useState(null);
  const [documentBusy, setDocumentBusy] = useState(false);
  const [showTenderForm, setShowTenderForm] = useState(false);
  const [tenderForm, setTenderForm] = useState({external_id:"",title:"",procuring_entity:"",published_at:"",deadline_at:"",estimated_value:"",source_url:"",requirements_text:"",bidder_count:""});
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
  const [caseHistory, setCaseHistory] = useState([]);
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceSource, setEvidenceSource] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [users, setUsers] = useState([]);
  const [userRoleDraft, setUserRoleDraft] = useState({});

  const enterDemo = () => {
    setDemoMode(true);
    setToken("");
    setUser({ username: "demo_user", role: "analyst" });
    setIndicators([]);
    setCases([]);
    setTenders([{
      id:"public-444467", external_id:"444467",
      title:"Хариди либосҳои рақсӣ, кулер барои об, таҷҳизоти равшанидиҳанда ва пулти микшерӣ",
      procuring_entity:"Муассисаи давлатии Кохи фарҳанги Суғдиён, шаҳри Хуҷанд",
      published_at:"2026-11-26T16:15:00+05:00",
      deadline_at:"2026-12-06T16:15:00+05:00",
      bidder_count:null, estimated_value:null, currency:"TJS",
      source_url:"https://www.eprocurement.gov.tj/en/searchanno",
      risk_score:null, risk_level:"pending", analysis:[],
      source_label:"Портали расмии хариди давлатӣ"
    }]);
    setCompanies([]);
    setPriceComparisons([]);
  };

  const logout = useCallback(() => {
    setDemoMode(false);
    sessionStorage.removeItem("acpt-token"); setToken(""); setUser(null);
    setIndicators([]); setCases([]);
  }, []);

  const loadData = useCallback(async (authToken) => {
    setLoading(true); setError("");
    try {
      const [me, indicatorData, caseData, tenderData, companyData, priceData] = await Promise.all([
        apiRequest(`${API}/auth/me`, {}, authToken),
        apiRequest(`${API}/indicators?limit=100`, {}, authToken),
        apiRequest(`${API}/cases`, {}, authToken).catch(() => []),
        apiRequest(`${API}/tenders?limit=100`, {}, authToken).catch(() => []),
        apiRequest(`${API}/companies/activity?limit=100`, {}, authToken).catch(() => []),
        apiRequest(`${API}/finance/price-comparisons?limit=100`, {}, authToken).catch(() => [])
      ]);
      setUser(me); setIndicators(indicatorData); setCases(caseData); setTenders(tenderData);
      setCompanies(companyData); setPriceComparisons(priceData);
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

  async function createTender(e) {
    e.preventDefault(); setError(""); setNotice("");
    try {
      const payload = {
        ...tenderForm,
        published_at: new Date(tenderForm.published_at).toISOString(),
        deadline_at: new Date(tenderForm.deadline_at).toISOString(),
        estimated_value: tenderForm.estimated_value ? Number(tenderForm.estimated_value) : null,
        bidder_count: tenderForm.bidder_count === "" ? null : Number(tenderForm.bidder_count),
        currency: "TJS"
      };
      await apiRequest(`${API}/tenders`, {method:"POST",body:JSON.stringify(payload)}, token);
      setTenderForm({external_id:"",title:"",procuring_entity:"",published_at:"",deadline_at:"",estimated_value:"",source_url:"",requirements_text:"",bidder_count:""});
      setShowTenderForm(false); setNotice("Тендер сабт ва бо қоидаҳои ACPT таҳлил шуд."); await loadData(token);
    } catch(err) { setError(err.message); }
  }

  async function reanalyzeTender(tenderId) {
    try {
      await apiRequest(`${API}/tenders/${tenderId}/analyze`,{method:"POST"},token);
      setNotice("Таҳлили тендер нав карда шуд."); await loadData(token);
    } catch(err) { setError(err.message); }
  }

  async function analyzeDocument(e) {
    e.preventDefault();
    if (!documentFile) return;
    setError(""); setNotice(""); setDocumentBusy(true); setDocumentResult(null);
    try {
      const body = new FormData();
      body.append("file", documentFile);
      const result = await apiRequest(`${API}/documents/analyze`, { method: "POST", body }, token);
      setDocumentResult(result);
      setNotice("Ҳуҷҷат таҳлил шуд. Натиҷа барои санҷиши мутахассис пешниҳод гардид.");
    } catch (err) { setError(err.message); }
    finally { setDocumentBusy(false); }
  }

  async function openEvidence(caseItem) {
    setSelectedCase(caseItem); setEvidence([]); setCaseHistory([]); setEvidenceTitle(""); setEvidenceSource(""); setEvidenceNote("");
    try {
      const [rows, history] = await Promise.all([
        apiRequest(`${API}/cases/${caseItem.id}/evidence`, {}, token),
        apiRequest(`${API}/cases/${caseItem.id}/history`, {}, token)
      ]);
      setEvidence(rows); setCaseHistory(history);
    } catch (err) { setError(err.message); }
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
  if ((!token && !demoMode) || !user) return <LoginScreen onLogin={setToken} onDemo={enterDemo}/>;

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
        <div className="topbar-actions"><label className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ҷустуҷӯи нишонаҳо..."/></label><button className="icon-button" onClick={()=>demoMode ? setNotice("Намоиши санҷишӣ фаъол аст; маълумот аз база бор карда намешавад.") : loadData(token)} aria-label="Навсозӣ"><RefreshCw size={17}/></button><button className="icon-button" onClick={()=>setTheme(theme==="dark"?"light":"dark")} aria-label="Тағйири мавзӯъ">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button><button className="profile-button" onClick={logout}><span className="avatar">{user.username.slice(0,1).toUpperCase()}</span><span className="profile-name">{user.username}</span><LogOut size={15}/></button></div>
      </header>
      <section className="content">
        <div className="page-heading"><div><div className="eyebrow">ANTI-CORRUPTION PLATFORM OF TAJIKISTAN</div><h1>{current.label}</h1><p>{demoMode ? "Маълумоти намунавӣ барои санҷиши интерфейс. " : "Маълумоти воқеӣ аз API ва PostgreSQL. "}Ҳар нишона танҳо барои санҷиши инсонӣ аст.</p></div><div className="demo-badge"><span/> {user.role.toUpperCase()}</div></div>
        {notice && <div className="success-message"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice("")}>×</button></div>}
        {error && <div className="form-error global-error" role="alert">{error}<button onClick={()=>setError("")}>×</button></div>}
        {loading && <div className="loading-line">Маълумот бор шуда истодааст...</div>}
        {active==="dashboard" && <>
          <section className="dashboard-hero">
            <div className="hero-copy">
              <span className="hero-kicker"><i/> СИСТЕМАИ НАЗОРАТИ РАҚАМӢ</span>
              <h2>Маълумотро бинед.<br/><em>Хавфро пеш аз зарар муайян кунед.</em></h2>
              <p>ACPT маълумоти хариди давлатиро ба нишондиҳандаҳои фаҳмо табдил медиҳад, то мутахассисон ҳолатҳои шубҳанокро сари вақт санҷанд.</p>
              <button className="hero-action" onClick={()=>setActive("tenders")}>Оғози таҳлили тендерҳо <span>↗</span></button>
              <div className="hero-proof"><span><b>{tenders.length}</b> тендери сабтшуда</span><span><b>{cases.length}</b> парвандаи назоратӣ</span></div>
            </div>
            <DashboardPortrait/>
          </section>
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
            <h3>Таърихи амалҳо (Audit Trail)</h3>
            <div className="case-history">{caseHistory.map(event=><div className="case-history-item" key={event.id}><span className="history-marker"/><div><strong>{event.action==="create_case"?"Эҷоди парванда":event.action==="update_case"?"Навсозии парванда":event.action==="add_evidence"?"Иловаи далел":event.action}</strong><small>{new Date(event.created_at).toLocaleString("tg-TJ")} · Корбар #{event.actor_id??"система"}</small>{event.details&&<p>{event.details}</p>}</div></div>)}{!caseHistory.length&&<p className="empty-state">Таърихи амалҳо вуҷуд надорад.</p>}</div>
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
                {active==="tenders" && <article className="panel table-panel">
          <div className="panel-heading"><div><h2>Таҳлили тендерҳо</h2><p>Маълумоти воридшуда ва нишонаҳои хавфи шарҳшаванда</p></div>{["admin","analyst"].includes(user.role)&&<button className="primary-button compact" onClick={()=>setShowTenderForm(v=>!v)}><Plus size={15}/> Тендери нав</button>}</div>
          <section className="official-source-panel">
            <div className="official-source-head"><div><span className="source-live-dot"/> МАНБАИ РАСМӢ</div><small>Портали хариди давлатии Тоҷикистон</small></div>
            <div className="official-source-grid">
              <a href="https://www.eprocurement.gov.tj/en/searchanno" target="_blank" rel="noreferrer"><strong>Эълонҳои тендер</strong><span>Ҷустуҷӯ ва санҷиши эълонҳои нашршуда ↗</span></a>
              <a href="https://www.eprocurement.gov.tj/en/register/contract/index" target="_blank" rel="noreferrer"><strong>Феҳристи шартномаҳо</strong><span>Санҷиши маълумоти шартномаҳо ↗</span></a>
            </div>
            <p>Маълумоти зер аз рӯйхати нашршудаи портали давлатӣ гирифта шудааст. Маълумоти маблағ ва иштирокчиён дастрас набуд; бинобар ин холҳои хавф ҳисоб карда нашудаанд.</p>
          </section>
          {showTenderForm && <form className="case-form tender-form" onSubmit={createTender}>
            <div className="tender-form-grid">
              <label>Рақами тендер<input required minLength={2} maxLength={80} value={tenderForm.external_id} onChange={e=>setTenderForm(v=>({...v,external_id:e.target.value}))}/></label>
              <label>Номи тендер<input required minLength={5} maxLength={240} value={tenderForm.title} onChange={e=>setTenderForm(v=>({...v,title:e.target.value}))}/></label>
              <label>Муассисаи харидор<input required minLength={2} value={tenderForm.procuring_entity} onChange={e=>setTenderForm(v=>({...v,procuring_entity:e.target.value}))}/></label>
              <label>Арзиши тахминӣ (сомонӣ)<input type="number" min="0" step="0.01" value={tenderForm.estimated_value} onChange={e=>setTenderForm(v=>({...v,estimated_value:e.target.value}))}/></label>
              <label>Санаи нашр<input type="datetime-local" required value={tenderForm.published_at} onChange={e=>setTenderForm(v=>({...v,published_at:e.target.value}))}/></label>
              <label>Муҳлати ниҳоӣ<input type="datetime-local" required value={tenderForm.deadline_at} onChange={e=>setTenderForm(v=>({...v,deadline_at:e.target.value}))}/></label>
              <label>Шумораи иштирокчиён<input type="number" min="0" step="1" value={tenderForm.bidder_count} onChange={e=>setTenderForm(v=>({...v,bidder_count:e.target.value}))}/></label>
              <label>Истиноди манбаи аслӣ<input type="url" required placeholder="https://..." value={tenderForm.source_url} onChange={e=>setTenderForm(v=>({...v,source_url:e.target.value}))}/></label>
            </div>
            <label>Матни талаботи тендер<textarea maxLength={12000} value={tenderForm.requirements_text} onChange={e=>setTenderForm(v=>({...v,requirements_text:e.target.value}))} placeholder="Матни талаботро аз манбаи аслӣ ворид кунед..."/></label>
            <div className="form-actions"><button className="primary-button compact">Сабт ва таҳлил</button><button type="button" className="outline-button" onClick={()=>setShowTenderForm(false)}>Бекор кардан</button></div>
          </form>}
          <div className="table-wrap"><table><thead><tr><th>Рақам</th><th>Тендер</th><th>Муассиса</th><th>Иштирокчиён</th><th>Risk Score</th><th>Сатҳ</th><th>Манбаъ</th></tr></thead><tbody>{tenders.map(t=><tr key={t.id}><td>{t.external_id}</td><td>{t.title}</td><td>{t.procuring_entity}</td><td>{t.bidder_count??"—"}</td><td><strong>{t.risk_score??"—"}/100</strong></td><td><span className={`status ${t.risk_level}-status`}>{t.risk_level}</span></td><td><a href={t.source_url} target="_blank" rel="noreferrer">Манбаи аслӣ ↗</a></td></tr>)}</tbody></table></div>
          {!tenders.length&&<p className="empty-state">Ҳоло тендер сабт нашудааст. Барои санҷиш танҳо маълумоти намунавӣ ё манбаи кушодаи иҷозатдодашударо истифода баред.</p>}
          {tenders.map(t=><div className="tender-analysis-card" key={`analysis-${t.id}`}><div className="panel-heading"><div><strong>{t.external_id} · {t.risk_score}/100</strong><p>{t.risk_level==="high"?"Нишонаи хавфи баланд":t.risk_level==="medium"?"Нишонаи хавфи миёна":"Нишонаи хавфи паст"} · {t.analysis?.length||0} қоидаи мувофиқ</p></div>{["admin","analyst"].includes(user.role)&&<button className="text-button" onClick={()=>reanalyzeTender(t.id)}>Аз нав таҳлил</button>}</div>{(t.analysis||[]).map((f,i)=><div className="finding-row" key={`${t.id}-${f.code}-${i}`}><span className="finding-points">+{f.points}</span><div><strong>{f.code}</strong><p>{f.reason}</p></div></div>)}{!t.analysis?.length&&<p className="muted-note">Қоидаҳои санҷидашуда нишонаи хавф наёфтанд. Ин кафолати набудани хавф нест.</p>}<small className="muted-note">Натиҷа танҳо барои санҷиши инсонӣ аст. <a href={t.source_url} target="_blank" rel="noreferrer">Манбаи аслӣ</a></small></div>)}
        </article>}
        {active==="companies" && <article className="panel table-panel">
          <div className="panel-heading"><div><h2>Таҳлили фаъолияти ширкатҳо</h2><p>Ҷамъбасти ғолибиятҳо аз тендерҳои сабтшуда дар ACPT</p></div><button className="outline-button" onClick={()=>loadData(token)}><RefreshCw size={14}/> Навсозӣ</button></div>
          <p className="muted-note">Номҳо танҳо баъди муқаррарсозии фосила ва ҳарфҳои калон/хурд гурӯҳбандӣ мешаванд. Номҳои гуногуни ҳуқуқӣ худкор як ширкат ҳисоб карда намешаванд.</p>
          <div className="table-wrap"><table><thead><tr><th>Ширкат</th><th>Тендерҳои ғолибшуда</th><th>Ҷамъи арзиши сабтшуда</th><th>Асъор</th></tr></thead><tbody>{companies.map((co,i)=><tr key={co.company_name+i}><td><strong>{co.company_name}</strong></td><td>{co.tender_count}</td><td>{co.total_recorded_value??"Ҳисоб нашудааст"}</td><td>{co.currency_consistent?co.currency:"Асъорҳои гуногун"}</td></tr>)}</tbody></table></div>
          {!companies.length&&<p className="empty-state">Маълумоти ғолибони тендерҳо ҳанӯз ворид нашудааст.</p>}
          {companies.map((co,i)=><section className="company-detail" key={co.company_name+i}><h3>{co.company_name} · {co.tender_count} тендер</h3><p className="muted-note">{co.interpretation}</p><div className="company-tender-list">{co.tenders.map(t=><div className="company-tender" key={t.external_id}><div><strong>{t.external_id} · {t.title}</strong><small>{t.procuring_entity} · {t.estimated_value??"Арзиш нест"} {t.currency}</small></div><a href={t.source_url} target="_blank" rel="noreferrer">Манбаъ ↗</a></div>)}</div></section>)}
        </article>}
        {active==="finance" && <article className="panel table-panel">
          <div className="panel-heading"><div><h2>Таҳлили молиявӣ</h2><p>Муқоисаи арзиши тендерҳои дорои унвони якхела ва асъори якхела</p></div><button className="outline-button" onClick={()=>loadData(token)}><RefreshCw size={14}/> Навсозӣ</button></div>
          <p className="muted-note">Барои муқоиса ҳадди ақал 3 сабти муқоисашаванда лозим аст. Фарқияти зиёда аз 50% танҳо барои санҷиши иловагӣ нишон дода мешавад.</p>
          <div className="table-wrap"><table><thead><tr><th>Тендер</th><th>Арзиши сабтшуда</th><th>Медиана</th><th>Фарқият</th><th>Манбаъ</th></tr></thead><tbody>{priceComparisons.map(x=><tr key={x.external_id}><td><strong>{x.external_id}</strong><small className="cell-subtitle">{x.title}</small></td><td>{x.amount} {x.currency}</td><td>{x.group_median} {x.currency}</td><td><span className={`status ${x.deviation_percent>0?"high-status":"medium-status"}`}>{x.deviation_percent>0?"+":""}{x.deviation_percent}%</span></td><td><a href={x.source_url} target="_blank" rel="noreferrer">Манбаъ ↗</a></td></tr>)}</tbody></table></div>
          {!priceComparisons.length&&<p className="empty-state">Ҳоло барои муқоисаи боэътимоди ибтидоӣ ҳадди ақал се тендер бо унвони якхела, асъори якхела ва арзиши сабтшуда лозим аст.</p>}
          {priceComparisons.map(x=><div className="finding-row" key={`fin-${x.external_id}`}><span className="finding-points">{x.deviation_percent>0?"+":""}{x.deviation_percent}%</span><div><strong>{x.external_id} · фарқияти нисбӣ</strong><p>{x.reason}</p><p className="muted-note">{x.disclaimer}</p></div></div>)}
        </article>}
        {active==="documents" && <article className="panel table-panel">
          <div className="panel-heading"><div><h2>Таҳлили ҳуҷҷатҳои PDF</h2><p>Хондани матн ва муайян кардани ибораҳои марбут ба хавф</p></div><span className="status pending">Қоидаҳои шарҳшаванда</span></div>
          <p className="muted-note">Файл то 10 MB, ҳадди аксар 100 саҳифа. Ҳуҷҷатҳои сканшуда ҳоло OCR надоранд. Матни ҳуҷҷат дар сервер нигоҳ дошта намешавад.</p>
          <form className="case-form" onSubmit={analyzeDocument}>
            <label>Интихоби ҳуҷҷати PDF<input type="file" accept="application/pdf,.pdf" onChange={e=>{setDocumentFile(e.target.files?.[0]||null);setDocumentResult(null);}} required /></label>
            <div className="form-actions"><button className="primary-button compact" disabled={!documentFile||documentBusy}>{documentBusy?"Таҳлил идома дорад...":"Оғози таҳлил"}</button></div>
          </form>
          {documentResult && <section className="company-detail"><h3>{documentResult.filename}</h3><p className="muted-note">{documentResult.page_count} саҳифа · {documentResult.character_count} аломати матн</p>
            {documentResult.findings.length ? documentResult.findings.map((f,i)=><div className="finding-row" key={f.code}><span className="finding-points">{i+1}</span><div><strong>{f.code}</strong><p>{f.reason}</p><small>Ибораҳои ёфтшуда: {f.matched_terms.join(", ")}</small></div></div>) : <p className="empty-state">Дар рӯйхати ибораҳои санҷидашуда мувофиқат ёфт нашуд. Ин маънои набудани хавфро надорад.</p>}
            <p className="muted-note">{documentResult.disclaimer}</p>
          </section>}
        </article>}
        {active==="analytics" && <article className="panel table-panel">
          <div className="panel-heading"><div><h2>Харитаи интерактивии Тоҷикистон</h2><p>Шаҳрҳо, маҳаллаҳо ва муассисаҳои ҷамъиятӣ</p></div><span className="status pending">Маълумоти OpenStreetMap</span></div>
          <RiskMap/>
          <div className="disclaimer"><ShieldCheck size={17}/><p>Нишонаҳои харита танҳо ҷойгиршавии объектҳои сабтшударо нишон медиҳанд. Онҳо нишондиҳандаи коррупсия ё хавфи ҳуқуқӣ нестанд. Барои ин мақсад маълумоти санҷидашудаи ACPT бояд алоҳида пайваст шавад.</p></div>
        </article>}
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
