"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";
import rawDiscoveryData from "@/src/data/discovery.json";
import {
  DiscoveryData,
  computeCohensKappa,
  computeEvidenceStrength,
  computeRankStability,
  validateDiscoveryJson,
} from "@/lib/discoveryMath";

const OUTCOME_COLORS: Record<string, string> = {
  settled: "#0D9488",
  partly_settled: "#2563EB",
  still_open: "#F97316",
  written_off: "#7C3AED",
  unclear: "#64748B",
};

const TOUR_STEPS = [
  { id: "hero", title: "In 60 seconds", caption: "Start here: the business metric, dataset scale, and top 3 takeaways." },
  { id: "pipeline", title: "How the engine works", caption: "See how 2,500 raw posts shrink to 150 clean items across 7 AI + human steps." },
  { id: "themes", title: "Themes explorer", caption: "Toggle Raw vs Bias-adjusted counts and click any theme to inspect real quotes." },
  { id: "opportunities", title: "Opportunity areas", caption: "Adjust Reach, Impact, Confidence, and Effort sliders to test rank stability." },
  { id: "bias", title: "How we handled bias", caption: "See how we corrected 1-star complaint skew and accounted for quiet UPI settlements." },
  { id: "evidence", title: "AI Evidence Log", caption: "Inspect the 20-item golden set, Cohen's kappa, and 3 human corrections." },
];

