import React, { useEffect, useState, useCallback, useMemo, useDeferredValue, memo } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "./services/apiClient";
import { ToastContainer } from "./components/Toast";
import { BackgroundLayer } from "./components/BackgroundLayer";
import { SkeletonLoader } from "./components/SkeletonLoader";
import { useDashboardLogic } from "./hooks/useDashboardLogic";
import { useResponsiveColumns } from "./hooks/useResponsiveColumns";
import { useLanguage } from "./contexts/LanguageContext";


type WhaleItem = { id: string; title: string; url: string; cat: string; sub: string; iconUrl: string; desc: string; rawDesc: string; label: string; search: string };
const WhaleCard = memo(({ i }: { i: WhaleItem }) => (
  <article>
    <div className="flex">
      <img className="tile" src={i.iconUrl} alt="" loading="lazy" decoding="async" width={46} height={46} onError={(e) => { const t = e.target as HTMLImageElement; if (!t.src.includes("Global.png")) t.src = "/icons/global.png"; }} />
      <div className="title">
        <b>{i.title}</b>
        <div className="data"><span>{i.cat}</span><span>·</span><span>{i.sub}</span></div>
      </div>
      <button className="get" onClick={() => {
        try { navigator.sendBeacon("/api/visit", JSON.stringify({ linkId: i.id })); } catch {}
        if (i.sub === "面板" || i.sub === "共享ID" || (i.cat === "自维仓库" && i.title === "QuantumultX")) { window.open(i.url, "_blank"); return; }
        if (i.cat === "Shadowrocket" || i.title === "Shadowrocket") {
          window.location.href = "shadowrocket://config/add/" + encodeURIComponent(i.url);
        } else if (i.cat === "Quantumult X" || i.title === "QuantumultX") {
          if (!i.url.endsWith(".conf")) {
            const cron = (i.rawDesc.match(/^([0-9*,\/\- ]+?)\s+https?:/) || [])[1] || "0 8 * * *"; const taskPayload = { task_local: [cron + " " + i.url + ", tag=" + i.title + ", enabled=true"] };
            window.location.href = "quantumult-x:///add-resource?remote-resource=" + encodeURIComponent(JSON.stringify(taskPayload));
            return;
          }
          const payload = { rewrite_remote: [i.url + ", tag=" + i.title + ", update-interval=86400, opt-parser=false, enabled=true"] };
          window.location.href = "quantumult-x:///add-resource?remote-resource=" + encodeURIComponent(JSON.stringify(payload));
        } else if (i.cat === "Egern" || i.title === "Egern" || i.title === "Egern DNS") {
          window.location.href = "egern:/profiles/new?name=" + encodeURIComponent(i.title) + "&url=" + encodeURIComponent(i.url);
        } else if (i.cat === "Loon" || i.title === "Loon") {
          window.location.href = "loon://import?" + (i.sub === "插件" ? "plugin=" : "sub=") + encodeURIComponent(i.url);
        } else if (i.cat === "Clash" || i.cat === "Clash整配" || i.title === "Clash" || i.url.endsWith(".yaml") || i.url.endsWith(".yml")) {
          window.location.href = "clash://install-config?url=" + encodeURIComponent(i.url) + "&name=" + encodeURIComponent(i.title);
        } else if (i.title === "Surge") {
          window.location.href = "surge:///install-config?url=" + encodeURIComponent(i.url);
        } else { window.open(i.url, "_blank"); }
      }}>{i.label}</button>
      <button className="get" onClick={async (e) => { const b = e.target as HTMLButtonElement; let ok = false; try { await navigator.clipboard.writeText(i.url); ok = true; } catch { const ta = document.createElement("textarea"); ta.value = i.url; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { ok = document.execCommand("copy"); } catch {} ta.remove(); } b.textContent = ok ? "已复制" : "复制失败"; setTimeout(() => { b.textContent = "复制"; }, 1500); }}>复制</button>
    </div>
    {i.desc ? <p className="desc">{i.desc}</p> : null}
  </article>
));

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

  const [cmdOpen, setCmdOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const handleSearchClick = useCallback(() => { const el = document.getElementById("whale-search") as HTMLInputElement | null; el?.scrollIntoView({ block: "center" }); el?.focus(); }, []);
  const handleVisit = useCallback((linkId: string) => {
    navigator.sendBeacon("/api/visit", JSON.stringify({ linkId }));
  }, []);
  const handleOpenSettings = useCallback(() => navigate("/admin"), [navigate]);
  const [themeChoice, setThemeChoice] = useState(() => { try { return localStorage.getItem("oceanTheme") || "auto"; } catch { return "auto"; } });
  const [themeOpen, setThemeOpen] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const bump = () => setTick((n) => n + 1);
    media.addEventListener("change", bump);
    const timer = setInterval(bump, 60000);
    return () => { media.removeEventListener("change", bump); clearInterval(timer); };
  }, []);
  const resolvedTheme = (() => {
    void tick;
    if (themeChoice === "system") return window.matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "day";
    if (themeChoice !== "auto") return themeChoice;
    const h = new Date().getHours();
    return h < 5 || h >= 19 ? "night" : h < 8 ? "dawn" : h < 17 ? "day" : "dusk";
  })();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        handleSearchClick();
      }
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault();
        handleSearchClick();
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

  const allItems = useMemo<WhaleItem[]>(() => categories.flatMap((c) => c.subCategories.flatMap((s2) => s2.items.map((i) => ({
    id: i.id, title: i.title, url: i.url, cat: c.title, sub: s2.title,
    iconUrl: i.icon && i.icon.startsWith("http") ? i.icon.replace("512x512bb", "100x100bb") : "/icons/global.png",
    desc: (i.description || "").replace(/^[0-9*,\/\- ]+\s+https?:\/\/\S+.*$/, "").replace(/https?:\/\/\S+/g, "").replace(/\S+@\S+/g, "").trim(), rawDesc: i.description || "",
    label: s2.title !== "面板" && s2.title !== "共享ID" && !(c.title === "自维仓库" && i.title === "QuantumultX") && (["Quantumult X","Loon","Clash","Egern","Shadowrocket","自维仓库"].includes(c.title) || /\.(conf|yaml|yml|snippet|plugin|js)$/.test(i.url.split("?")[0])) ? "导入" : "打开",
    search: (i.title + (i.description || "") + c.title + s2.title).toLowerCase(),
  })))), [categories]);
  const totalCount = useMemo(() => categories.filter((c) => c.title !== "最常访问").reduce((n, c) => n + c.subCategories.reduce((m, s2) => m + s2.items.length, 0), 0), [categories]);
  const catTitles = useMemo(() => ["全部", ...categories.map((c) => c.title)], [categories]);
  const activeCat = catFilter ?? categories[0]?.title ?? "全部";
  const visibleItems = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return allItems.filter((i) => (activeCat === "全部" || i.cat === activeCat) && (!q || i.search.includes(q)));
  }, [allItems, activeCat, deferredQuery]);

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

  return (
    <div className="min-h-screen relative font-sans flex flex-col" style={{ background: "#eef2f7", color: "#16283f" }}>
      <ToastContainer />

      <style>{`
        :root {
          --grid-cols: ${effectiveColumns};
        }
      `}</style>

      <style>{`
        .whale{--bg:#eff6fc;--ink:#102c49;--muted:#526f8b;--glass:#ffffffcc;--paper:#fff;--blue:#086ad7;--pale:#eaf4ff;--sea:#abe3fa;--deep:#5cb5f4;--top:#eaf9ff;--wash:#edfaff;--bg2:#e3effa;--edge:#ffffff99;--shade:#3266950a;background:linear-gradient(var(--bg) 0%,var(--bg2) 85%);-webkit-tap-highlight-color:transparent;color:var(--ink);font:15px/1.45 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;min-height:100vh}
        .whale *{box-sizing:border-box}
        .whale header{height:241px;background:linear-gradient(170deg,var(--top),var(--sea) 52%,var(--deep));position:relative;overflow:hidden}
        .whale header:before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 70% 104% at 24% 23%,var(--wash),transparent),repeating-linear-gradient(118deg,transparent 0%,#ffffff0f 6%,transparent 11%,transparent 18%)}
        .whale header:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,var(--bg),transparent 36%);pointer-events:none}
        .whale .wrap{max-width:948px;margin:auto;padding:0 18px;position:relative}
        .whale nav{display:flex;align-items:center;height:66px;gap:8px;position:relative;z-index:3}
        .whale nav b{font-size:15px;font-weight:700;margin-right:auto}
        .whale .brand{width:30px;height:30px;background:#087bda;color:#fff;border-radius:10px;display:grid;place-items:center;font-weight:800}
        .whale .round{height:36px;padding:0 14px;border-radius:18px;display:grid;place-items:center;background:var(--glass);border:none;cursor:pointer;color:var(--ink);font-size:13px;font-weight:600;box-shadow:inset 0 .7px 0 #ffffff47,0 3px 10px #2d72af14;transition:transform .2s}
        .whale h1{font-size:clamp(32px,8.8vw,42px);letter-spacing:-1.2px;margin:17px 0 2px;line-height:1.3;font-weight:800}
        .whale header p{color:var(--muted);font-size:13px;margin:7px 0}
        .whale .stick{position:sticky;top:0;margin-top:-58px;z-index:4;padding:9px 18px 12px;max-width:948px;margin-inline:auto;background:var(--bg)}
        .whale .search{display:flex;align-items:center;height:49px;border-radius:18px;padding:0 16px;gap:9px;background:var(--glass);border:1px solid #fff5;color:var(--muted);box-shadow:0 5px 18px #2d72af12,inset 0 1px 0 #ffffff80}
        .whale .search input{min-width:0;flex:1;outline:none;border:none;background:none;font-size:16px;color:var(--ink)}
        .whale .opts{display:flex;gap:5px;margin:15px -3px 0;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
        .whale .opts button{flex:none;font-size:14px;height:36px;padding:0 16px;border-radius:18px;color:var(--muted);font-weight:500;border:none;background:none;cursor:pointer}
        .whale .opts .sel{background:var(--ink);color:var(--paper);font-weight:650;box-shadow:0 4px 12px #102c4933}
        .whale .opts button{transition:transform .2s}
        .whale .row{display:flex;justify-content:space-between;align-items:center;margin:5px 2px 12px}
        .whale .row b{font-size:17px}.whale .row small{font-weight:500;color:var(--muted);margin-left:7px}
        .whale #list{display:grid;grid-template-columns:1fr;gap:12px;padding-bottom:46px}
        .whale article{content-visibility:auto;contain-intrinsic-size:auto 110px;background:var(--paper);box-shadow:0 5px 15px var(--shade),inset 0 0 0 1px var(--edge);border-radius:22px;min-width:0;padding:16px;display:flex;flex-direction:column}
        .whale .flex{display:flex;align-items:center;gap:12px}
        .whale .tile{width:46px;height:46px;border-radius:14px;object-fit:cover;flex:none;background:#fff;box-shadow:inset 0 1px 1px #ffffff55,0 2px 6px #32669514}
        .whale .title{min-width:0;flex:1}
        .whale .title b{font-size:16px;font-weight:650;letter-spacing:-.2px;overflow-wrap:anywhere}
        .whale .data{display:flex;gap:7px;font-size:12px;color:var(--muted);margin-top:3px}
        .whale .get{height:36px;border-radius:20px;background:var(--pale);padding:0 17px;flex:none;color:var(--blue);font-size:14px;font-weight:650;border:none;cursor:pointer;transition:transform .2s,background .2s}
        .whale button:active{transform:scale(.94)}
        .whale .search:focus-within{outline:2px solid var(--blue)}
        @media(hover:hover){.whale article{transition:transform .2s,box-shadow .2s}.whale article:hover{transform:translateY(-2px);box-shadow:0 8px 26px #1238591b,inset 0 1px var(--edge)}.whale .get:hover{background:var(--blue);color:var(--paper)}}
        .whale .desc{font-size:14px;color:var(--muted);margin:12px 0 0;line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all}
        .whale[data-theme="dawn"]{--top:#ffedd7;--sea:#c7eaef;--deep:#79c1df;--wash:#fff7ee;--bg:#f1f6fa;--bg2:#e8f0f6}
        .whale[data-theme="dusk"]{--top:#ffdcc9;--sea:#fec2b0;--deep:#998adf;--wash:#fff1da;--bg:#f7f3f8;--bg2:#efe9fa;--ink:#312742;--blue:#6848c8;--pale:#f2eeff;--muted:#655973}
        .whale[data-theme="night"]{color-scheme:dark;--bg:#071424;--bg2:#040e1f;--ink:#eff9ff;--muted:#a0bbd0;--glass:#123150d9;--paper:#102339;--blue:#86ceff;--pale:#1a3957;--sea:#0e4365;--deep:#126493;--top:#09162e;--wash:#0a2740;--edge:#a7cfff30;--shade:#020e1a33}
        .whale .veil{position:fixed;inset:0;background:#0b223866;z-index:20}
        .whale .sheet{position:fixed;left:0;right:0;bottom:0;z-index:21;background:var(--paper);color:var(--ink);border-radius:26px 26px 0 0;padding:10px 22px calc(26px + env(safe-area-inset-bottom));max-width:640px;margin:auto;box-shadow:0 -12px 40px #0b223833}
        .whale .grab{width:44px;height:5px;border-radius:3px;background:var(--muted);opacity:.35;margin:2px auto 14px}
        .whale .sheet h2{font-size:21px;margin:0 0 16px;display:flex;justify-content:space-between;align-items:center}
        .whale .sheet .x{width:38px;height:38px;border-radius:50%;background:var(--pale);color:var(--ink);border:none;font-size:17px;cursor:pointer}
        .whale .linkgroup{background:var(--pale);border-radius:20px;padding:4px 18px}
        .whale .linkgroup button{display:flex;width:100%;align-items:center;gap:10px;padding:16px 2px;font-size:16px;color:var(--ink);background:none;border:none;border-bottom:1px solid var(--edge);cursor:pointer;text-align:left}
        .whale .linkgroup button:last-child{border-bottom:none}
        .whale .linkgroup button span{margin:auto;color:var(--muted);font-size:14px}
        .whale .linkgroup button.chosen{color:var(--blue);font-weight:650}
        .whale .sheet p{color:var(--muted);font-size:14px;line-height:1.6}
        @media(min-width:700px){.whale #list{grid-template-columns:1fr 1fr}.whale header{height:266px}.whale .stick{margin-top:-34px}.whale h1{margin-top:31px}}
      `}</style>
      <div className="whale" data-theme={resolvedTheme}>
        <header>
          <div className="wrap">
            <nav>
              <span className="brand">七</span>
              <b>{siteTitle || "小七的小破站"}</b>
              <button className="round" onClick={() => setThemeOpen(true)}>主题</button>
              <button className="round" onClick={handleSearchClick}>搜索</button>
              <button className="round" onClick={handleOpenSettings}>后台</button>
            </nav>
            <h1>配置订阅重写插件规则</h1>
            <p>{totalCount} 条规则 · {categories.filter((c) => c.title !== "最常访问").length} 个分类</p>
          </div>
        </header>
        <div className="stick">
          <div className="search">
            <span>⌕</span>
            <input id="whale-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索应用、规则或功能" />
          </div>
          <div className="opts">
            {catTitles.map((t2) => (
              <button key={t2} className={activeCat === t2 ? "sel" : ""} onClick={() => setCatFilter(t2)}>{t2}</button>
            ))}
          </div>
        </div>
        <div className="wrap">
          <div className="row"><b>{activeCat}<small>{visibleItems.length}</small></b></div>
          <div id="list">
            {visibleItems.map((i) => <WhaleCard key={i.cat + i.id} i={i} />)}
          </div>
        </div>
        {themeOpen ? (<>
          <div className="veil" onClick={() => setThemeOpen(false)} />
          <div className="sheet">
            <div className="grab" />
            <h2>海洋主题<button className="x" onClick={() => setThemeOpen(false)}>✕</button></h2>
            <div className="linkgroup">
              {([["auto","随时间变化"],["system","跟随系统"],["dawn","晨曦浅海"],["day","蔚蓝海域"],["dusk","落日晚霞"],["night","深海极光"]] as const).map(([k,t]) => (
                <button key={k} className={themeChoice === k ? "chosen" : ""} onClick={() => { setThemeChoice(k); try { localStorage.setItem("oceanTheme", k); } catch {} setThemeOpen(false); }}>{t}{k === "auto" ? <span>推荐</span> : null}{themeChoice === k ? "✓" : ""}</button>
              ))}
            </div>
            <p>自动模式按当地时间切换：05:00 晨曦、08:00 蔚蓝、17:00 晚霞、19:00 深海。减少动态效果请使用系统辅助功能。</p>
          </div>
        </>) : null}
      </div>

      

      
    </div>
  );
};

export default App;




