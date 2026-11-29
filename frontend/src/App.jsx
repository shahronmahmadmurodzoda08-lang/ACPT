import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, BarChart3, Bell, Building2, ChevronDown,
  ClipboardList, FileSearch, FolderKanban, LayoutDashboard, Menu,
  Moon, Search, Settings, ShieldCheck, Sun, Users, X
} from "lucide-react";

const modules = [
  { id: "dashboard", label: "Панели идоракунӣ", icon: LayoutDashboard },
  { id: "tenders", label: "Таҳлили тендерҳо", icon: ClipboardList },
  { id: "companies", label: "Таҳлили ширкатҳо", icon: Building2 },
  { id: "finance", label: "Таҳлили молиявӣ", icon: BarChart3 },
  { id: "documents", label: "Таҳлили ҳуҷҷатҳо", icon: FileSearch },
  { id: "cases", label: "Идоракунии парвандаҳо", icon: FolderKanban },
  { id: "analytics", label: "Харитаи хавфҳо", icon: Activity }
];

const metrics = [
  { label: "Санҷишҳои анҷомшуда", value: "128", note: "Маълумоти намоишӣ", icon: ShieldCheck },
  { label: "Нишонаҳои хавф", value: "24", note: "Талабгори санҷиши инсонӣ", icon: AlertTriangle },
  { label: "Парвандаҳои кушода", value: "08", note: "Дар марҳилаи баррасӣ", icon: FolderKanban },
  { label: "Муассисаҳои таҳлилшуда", value: "36", note: "Маълумоти намоишӣ", icon: Building2 }
];

