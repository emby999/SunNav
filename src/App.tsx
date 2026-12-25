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
  const [catFilter, setCatFilter] = useState("全部");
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

      <CategoryNav
        categories={categories}
        activeCategory={activeCategory}
        activeSubCategoryId={activeSubCategoryId}
        onCategoryClick={actions.handleMainCategoryClick}
        onSubCategoryClick={actions.handleSubCategoryClick}
        themeMode={themeMode}
        themeModePreference={actions.themeModePreference}
        cycleThemeMode={actions.cycleThemeMode}
        toggleLanguage={actions.toggleLanguage}
        openSettings={handleOpenSettings}
        onSearchClick={handleSearchClick}
        navStyle={navStyle}
      />

      <CommandPalette
        categories={categories}
        themeMode={themeMode}
        faviconApi={faviconApi}
        searchEngines={searchEngines}
        onCategoryClick={actions.handleMainCategoryClick}
        onSubCategoryClick={actions.handleSubCategoryClick}
        cycleThemeMode={actions.cycleThemeMode}
        toggleLanguage={actions.toggleLanguage}
        navigate={navigate}
        open={cmdOpen}
        onOpenChange={setCmdOpen}
      />

      <div className="mx-auto px-5 flex-1 w-full relative z-[10]" style={{ maxWidth: "1180px", paddingTop: "110px" }}>
        <h1 style={{ fontSize: "42px", fontWeight: 800, color: "#12263f", margin: "10px 0 4px" }}>规则库</h1>
        <div style={{ color: "#7a8ca3", fontSize: "14px" }}>
          {categories.reduce((n, c) => n + c.subCategories.reduce((m, s2) => m + s2.items.length, 0), 0)} 条 · {categories.length} 个分类
        </div>
        <div style={{ position: "sticky", top: 0, background: "#eef2f7", padding: "16px 0 12px", zIndex: 5 }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索应用、规则或功能"
            style={{ width: "100%", padding: "14px 18px", border: "none", borderRadius: "16px", fontSize: "16px", boxShadow: "0 2px 10px rgba(30,60,100,.08)", outline: "none", background: "#fff", color: "#16283f" }} />
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "12px" }}>
            {["全部", ...categories.map((c) => c.title)].map((t2) => (
              <button key={t2} onClick={() => setCatFilter(t2)}
                style={{ border: "none", background: catFilter === t2 ? "#12263f" : "transparent", color: catFilter === t2 ? "#fff" : "#5b718c", padding: "8px 16px", borderRadius: "999px", fontSize: "15px", cursor: "pointer", fontWeight: catFilter === t2 ? 700 : 400 }}>{t2}</button>
            ))}
          </div>
        </div>
        <main className="w-full pb-20">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: "16px" }}>
            {categories.flatMap((c) => c.subCategories.flatMap((s2) => s2.items.map((i) => ({ ...i, cat: c.title, sub: s2.title }))))
              .filter((i) => (catFilter === "全部" || i.cat === catFilter) && (!query || (i.title + i.description + i.cat + i.sub).toLowerCase().includes(query.toLowerCase())))
              .map((i) => (
                <div key={i.id} style={{ background: "#fff", borderRadius: "20px", padding: "18px", boxShadow: "0 2px 12px rgba(30,60,100,.07)" }}>
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <img src={i.icon && i.icon.startsWith("http") ? i.icon : "https://raw.githubusercontent.com/Koolson/Qure/master/IconSet/Color/Global.png"} alt=""
                      style={{ width: "46px", height: "46px", borderRadius: "12px", objectFit: "cover", background: "#eef2f7", flex: "none" }} loading="lazy" />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "17px", color: "#16283f", lineHeight: 1.3 }}>{i.title}</div>
                      <div style={{ color: "#93a5bb", fontSize: "13px", marginTop: "3px" }}>{i.cat} · {i.sub}</div>
                    </div>
                    <button onClick={() => {
                        if (i.cat === "Quantumult X" && i.url.endsWith(".conf")) {
                          const res = encodeURIComponent(JSON.stringify({ rewrite_remote: [i.url + ", tag=" + i.title + ", update-interval=86400, opt-parser=false, enabled=true"] }));
                          window.location.href = "quantumult-x:///add-resource?remote-resource=" + res;
                        } else if (i.cat === "Loon") {
                          window.location.href = "loon://import?plugin=" + encodeURIComponent(i.url);
                        } else { window.open(i.url, "_blank"); }
                      }}
                      style={{ marginLeft: "auto", flex: "none", border: "none", background: "#e3edfb", color: "#1c5fd6", fontWeight: 700, padding: "7px 16px", borderRadius: "999px", cursor: "pointer", fontSize: "14px" }}>导入</button>
                  </div>
                  <div style={{ color: "#66798f", fontSize: "14px", lineHeight: 1.55, marginTop: "12px", wordBreak: "break-all" }}>{i.description || i.url}</div>
                </div>
              ))}
          </div>
        </main>
      </div>

      <SyncIndicator />

      <Footer github={footerGithub} links={footerLinks} />
    </div>
  );
};

export default App;

