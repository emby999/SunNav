import React, { useState } from "react";
import { Category } from "../types";

interface Props {
  categories: Category[];
  onPick: (catId: string, subId: string, itemId: string) => void;
}

export const SiteSearch: React.FC<Props> = ({ categories, onPick }) => {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const results = query
    ? (categories || []).flatMap((c) =>
        c.subCategories.flatMap((s) =>
          s.items
            .filter((i) => i.title.toLowerCase().includes(query) || i.url.toLowerCase().includes(query))
            .map((i) => ({ cat: c, sub: s, item: i }))
        )
      ).slice(0, 12)
    : [];
  return (
    <div className="w-full max-w-[30rem] mx-auto relative mt-3">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="站内搜索…"
        className="w-full rounded-2xl border border-white/50 dark:border-white/15 bg-white/65 dark:bg-slate-900/65 px-5 py-3 text-slate-800 dark:text-white placeholder-slate-500/60 dark:placeholder-white/30 outline-none focus:border-[var(--theme-primary)]/60"
      />
      {query && (
        <div className="absolute left-0 right-0 mt-2 rounded-2xl overflow-hidden border border-white/50 dark:border-white/15 bg-white/95 dark:bg-slate-900/95 shadow-xl z-[80] text-left">
          {results.length === 0 && <div className="px-5 py-3 text-sm text-slate-500 dark:text-white/50">站内没找到</div>}
          {results.map(({ cat, sub, item }) => (
            <button
              key={item.id}
              className="w-full px-5 py-3 hover:bg-black/5 dark:hover:bg-white/10 flex justify-between gap-3"
              onClick={() => { onPick(cat.id, sub.id, item.id); setQ(""); }}
            >
              <span className="text-slate-800 dark:text-white truncate">{item.title}</span>
              <span className="text-xs text-slate-500 dark:text-white/40 shrink-0">{cat.title} · {sub.title}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
