"use client";

import React, { useState } from "react";

const SAMPLE_REVIEWS = [
  {
    id: "play_5ed9c8ba",
    label: "Couples / Manual Math",
    text: "When traveling in large groups, we add expenses per individual. At the end of the trip, couples who share a single bank account want to settle in one bank transfer. Currently, we have to manually calculate the combined balance of both partners.",
  },
  {
    id: "play_de483332",
    label: "Calculation Doubt",
    text: "doesn't calculate expenses properly at the end manual calculation is needed to be done!!!",
  },
  {
    id: "play_13fd819b",
    label: "Receipt Splitting",
    text: "Extremely hard to split a receipt across multiple people. one person needs to do everything.",
  },
];

interface ClassificationResult {
  groupType: string;
  settlementChannel: string;
  delayRootCause: string;
  opportunityTheme: string;
  unmetNeed: string;
  confidence: number;
}

export default function DiscoveryEnginePage() {
  const [inputText, setInputText] = useState(SAMPLE_REVIEWS[0].text);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult | null>(null);

  async function handleClassify() {
    if (!inputText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Classification failed.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error calling Discovery Engine.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex flex-col items-center text-center gap-2 border-b border-slate-200 pb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F5F3FF] border border-[#7C5DFA]/25">
            <svg className="w-4 h-4 text-[#7C5DFA]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
            </svg>
            <span className="text-sm font-bold text-slate-900">SettledBy</span>
            <span className="text-xs font-semibold text-[#7C5DFA]">Discovery Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            AI-Powered User Feedback Discovery
          </h1>
          <p className="text-sm text-slate-600 max-w-xl">
            Analyzes 2,500+ public Splitwise reviews with a prompted LLM and cross-checks against primary survey data to isolate 7-day settlement blockers.
          </p>
          <div className="mt-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 shadow-sm text-xs">
            <span className="text-slate-500">Golden Set Agreement:</span>{" "}
            <span className="font-bold text-[#1CC29F]">17/20 (85%)</span>
          </div>
        </header>

        {/* Funnel & Bias Correction */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              1. Discovery Funnel
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              2,500 → 1,083
            </p>
            <p className="text-xs text-slate-600 mt-1">
              2,500 raw Play Store (India) reviews scraped; 1,417 noise/short reviews filtered out; 1,083 high-signal reviews analyzed.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              2. Bias Correction
            </p>
            <p className="text-2xl font-bold text-[#7C5DFA] mt-2">
              Survey Cross-Check
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Public reviews over-represent paywall complaints. Cross-checking with primary survey data (86% settle via direct UPI) isolates true 7-day blockers.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-500 uppercase">
              3. Top Opportunity
            </p>
            <p className="text-2xl font-bold text-[#1CC29F] mt-2">
              Math &amp; Clarity
            </p>
            <p className="text-xs text-slate-600 mt-1">
              64% reviewed breakdowns, 29% asked math questions, and 36% felt awkward raising money.
            </p>
          </div>
        </section>

        {/* Live Interactive Classifier */}
        <section className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Test Live Discovery Classifier
            </h2>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_REVIEWS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setInputText(s.text);
                    setResult(null);
                    setError(null);
                  }}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={4}
            placeholder="Paste any Play Store review, Reddit post, or user interview quote..."
            className="w-full p-3.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#7C5DFA]/40"
          />

          <button
            onClick={handleClassify}
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-[#7C5DFA] text-white text-sm font-semibold hover:bg-[#6D4AE8] disabled:opacity-60 transition"
          >
            {loading ? "Classifying with LLM..." : "Run Discovery Classifier"}
          </button>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {result && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500">Opportunity Theme:</span>
                <p className="font-bold text-[#7C5DFA] mt-0.5">
                  {result.opportunityTheme}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Group Type:</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {result.groupType}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Settlement Channel:</span>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {result.settlementChannel}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Confidence:</span>
                <p className="font-semibold text-[#1CC29F] mt-0.5">
                  {Math.round((result.confidence || 0) * 100)}%
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Delay Root Cause:</span>
                <p className="font-medium text-slate-900 mt-0.5">
                  {result.delayRootCause}
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Unmet Need:</span>
                <p className="font-medium text-slate-900 mt-0.5">
                  {result.unmetNeed}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Golden Set & 3 Documented Overrides */}
        <section className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              AI Evidence &amp; Human Overrides (Golden Set: 17/20 = 85%)
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="font-bold text-slate-900">1. play_5ed9c8ba</p>
              <p className="text-slate-500 mt-1">AI: off_app_settlement_gap → <span className="text-[#7C5DFA] font-semibold">Human: math_verification_friction</span></p>
              <p className="text-slate-600 mt-1.5">Couples had to manually calculate combined balances before settling.</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="font-bold text-slate-900">2. play_bf711398</p>
              <p className="text-slate-500 mt-1">AI: paywall_or_app_ux → <span className="text-[#7C5DFA] font-semibold">Human: math_verification_friction</span></p>
              <p className="text-slate-600 mt-1.5">Missing member balance destroys trust in the numbers and stalls settlement.</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="font-bold text-slate-900">3. play_9614a333</p>
              <p className="text-slate-500 mt-1">AI: positive_or_other → <span className="text-[#7C5DFA] font-semibold">Human: off_app_settlement_gap</span></p>
              <p className="text-slate-600 mt-1.5">5-star review explicitly highlighted off-the-record travel group sharing.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
