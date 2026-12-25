import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { FolderOpen } from "./utils/icons";
import { apiClient } from "./services/apiClient";
import { LinkCard } from "./components/LinkCard";
import { SearchBar } from "./components/SearchBar";
import { ToastContainer } from "./components/Toast";
import { SyncIndicator } from "./components/SyncIndicator";
import { BackgroundLayer } from "./components/BackgroundLayer";
import { CategoryNav } from "./components/CategoryNav";
import { CommandPalette } from "./components/CommandPalette";
import { Footer } from "./components/Footer";
import { SkeletonLoader } from "./components/SkeletonLoader";
import { useDashboardLogic } from "./hooks/useDashboardLogic";
import { useResponsiveColumns } from "./hooks/useResponsiveColumns";
import { useViewportScale } from "./hooks/useViewportScale";
import { useLanguage } from "./contexts/LanguageContext";

const App: React.FC = () => {
  const { state, actions } = useDashboardLogic();
  const {
    loading,
    categories,
    background,
    cardOpacity,
    themeMode,
    activeCategory,
    activeSubCategoryId,
    maxContainerWidth,
    cardWidth,
    cardHeight,
    iconScale,
    bgBlur,
    gridColumns,
    siteTitle,
    faviconApi,
    footerGithub,
    footerLinks,
    searchEngines,
    navStyle,
    searchStyle,
    isError,
    refetchBootstrap,
  } = state;

  const navigate = useNavigate();
  const { t } = useLanguage();
  const viewportScale = useViewportScale();

  const [cmdOpen, setCmdOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState("全部"); const [limit, setLimit] = useState(30);
  const handleSearchClick = useCallback(() => setCmdOpen(true), []);
  const handleVisit = useCallback((linkId: string) => {
    navigator.sendBeacon("/api/visit", JSON.stringify({ linkId }));
  }, []);
  const handleOpenSettings = useCallback(() => navigate("/admin"), [navigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault();
        setCmdOpen(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Card grid sizes follow admin settings only — no viewport scaling — so
  // browser zoom scales the whole page uniformly like normal content instead
  // of reshaping the grid.
  const scaledCardHeight = cardHeight;
  const scaledCardWidth = cardWidth;
  const scaledMaxContainerWidth = maxContainerWidth;

  const effectiveColumns = useResponsiveColumns(
    gridColumns,
    scaledMaxContainerWidth,
    scaledCardWidth
  );

  useEffect(() => {
    document.title = siteTitle || "小七的小破站";
  }, [siteTitle]);

  // WebDAV lazy-cron: while the page is open, quietly ask the server to run
  // any due scheduled backup (Pages Functions have no cron of their own).
  useEffect(() => {
    const tick = () => {
      void (async () => {
        try {
          if (!(await apiClient.isAuthenticated())) return;
          const d = new Date();
          const p = (n: number) => String(n).padStart(2, "0");
          await apiClient.request("/api/webdav", {
            method: "POST",
            body: JSON.stringify({
              action: "tick",
              localDate: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
              localTime: `${p(d.getHours())}:${p(d.getMinutes())}`,
            }),
          });
        } catch {
          // best-effort; failures surface in the Data tab instead
        }
      })();
    };
    tick();
    const id = setInterval(tick, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // Bootstrap failed and nothing cached: show a retry panel instead of the
  // misleading "no sub-categories" empty state.
  if (isError && categories.length === 0) {
    return (
      <div className="min-h-screen relative flex flex-col items-center justify-center gap-4 px-4">
        <BackgroundLayer background={background} bgBlur={bgBlur} />
        <p className="relative z-10 text-sm text-slate-500 dark:text-white/60">
          {t("load_failed")}
        </p>
        <button
          type="button"
          onClick={() => void refetchBootstrap()}
          className="relative z-10 btn-primary py-2 px-6 rounded-xl text-[11px] font-bold uppercase tracking-widest"
        >
          {t("click_retry")}
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen relative flex flex-col items-center pt-8 md:pt-12 px-4 bg-slate-50 dark:bg-slate-900">
        <BackgroundLayer background={background} bgBlur={bgBlur} />
        <div className="w-full max-w-[1000px] relative z-10">
          <SkeletonLoader
            cardOpacity={cardOpacity}
            themeMode={themeMode}
            maxContainerWidth={scaledMaxContainerWidth}
            cardWidth={scaledCardWidth}
            cardHeight={scaledCardHeight}
            gridColumns={effectiveColumns}
          />
        </div>
      </div>
    );
  }

  const visibleCategory = categories.find((c) => c.id === activeCategory);
  const visibleSubCategory = visibleCategory?.subCategories.find(
    (s) => s.id === activeSubCategoryId
  );

  return (
    <div className="min-h-screen relative font-sans flex flex-col" style={{ background: "#eef2f7", color: "#16283f" }}>
      <ToastContainer />

      <style>{`
        :root {
          --grid-cols: ${effectiveColumns};
        }
      `}</style>

      <style>{`
        .whale{--bg:#eff6fc;--ink:#102c49;--muted:#526f8b;--glass:#ffffffcc;--paper:#fff;--blue:#086ad7;--pale:#eaf4ff;--sea:#abe3fa;--deep:#5cb5f4;--top:#eaf9ff;background:var(--bg);color:var(--ink);font:15px/1.45 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;min-height:100vh}
        .whale *{box-sizing:border-box}
        .whale header{height:241px;background:linear-gradient(170deg,var(--top),var(--sea) 52%,var(--deep));position:relative;overflow:hidden}
        .whale header:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,var(--bg),transparent 36%);pointer-events:none}
        .whale .wrap{max-width:948px;margin:auto;padding:0 18px;position:relative}
        .whale nav{display:flex;align-items:center;height:66px;gap:8px;position:relative;z-index:3}
        .whale nav b{font-size:15px;font-weight:700;margin-right:auto}
        .whale .brand{width:30px;height:30px;background:#087bda;color:#fff;border-radius:10px;display:grid;place-items:center;font-weight:800}
        .whale .round{height:36px;padding:0 14px;border-radius:18px;display:grid;place-items:center;background:var(--glass);border:none;cursor:pointer;color:var(--ink);font-size:13px;font-weight:600}
        .whale h1{font-size:clamp(32px,8.8vw,42px);letter-spacing:-1.2px;margin:17px 0 2px;line-height:1.3;font-weight:800}
        .whale header p{color:var(--muted);font-size:13px;margin:7px 0}
        .whale .stick{position:sticky;top:0;margin-top:-58px;z-index:4;padding:9px 18px 12px;max-width:948px;margin-inline:auto;background:var(--bg)}
        .whale .search{display:flex;align-items:center;height:49px;border-radius:18px;padding:0 16px;gap:9px;background:var(--glass);border:1px solid #fff5;color:var(--muted);box-shadow:0 5px 18px #2d72af12;}
        .whale .search input{min-width:0;flex:1;outline:none;border:none;background:none;font-size:16px;color:var(--ink)}
        .whale .opts{display:flex;gap:5px;margin:15px -3px 0;overflow-x:auto;padding-bottom:2px}
        .whale .opts button{flex:none;font-size:14px;height:36px;padding:0 16px;border-radius:18px;color:var(--muted);font-weight:500;border:none;background:none;cursor:pointer}
        .whale .opts .sel{background:var(--ink);color:var(--paper);font-weight:650}
        .whale .row{display:flex;justify-content:space-between;align-items:center;margin:5px 2px 12px}
        .whale .row b{font-size:17px}.whale .row small{font-weight:500;color:var(--muted);margin-left:7px}
        .whale #list{display:grid;grid-template-columns:1fr;gap:12px;padding-bottom:46px}
        .whale article{content-visibility:auto;contain-intrinsic-size:110px;background:var(--paper);box-shadow:0 5px 18px #3266950a;border-radius:22px;min-width:0;padding:16px;display:flex;flex-direction:column}
        .whale .flex{display:flex;align-items:center;gap:12px}
        .whale .tile{width:46px;height:46px;border-radius:14px;object-fit:cover;flex:none;background:var(--pale)}
        .whale .title{min-width:0;flex:1}
        .whale .title b{font-size:16px;font-weight:650;letter-spacing:-.2px;overflow-wrap:anywhere}
        .whale .data{display:flex;gap:7px;font-size:12px;color:var(--muted);margin-top:3px}
        .whale .get{height:36px;border-radius:20px;background:var(--pale);padding:0 17px;flex:none;color:var(--blue);font-size:14px;font-weight:650;border:none;cursor:pointer}
        .whale .desc{font-size:14px;color:var(--muted);margin:12px 0 0;line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all}
        @media(min-width:700px){.whale #list{grid-template-columns:1fr 1fr}.whale header{height:266px}.whale .stick{margin-top:-34px}.whale h1{margin-top:31px}}
      `}</style>
      <div className="whale">
        <header>
          <div className="wrap">
            <nav>
              <span className="brand">七</span>
              <b>{siteTitle || "小七的小破站"}</b>
              <button className="round" onClick={handleSearchClick}>搜索</button>
              <button className="round" onClick={handleOpenSettings}>后台</button>
            </nav>
            <h1>规则库</h1>
            <p>{categories.reduce((n, c) => n + c.subCategories.reduce((m, s2) => m + s2.items.length, 0), 0)} 条规则 · {categories.length} 个分类</p>
          </div>
        </header>
        <div className="stick">
          <div className="search">
            <span>⌕</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索应用、规则或功能" />
          </div>
          <div className="opts">
            {["全部", ...categories.map((c) => c.title)].map((t2) => (
              <button key={t2} className={catFilter === t2 ? "sel" : ""} onClick={() => { setCatFilter(t2); setLimit(30); }}>{t2}</button>
            ))}
          </div>
        </div>
        <div className="wrap">
          <div className="row"><b>{catFilter}<small>{categories.flatMap((c) => c.subCategories.flatMap((s2) => s2.items.map((i) => ({ ...i, cat: c.title, sub: s2.title })))).filter((i) => (catFilter === "全部" || i.cat === catFilter) && (!query || (i.title + i.description + i.cat + i.sub).toLowerCase().includes(query.toLowerCase()))).length}</small></b></div>
          <div id="list">
            {categories.flatMap((c) => c.subCategories.flatMap((s2) => s2.items.map((i) => ({ ...i, cat: c.title, sub: s2.title }))))
              .filter((i) => (catFilter === "全部" || i.cat === catFilter) && (!query || (i.title + i.description + i.cat + i.sub).toLowerCase().includes(query.toLowerCase())))
              .slice(0, limit).map((i) => (
                <article key={i.id}>
                  <div className="flex">
                    <img className="tile" src={i.icon && i.icon.startsWith("http") ? i.icon.replace("512x512bb","100x100bb") : "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Global.png"} alt="" loading="lazy" />
                    <div className="title">
                      <b>{i.title}</b>
                      <div className="data"><span>{i.cat}</span><span>·</span><span>{i.sub}</span></div>
                    </div>
                    <button className="get" onClick={() => {
                      if (i.cat === "Quantumult X" || i.title === "QuantumultX") {
                        if (!i.url.endsWith(".conf")) {
                          const taskPayload = { task_local: ["0 8 * * * " + i.url + ", tag=" + i.title + ", enabled=true"] };
                          window.location.href = "quantumult-x:///add-resource?remote-resource=" + encodeURIComponent(JSON.stringify(taskPayload));
                          return;
                        }
                        const payload = { rewrite_remote: [i.url + ", tag=" + i.title + ", update-interval=86400, opt-parser=false, enabled=true"] };
                        window.location.href = "quantumult-x:///add-resource?remote-resource=" + encodeURIComponent(JSON.stringify(payload));
                      } else if (i.cat === "Clash" || i.cat === "Clash整配" || i.url.endsWith(".yaml") || i.url.endsWith(".yml")) {
                        window.location.href = "clash://install-config?url=" + encodeURIComponent(i.url) + "&name=" + encodeURIComponent(i.title);
                      } else if (i.cat === "Loon" || i.title === "Loon") {
                        window.location.href = "loon://import?plugin=" + encodeURIComponent(i.url);
                      } else if (i.cat === "Egern" || i.title === "Egern") {
                        window.location.href = "egern:/profiles/new?name=" + encodeURIComponent(i.title) + "&url=" + encodeURIComponent(i.url);
                      } else if (i.cat === "Shadowrocket" || i.title === "Shadowrocket") {
                        window.location.href = "sub://" + btoa(i.url);
                      } else if (i.title === "Surge") {
                        window.location.href = "surge:///install-config?url=" + encodeURIComponent(i.url);
                      } else { window.open(i.url, "_blank"); }
                    }}>{["Quantumult X","Loon","Clash","Egern","Shadowrocket","自维仓库"].includes(i.cat) || /\.(conf|yaml|yml|snippet|plugin|js)$/.test(i.url.split("?")[0]) ? "导入" : "打开"}</button>
                    <button className="get" onClick={(e) => { navigator.clipboard.writeText(i.url); (e.target as HTMLButtonElement).textContent = "已复制"; }}>复制</button>
                  </div>
                  <p className="desc">{(i.description || "").replace(/https?:\/\/\S+/g, "").replace(/\S+@\S+/g, "").trim()}</p>
                </article>
              ))}
          </div>
          <button className="get" style={{display:"block",margin:"0 auto 40px"}} onClick={() => setLimit(limit + 60)}>显示更多</button>
        </div>
      </div>

      

      
    </div>
  );
};

export default App;