function App() {
  const [active, setActive] = useState("dashboard");
  const [theme, setTheme] = useState(() => localStorage.getItem("acpt-theme") || "dark");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("acpt-theme", theme);
  }, [theme]);

  const current = modules.find((item) => item.id === active) || modules[0];
  const title = current.label;

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" aria-label="Пӯшидани меню" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><ShieldCheck size={23} /></div>
          <div><strong>ACPT</strong><span>MONITORING PLATFORM</span></div>
          <button className="icon-button close-menu" onClick={() => setMobileOpen(false)} aria-label="Пӯшидан"><X size={19} /></button>
        </div>
        <div className="workspace-label">АСОСӢ</div>
        <nav className="nav-list">
          {modules.map((item) => {
            const Icon = item.icon;
            return <button key={item.id} className={`nav-item ${active === item.id ? "active" : ""}`} onClick={() => { setActive(item.id); setMobileOpen(false); }}>
              <Icon size={18} /><span>{item.label}</span>
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="security-note"><ShieldCheck size={17} /><span>Таҳлил бо далел ва шаффофият</span></div>
          <button className="nav-item"><Settings size={18} /><span>Танзимот</span></button>
          <div className="version">ACPT Demo · v0.1.0</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Меню"><Menu size={20} /></button>
            <div className="breadcrumb">ACPT <span>/</span> {title}</div>
          </div>
          <div className="topbar-actions">
            <label className="search-box"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ҷустуҷӯ..." /></label>
            <button className="icon-button" aria-label="Огоҳиномаҳо"><Bell size={18} /><i /></button>
            <button className="icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Тағйири мавзӯъ">
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="profile-button"><span className="avatar">A</span><span className="profile-name">Admin</span><ChevronDown size={15} /></button>
          </div>
        </header>

        <section className="content">
          <div className="page-heading">
            <div><div className="eyebrow">ANTI-CORRUPTION PLATFORM OF TAJIKISTAN</div><h1>{title}</h1>
              <p>Муайянсозӣ ва таҳлили нишонаҳои эҳтимолии хавф бо далелҳои санҷишшаванда.</p></div>
            <div className="demo-badge"><span /> РЕЖИМИ НАМОИШӢ</div>
          </div>

          {active === "dashboard" ? <>
            <div className="metric-grid">
              {metrics.map((metric) => { const Icon = metric.icon; return <article className="metric-card" key={metric.label}>
                <div className="metric-top"><span>{metric.label}</span><div className="metric-icon"><Icon size={19} /></div></div>
                <strong>{metric.value}</strong><small>{metric.note}</small>
              </article>; })}
            </div>
            <div className="section-grid">
              <article className="panel overview-panel">
                <div className="panel-heading"><div><h2>Нишондиҳандаҳои хавф</h2><p>Тақсимоти намунавии натиҷаҳои таҳлил</p></div><span className="period">30 рӯзи охир <ChevronDown size={14} /></span></div>
                <div className="chart-area">
                  <div className="chart-y"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>
                  <div className="chart-bars">
                    {[42, 68, 50, 82, 58, 92, 64, 74, 46, 62, 86, 55].map((h, i) => <div className="bar-column" key={i}><div className="bar" style={{ height: h + "%" }} /></div>)}
                  </div>
                </div>
                <div className="chart-legend"><span><i className="legend-blue" /> Нишонаҳои муайяншуда</span><span><i className="legend-muted" /> Маълумоти намунавӣ</span></div>
              </article>
              <article className="panel alerts-panel">
                <div className="panel-heading"><div><h2>Нишонаҳои охирин</h2><p>Намунаҳои санҷишӣ</p></div><button className="text-button" onClick={() => setActive("cases")}>Ҳамааш <span>→</span></button></div>
                <div className="alert-row"><span className="risk-dot high" /><div><strong>Муҳлати кӯтоҳи тендер</strong><small>Тендери намунавӣ · 2 соат пеш</small></div><b className="risk-label high-text">Баланд</b></div>
                <div className="alert-row"><span className="risk-dot medium" /><div><strong>Такрори ғолибият</strong><small>Ширкати намунавӣ · 5 соат пеш</small></div><b className="risk-label medium-text">Миёна</b></div>
                <div className="alert-row"><span className="risk-dot low" /><div><strong>Фарқияти нарх</strong><small>Ҳуҷҷати намунавӣ · 1 рӯз пеш</small></div><b className="risk-label low-text">Паст</b></div>
              </article>
            </div>
            <article className="panel table-panel">
              <div className="panel-heading"><div><h2>Санҷишҳои охирин</h2><p>Рӯйхати намунавии фаъолияти платформа</p></div><button className="outline-button" onClick={() => setActive("tenders")}>Кушодани таҳлил</button></div>
              <div className="table-wrap"><table><thead><tr><th>Объект</th><th>Навъи таҳлил</th><th>Нишонаи хавф</th><th>Сана</th><th>Ҳолат</th></tr></thead>
                <tbody>
                  <tr><td>Тендери DEMO-001</td><td>Таҳлили тендер</td><td><span className="status high-status">Баланд</span></td><td>30.11.2026</td><td><span className="status pending">Дар баррасӣ</span></td></tr>
                  <tr><td>Ширкати DEMO-014</td><td>Таҳлили ширкат</td><td><span className="status medium-status">Миёна</span></td><td>29.11.2026</td><td><span className="status complete">Санҷида шуд</span></td></tr>
                  <tr><td>Ҳуҷҷати DEMO-022</td><td>Таҳлили ҳуҷҷат</td><td><span className="status low-status">Паст</span></td><td>28.11.2026</td><td><span className="status pending">Дар баррасӣ</span></td></tr>
                </tbody></table></div>
            </article>
            <div className="disclaimer"><ShieldCheck size={17} /><p><strong>Муҳим:</strong> ACPT танҳо нишонаҳои эҳтимолии хавфро муайян мекунад. Натиҷаи алгоритм далели коррупсия ё гунаҳкор будани шахс нест. Ҳар ҳолат бояд аз ҷониби мутахассиси ваколатдор санҷида шавад.</p></div>
          </> : <article className="panel module-placeholder">
            <div className="placeholder-icon"><current.icon size={28} /></div>
            <h2>{title}</h2>
            <p>Ин модул дар марҳилаи таҳия қарор дорад. Дар ин бахш функсияҳои воқеии таҳлил, манбаъҳои маълумот ва сабти далелҳо илова карда мешаванд.</p>
            <span className="status pending">Дар нақшаи таҳия</span>
          </article>}
          <footer>© 2026 ACPT · Версияи намоишӣ · Барои санҷиш бо маълумоти сохта</footer>
        </section>
      </main>
    </div>
  );
}

export default App;