export default function DiscoveryEnginePage() {
  const [data, setData] = useState<DiscoveryData>(
    rawDiscoveryData as unknown as DiscoveryData
  );
  const [tourIdx, setTourIdx] = useState<number | null>(null);
  const [activeNav, setActiveNav] = useState<string>("hero");
  const [activeStep, setActiveStep] = useState<number>(1);
  const [sortBy, setSortBy] = useState<"items_kept" | "items_collected">("items_kept");
  const [openQuestion, setOpenQuestion] = useState<string | null>("q1");

  // Themes Explorer & Quote Drawer
  const [biasAdjusted, setBiasAdjusted] = useState<boolean>(true);
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(
    data.themes[0]?.id || null
  );
  const [filterGroupType, setFilterGroupType] = useState<string>("all");
  const [filterMethod, setFilterMethod] = useState<string>("all");
  const [quoteSearch, setQuoteSearch] = useState<string>("");

  // Opportunity Weight Sliders
  const [wReach, setWReach] = useState(1);
  const [wImpact, setWImpact] = useState(1);
  const [wConf, setWConf] = useState(1);
  const [wEffort, setWEffort] = useState(1);
  const [expandedOpp, setExpandedOpp] = useState<string | null>("opp_1");

  // Golden Set Toggles
  const [disagreementsOnly, setDisagreementsOnly] = useState(false);
  const [showBeforeFix, setShowBeforeFix] = useState(false);

  // Load Your Own Data
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  const filteredItems = useMemo(() => {
    return data.items.filter((it) => {
      if (filterGroupType !== "all" && it.group_type !== filterGroupType) return false;
      if (filterMethod !== "all" && it.settlement_method !== filterMethod) return false;
      return true;
    });
  }, [data.items, filterGroupType, filterMethod]);

  const themeStats = useMemo(() => {
    const totalRaw = filteredItems.length || 1;
    const totalWeight = filteredItems.reduce((s, it) => s + (it.weight || 1), 0) || 1;
    return data.themes.map((t) => {
      const matching = filteredItems.filter((it) => it.theme_ids.includes(t.id));
      const rawPct = Math.round((matching.length / totalRaw) * 100);
      const adjWeight = matching.reduce((s, it) => s + (it.weight || 1), 0);
      const adjPct = Math.round((adjWeight / totalWeight) * 100);
      const strength = computeEvidenceStrength(matching, data.sources);
      return {
        ...t,
        count: matching.length,
        rawPct,
        adjPct,
        displayPct: biasAdjusted ? adjPct : rawPct,
        strength,
      };
    });
  }, [data.themes, data.sources, filteredItems, biasAdjusted]);

  const drawerQuotes = useMemo(() => {
    return filteredItems.filter((it) => {
      if (selectedThemeId && !it.theme_ids.includes(selectedThemeId)) return false;
      if (quoteSearch.trim() && !it.text.toLowerCase().includes(quoteSearch.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [filteredItems, selectedThemeId, quoteSearch]);

  const goldenStats = useMemo(() => {
    const fields = ["lifecycle_stage", "primary_theme", "group_type", "settlement_method", "outcome"];
    let totalChecks = 0;
    let totalMatches = 0;
    const perField: Record<string, number> = {};
    const methodPairs: [string, string][] = [];
    const outcomePairs: [string, string][] = [];

    for (const f of fields) {
      let fMatch = 0;
      for (const row of data.golden_set) {
        const lbl = row.labels[f];
        if (!lbl) continue;
        const aiVal = showBeforeFix && lbl.ai_before_fix ? lbl.ai_before_fix : lbl.ai;
        totalChecks++;
        if (lbl.human === aiVal) {
          totalMatches++;
          fMatch++;
        }
        if (f === "settlement_method") methodPairs.push([lbl.human, aiVal]);
        if (f === "outcome") outcomePairs.push([lbl.human, aiVal]);
      }
      perField[f] = data.golden_set.length ? Math.round((fMatch / data.golden_set.length) * 100) : 0;
    }

    return {
      overallPct: totalChecks ? Math.round((totalMatches / totalChecks) * 100) : 0,
      perField,
      methodKappa: computeCohensKappa(methodPairs),
      outcomeKappa: computeCohensKappa(outcomePairs),
    };
  }, [data.golden_set, showBeforeFix]);

  const scoredOpportunities = useMemo(() => {
    const totalWeight = data.items.reduce((s, it) => s + (it.weight || 1), 0) || 1;
    const baseOpps = data.opportunities.map((o) => {
      const matching = data.items.filter((it) =>
        it.theme_ids.some((tid) => o.theme_ids.includes(tid))
      );
      const reach =
        o.reach !== null
          ? o.reach
          : Number((matching.reduce((s, it) => s + (it.weight || 1), 0) / totalWeight).toFixed(2));
      const strength = computeEvidenceStrength(matching, data.sources);
      const conf =
        o.confidence !== null
          ? o.confidence
          : strength === "Strong"
          ? 0.8
          : strength === "Moderate"
          ? 0.5
          : 0.3;
      const score = Number(
        (
          (Math.pow(reach * 10, wReach) *
            Math.pow(o.impact, wImpact) *
            Math.pow(conf, wConf)) /
          Math.pow(o.effort, wEffort)
        ).toFixed(2)
      );
      return { ...o, computedReach: reach, computedConf: conf, strength, score };
    });
    return baseOpps.sort((a, b) => b.score - a.score);
  }, [data.opportunities, data.items, data.sources, wReach, wImpact, wConf, wEffort]);

  const topStability = useMemo(() => {
    if (scoredOpportunities.length === 0) return 0;
    return computeRankStability(
      scoredOpportunities.map((o) => ({
        id: o.id,
        reach: o.computedReach * 10,
        impact: o.impact,
        confidence: o.computedConf,
        effort: o.effort,
      })),
      scoredOpportunities[0].id
    );
  }, [scoredOpportunities]);

  const fastVsSlowData = useMemo(() => {
    const fast = filteredItems.filter((it) => it.time_to_settle === "days");
    const slow = filteredItems.filter(
      (it) => it.time_to_settle === "months" || it.time_to_settle === "never"
    );
    return data.themes
      .map((t) => {
        const fPct = fast.length
          ? Math.round((fast.filter((it) => it.theme_ids.includes(t.id)).length / fast.length) * 100)
          : 0;
        const sPct = slow.length
          ? Math.round((slow.filter((it) => it.theme_ids.includes(t.id)).length / slow.length) * 100)
          : 0;
        return { name: t.name, fast: fPct, slow: -sPct, gap: Math.abs(fPct - sPct) };
      })
      .sort((a, b) => b.gap - a.gap);
  }, [data.themes, filteredItems]);

  const settleMethodData = useMemo(() => {
    const groups = Array.from(new Set(filteredItems.map((it) => it.group_type)));
    return groups.map((gt) => {
      const sub = filteredItems.filter((it) => it.group_type === gt);
      return {
        group: gt,
        upi_direct: sub.filter((i) => i.settlement_method === "upi_direct").length,
        in_app: sub.filter((i) => i.settlement_method === "in_app").length,
        cash: sub.filter((i) => i.settlement_method === "cash").length,
        netted_off: sub.filter((i) => i.settlement_method === "netted_off").length,
      };
    });
  }, [filteredItems]);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateDiscoveryJson(parsed);
        if (!res.valid) {
          setUploadErrors(res.errors);
        } else {
          setUploadErrors([]);
          setData(parsed as DiscoveryData);
        }
      } catch {
        setUploadErrors(["Invalid JSON file."]);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans text-[16px]">
      {/* Sticky Top Nav (HomeLog-style) */}
      <nav className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3">
        <div className="max-w-[1100px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <svg className="w-4 h-4 text-[#7C5DFA]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
              </svg>
            </div>
            <div className="leading-tight">
              <span className="font-bold text-slate-900 text-sm block">Settled</span>
              <span className="text-[11px] font-extrabold text-[#7C5DFA] block">
                By Splitwise
              </span>
              <span className="text-[10px] font-semibold text-slate-500 block">
                AI Discovery Engine
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            {[
              { id: "hero", label: "In 60s" },
              { id: "pipeline", label: "Engine" },
              { id: "sources", label: "Sources" },
              { id: "questions", label: "Q&A" },
              { id: "themes", label: "Themes" },
              { id: "opportunities", label: "Opportunities" },
              { id: "bias", label: "Bias" },
              { id: "evidence", label: "Evidence Log" },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setActiveNav(item.id)}
                className={`transition pb-0.5 border-b-2 ${
                  activeNav === item.id
                    ? "text-[#7C5DFA] border-[#7C5DFA]"
                    : "text-slate-600 border-transparent hover:text-[#7C5DFA]"
                }`}
              >
                {item.label}
              </a>
            ))}
            <button
              onClick={() => setTourIdx(0)}
              className="px-4 py-1.5 rounded-full bg-[#7C5DFA] text-white font-semibold hover:bg-[#6D4AE8] transition"
            >
              Take the 2-minute tour
            </button>
          </div>
        </div>
      </nav>

      {/* 2-minute Tour Caption */}
      {tourIdx !== null && (
        <div className="fixed bottom-4 right-4 z-40 max-w-sm bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-700">
          <p className="text-xs uppercase tracking-wider text-teal-400 font-bold">
            What you&apos;re looking at ({tourIdx + 1}/{TOUR_STEPS.length})
          </p>
          <p className="font-bold text-sm mt-1">{TOUR_STEPS[tourIdx].title}</p>
          <p className="text-xs text-slate-300 mt-1">{TOUR_STEPS[tourIdx].caption}</p>
          <div className="flex items-center justify-between mt-3">
            <button
              onClick={() => setTourIdx(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Exit
            </button>
            <div className="flex gap-2">
              <button
                disabled={tourIdx === 0}
                onClick={() => {
                  const prev = tourIdx - 1;
                  setTourIdx(prev);
                  document.getElementById(TOUR_STEPS[prev].id)?.scrollIntoView({ behavior: "smooth" });
                }}
                className="px-2.5 py-1 rounded bg-slate-800 text-xs disabled:opacity-40"
              >
                Back
              </button>
              <button
                onClick={() => {
                  if (tourIdx + 1 >= TOUR_STEPS.length) setTourIdx(null);
                  else {
                    const nxt = tourIdx + 1;
                    setTourIdx(nxt);
                    document.getElementById(TOUR_STEPS[nxt].id)?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="px-2.5 py-1 rounded bg-teal-600 text-xs font-semibold"
              >
                {tourIdx + 1 >= TOUR_STEPS.length ? "Finish" : "Next"}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-[1100px] mx-auto px-4 py-8 space-y-14">
        {/* 3.1 In 60 seconds */}
        <section id="hero" className="space-y-6">
          <div className="space-y-2">
            <div className="inline-block px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
              {data.meta.business_metric}
            </div>
            <h1 className="text-3xl font-bold text-slate-900">{data.meta.title}</h1>
            <p className="text-sm text-slate-600">
              {data.meta.product_in_focus} · By {data.meta.author} · Window: {data.meta.data_window.from} to {data.meta.data_window.to}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatTile label="Items analysed" value={String(data.items.length)} />
            <StatTile label="Sources" value={String(data.sources.length)} />
            <StatTile label="Golden-set agreement" value={`${goldenStats.overallPct}%`} />
            <StatTile label="Opportunity areas" value={String(data.opportunities.length)} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.headlines.map((h, i) => (
              <div key={i} className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
                <p className="text-sm font-semibold text-slate-900">{h.text}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 font-semibold">
                    Strong
                  </span>
                  <a
                    href="#themes"
                    onClick={() => setSelectedThemeId(h.theme_ids[0] || null)}
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    See evidence →
                  </a>
                </div>
              </div>
            ))}
          </div>

          {scoredOpportunities[0] && (
            <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs uppercase text-teal-400 font-bold">#1 Opportunity (Score: {scoredOpportunities[0].score})</span>
                <p className="font-bold text-base">{scoredOpportunities[0].name}</p>
                <p className="text-xs text-slate-300">{scoredOpportunities[0].impact_reason}</p>
              </div>
              <a href="#opportunities" className="text-xs font-semibold text-teal-300 hover:underline shrink-0">
                Inspect scoring →
              </a>
            </div>
          )}
        </section>

        {/* 3.2 How the engine works */}
        <section id="pipeline" className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Seven steps turn 2,500 noisy public posts into four ranked opportunities.
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.pipeline.map((p) => (
              <button
                key={p.step}
                onClick={() => setActiveStep(p.step)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  activeStep === p.step
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {p.step}. {p.name} ({p.items_in} → {p.items_out})
              </button>
            ))}
          </div>
          {data.pipeline
            .filter((p) => p.step === activeStep)
            .map((p) => (
              <div key={p.step} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2 text-sm">
                <p className="font-bold text-slate-900">{p.name}</p>
                <p className="text-slate-600">{p.what_happens}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="font-bold">🤖 AI Role:</span> {p.ai_role}
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="font-bold">👤 Human Check:</span> {p.human_check}
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="font-bold">Before:</span> {p.example_before}
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <span className="font-bold">After:</span> {p.example_after}
                  </div>
                </div>
              </div>
            ))}
        </section>

        {/* 3.3 Sources & volume */}
        <section id="sources" className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            We collected data from seven public source types while excluding private chats and PII.
          </h2>
          <div className="flex gap-2 text-xs">
            <button onClick={() => setSortBy("items_kept")} className="px-3 py-1 rounded bg-white border border-slate-200 font-semibold">
              Sort by Kept
            </button>
            <button onClick={() => setSortBy("items_collected")} className="px-3 py-1 rounded bg-white border border-slate-200 font-semibold">
              Sort by Collected
            </button>
          </div>
          <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3">Source</th>
                  <th className="p-3">Access</th>
                  <th className="p-3">Collected</th>
                  <th className="p-3">Kept</th>
                  <th className="p-3">Known Bias</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...data.sources]
                  .sort((a, b) => b[sortBy] - a[sortBy])
                  .map((s) => (
                    <tr key={s.id}>
                      <td className="p-3 font-semibold">{s.name}</td>
                      <td className="p-3 text-slate-600">{s.access_method}</td>
                      <td className="p-3">{s.items_collected}</td>
                      <td className="p-3 font-bold text-teal-700">{s.items_kept}</td>
                      <td className="p-3 text-slate-600">{s.known_bias}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.sources} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={160} tick={{ fontSize: 11 }} />
                <RechartsTooltip />
                <Bar dataKey="items_kept" fill="#0D9488" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3.4 What people told us */}
        <section id="questions" className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">
            Nine research questions trace why balances stay open even when paying is easy.
          </h2>
          {data.questions.map((q) => {
            const isOpen = openQuestion === q.id;
            return (
              <div key={q.id} className="rounded-xl bg-white border border-slate-200 overflow-hidden">
                <button
                  onClick={() => setOpenQuestion(isOpen ? null : q.id)}
                  className="w-full p-4 text-left flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-bold text-sm text-slate-900">{q.question}</p>
                    <p className="text-xs text-slate-600 mt-1">{q.short_answer}</p>
                  </div>
                  <span className="text-xs font-bold text-teal-700 shrink-0">
                    {isOpen ? "Hide" : "Expand"}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                    <p>{q.long_answer}</p>
                    <p className="text-slate-500 italic">What we can&apos;t tell: {q.cant_tell}</p>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* 3.5 Themes explorer */}
        <section id="themes" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Math verification friction and off-app UPI gaps lead all themes (n = {filteredItems.length} items).
            </h2>
            <button
              onClick={() => setBiasAdjusted(!biasAdjusted)}
              className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold"
            >
              Showing: {biasAdjusted ? "Bias-adjusted" : "Raw counts"}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <select
              value={filterGroupType}
              onChange={(e) => setFilterGroupType(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200"
            >
              <option value="all">All group types</option>
              <option value="trip">Trip</option>
              <option value="flatmates">Flatmates</option>
              <option value="couple">Couple</option>
            </select>
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200"
            >
              <option value="all">All settlement methods</option>
              <option value="upi_direct">Direct UPI</option>
              <option value="in_app">In-app</option>
              <option value="cash">Cash</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              {themeStats.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedThemeId(t.id)}
                  className={`w-full p-3 rounded-xl border text-left transition ${
                    selectedThemeId === t.id
                      ? "bg-teal-50 border-teal-500"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{t.name}</span>
                    <span className="font-bold text-teal-700">{t.displayPct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                    <div className="bg-teal-600 h-full" style={{ width: `${t.displayPct}%` }} />
                  </div>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 max-h-[420px] overflow-y-auto">
              <input
                type="text"
                value={quoteSearch}
                onChange={(e) => setQuoteSearch(e.target.value)}
                placeholder="Search quotes..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
              {drawerQuotes.slice(0, 12).map((q) => (
                <div key={q.id} className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1">
                  <p className="text-slate-800">{q.text}</p>
                  <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-500">
                    <span className="px-1.5 py-0.5 bg-white rounded border">{q.group_type}</span>
                    <span className="px-1.5 py-0.5 bg-white rounded border">{q.settlement_method}</span>
                    <span className="px-1.5 py-0.5 bg-white rounded border">{q.outcome}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3.6 Fast vs slow & 3.7 Settlement methods */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2">
            <h3 className="font-bold text-sm text-slate-900">
              Fast settlements (days) vs slow settlements (months/never) diverge sharply on math clarity.
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fastVsSlowData} layout="vertical">
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 10 }} />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="fast" name="Fast (days) %" fill="#0D9488" />
                  <Bar dataKey="slow" name="Slow (months) %" fill="#F97316" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2">
            <h3 className="font-bold text-sm text-slate-900">
              Direct UPI dominates every group type, leaving unrecorded balances behind.
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={settleMethodData}>
                  <XAxis dataKey="group" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="upi_direct" stackId="a" fill="#0D9488" name="Direct UPI" />
                  <Bar dataKey="in_app" stackId="a" fill="#2563EB" name="In-app" />
                  <Bar dataKey="cash" stackId="a" fill="#F97316" name="Cash" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 3.12 Opportunity areas */}
        <section id="opportunities" className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            AI Settlement Brief ranks #1 across {topStability}% of weight settings.
          </h2>
          <div className="p-4 rounded-xl bg-white border border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold">Reach weight ({wReach})</span>
              <input type="range" min="0.5" max="2" step="0.5" value={wReach} onChange={(e) => setWReach(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Impact weight ({wImpact})</span>
              <input type="range" min="0.5" max="2" step="0.5" value={wImpact} onChange={(e) => setWImpact(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Confidence weight ({wConf})</span>
              <input type="range" min="0.5" max="2" step="0.5" value={wConf} onChange={(e) => setWConf(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold">Effort weight ({wEffort})</span>
              <input type="range" min="0.5" max="2" step="0.5" value={wEffort} onChange={(e) => setWEffort(Number(e.target.value))} className="w-full" />
            </label>
          </div>

          <div className="space-y-3">
            {scoredOpportunities.map((o, idx) => (
              <div key={o.id} className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
                <button
                  onClick={() => setExpandedOpp(expandedOpp === o.id ? null : o.id)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <div>
                    <span className="text-xs font-bold text-teal-700">#{idx + 1} · Score {o.score} · {o.strength}</span>
                    <p className="font-bold text-base text-slate-900">{o.name}</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    R:{o.computedReach} · I:{o.impact} · C:{o.computedConf} · E:{o.effort}
                  </span>
                </button>
                {expandedOpp === o.id && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-700 space-y-1">
                    <p><span className="font-bold">Problem:</span> {o.problem}</p>
                    <p><span className="font-bold">First test:</span> {o.first_test}</p>
                    <p><span className="font-bold">What would change my mind:</span> {o.change_my_mind}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 3.13 How we handled bias */}
        <section id="bias" className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Public posts skew toward complaints; quiet UPI settlements leave only indirect traces.
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.bias_ledger.map((b, i) => (
              <div key={i} className="p-5 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
                <p className="font-bold text-sm text-slate-900">{b.bias}</p>
                <p className="text-slate-600">{b.how_it_shows}</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-700">
                  {b.what_we_did.map((w, j) => (
                    <li key={j}>{w}</li>
                  ))}
                </ul>
                <p className="text-teal-800 font-semibold pt-1">Effect: {b.effect}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3.14 AI Evidence Log */}
        <section id="evidence" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Golden-set agreement is {goldenStats.overallPct}% (Settlement kappa: {goldenStats.methodKappa}, Outcome kappa: {goldenStats.outcomeKappa}).
            </h2>
            <div className="flex gap-2 text-xs">
              <button
                onClick={() => setDisagreementsOnly(!disagreementsOnly)}
                className={`px-3 py-1.5 rounded-lg border font-semibold ${
                  disagreementsOnly ? "bg-slate-900 text-white" : "bg-white text-slate-700"
                }`}
              >
                {disagreementsOnly ? "Showing disagreements only" : "Show only disagreements"}
              </button>
              <button
                onClick={() => setShowBeforeFix(!showBeforeFix)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold"
              >
                {showBeforeFix ? "Before prompt fix" : "After prompt fix"}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Item</th>
                  <th className="p-3">Primary Theme (Human vs AI)</th>
                  <th className="p-3">Method (Human vs AI)</th>
                  <th className="p-3">Outcome (Human vs AI)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.golden_set
                  .filter((r) => {
                    if (!disagreementsOnly) return true;
                    return Object.values(r.labels).some((l) => l.human !== l.ai);
                  })
                  .map((r, idx) => (
                    <tr key={r.item_id}>
                      <td className="p-3 font-semibold text-slate-500">{idx + 1}</td>
                      <td className="p-3 font-mono">{r.item_id}</td>
                      <td className="p-3">
                        {r.labels.primary_theme.human} vs{" "}
                        <span className={r.labels.primary_theme.human === r.labels.primary_theme.ai ? "text-teal-700 font-bold" : "text-red-600 font-bold"}>
                          {showBeforeFix && r.labels.primary_theme.ai_before_fix ? r.labels.primary_theme.ai_before_fix : r.labels.primary_theme.ai}
                        </span>
                      </td>
                      <td className="p-3">
                        {r.labels.settlement_method.human} vs{" "}
                        <span className={r.labels.settlement_method.human === r.labels.settlement_method.ai ? "text-teal-700 font-bold" : "text-red-600 font-bold"}>
                          {r.labels.settlement_method.ai}
                        </span>
                      </td>
                      <td className="p-3">
                        {r.labels.outcome.human} vs{" "}
                        <span className={r.labels.outcome.human === r.labels.outcome.ai ? "text-teal-700 font-bold" : "text-red-600 font-bold"}>
                          {r.labels.outcome.ai}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.corrections.map((c) => (
              <div key={c.id} className="p-4 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-slate-900">{c.title}</p>
                <p className="text-red-700">Before: {c.ai_output}</p>
                <p className="text-teal-700 font-semibold">Fix: {c.fix}</p>
                <p className="text-slate-600">{c.impact}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3.15 Limits & Footer */}
        <footer className="pt-6 border-t border-slate-200 space-y-4 text-xs text-slate-600">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="font-bold text-slate-900 mb-1">Limitations</p>
              <ul className="list-disc pl-4 space-y-1">
                {data.limitations.map((l, i) => <li key={i}>{l}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-bold text-slate-900 mb-1">Next Steps</p>
              <ul className="list-disc pl-4 space-y-1">
                {data.next_steps.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer">
              Load your own data (JSON)
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>
            {uploadErrors.length > 0 && (
              <div className="text-red-600 font-semibold">
                {uploadErrors.join(" | ")}
              </div>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </div>
  );
}
