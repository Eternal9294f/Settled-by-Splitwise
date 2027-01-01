"use client";

import React, { useState } from "react";
import {
  ScreenId,
  SettledByLLMResponse,
  SettlementBrief,
} from "@/lib/types";
import { computeSettlementBrief } from "@/lib/settlement";

type TabId = "Friends" | "Groups" | "Activity" | "Account";

interface GroupExpense {
  id: string;
  day: string;
  month: string;
  category: "cab" | "food" | "stay" | "other";
  title: string;
  paidBy: string;
  amount: number;
  statusText: string;
  shareAmount: number;
  positive: boolean;
}

interface Group {
  id: string;
  name: string;
  type: "Trip" | "Home" | "Couple" | "Other";
  customCategory?: string;
  members: string[];
  summaryText: string;
  positive: boolean;
  expenses: GroupExpense[];
}

const INITIAL_GROUPS: Group[] = [
  {
    id: "goa-trip",
    name: "Goa Trip",
    type: "Trip",
    members: ["You", "Rahul", "Priya", "Sam", "Amit"],
    summaryText: "Rahul owes you ₹1,650 • Open 9 days",
    positive: true,
    expenses: [
      {
        id: "e1",
        day: "14",
        month: "Nov",
        category: "cab",
        title: "Airport Cab",
        paidBy: "Rahul",
        amount: 2400,
        statusText: "you lent",
        shareAmount: 1600,
        positive: true,
      },
      {
        id: "e2",
        day: "13",
        month: "Nov",
        category: "food",
        title: "Beach Shack Dinner",
        paidBy: "You",
        amount: 3200,
        statusText: "you lent",
        shareAmount: 2400,
        positive: true,
      },
      {
        id: "e3",
        day: "12",
        month: "Nov",
        category: "stay",
        title: "Airbnb Stay",
        paidBy: "Sam",
        amount: 6000,
        statusText: "you borrowed",
        shareAmount: 1500,
        positive: false,
      },
    ],
  },
  {
    id: "weekend-lonavala",
    name: "Weekend Lonavala",
    type: "Trip",
    members: ["You", "Kabir", "Meera", "Rohan"],
    summaryText: "Kabir owes you ₹2,400 • Open 11 days",
    positive: true,
    expenses: [
      {
        id: "e4",
        day: "08",
        month: "Nov",
        category: "stay",
        title: "Villa Booking",
        paidBy: "You",
        amount: 9600,
        statusText: "you lent",
        shareAmount: 2400,
        positive: true,
      },
    ],
  },
  {
    id: "flat-402",
    name: "Flat 402",
    type: "Home",
    members: ["You", "Priya", "Rohan"],
    summaryText: "You owe Priya ₹800",
    positive: false,
    expenses: [
      {
        id: "e5",
        day: "10",
        month: "Nov",
        category: "other",
        title: "WiFi & Electricity",
        paidBy: "Priya",
        amount: 2400,
        statusText: "you borrowed",
        shareAmount: 800,
        positive: false,
      },
    ],
  },
];

const SAMPLE_TRIP_TEXT = `Rahul paid 2400 for Airport Cab (all 4 of us).
I paid 3200 for Beach Shack Dinner (includes 1200 bar portion, Amit didn't drink).
Sam paid 6000 for Airbnb Stay (4 people).
Priya already sent 500 on GPay to me.`;

export default function SettledByApp() {
  const [groups, setGroups] = useState<Group[]>(INITIAL_GROUPS);
  const [activeGroupId, setActiveGroupId] = useState<string>("goa-trip");
  const [activeTab, setActiveTab] = useState<TabId>("Groups");
  const [screen, setScreen] = useState<ScreenId>("groups_list");

  // Create Group Modal
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupType, setNewGroupType] = useState<Group["type"]>("Trip");
  const [customCategory, setCustomCategory] = useState("");
  const [memberInput, setMemberInput] = useState("");
  const [newMembers, setNewMembers] = useState<string[]>(["You", "Rahul", "Priya"]);

  // Add Expense Modal
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expPaidBy, setExpPaidBy] = useState("You");

  // Friends state & Add Friend modal
  const [friendsList, setFriendsList] = useState([
    { name: "Kabir", amount: "owes you ₹2,400", pos: true },
    { name: "Rahul", amount: "owes you ₹1,650", pos: true },
    { name: "Priya", amount: "you owe ₹800", pos: false },
    { name: "Sam", amount: "settled up", pos: true },
  ]);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [newFriendName, setNewFriendName] = useState("");

  // Interactive Friend & Group Pill Modals
  const [selectedFriend, setSelectedFriend] = useState<{
    name: string;
    amount: string;
    pos: boolean;
  } | null>(null);
  const [groupModal, setGroupModal] = useState<
    "settle_up" | "balances" | "totals" | null
  >(null);

  // Local 3-step Product Tour
  const [tourStep, setTourStep] = useState<number | null>(null);
  const TOUR_STEPS = [
    {
      title: "1. Open Any Group & Tap SettledBy",
      desc: "Start on Groups, open Goa Trip (or create your own group), and tap the purple SettledBy pill.",
      tab: "Groups" as TabId,
      scr: "group_detail" as ScreenId,
    },
    {
      title: "2. Paste Messy Notes or WhatsApp Chat",
      desc: "Paste unstructured trip notes and partial UPI payments, or tap Load Sample Goa Trip, then hit Generate.",
      tab: "Groups" as TabId,
      scr: "input_sheet" as ScreenId,
    },
    {
      title: "3. Verify Math & Copy Neutral Brief",
      desc: "Confirm any flagged ambiguities, inspect itemized math, and copy a factual summary for WhatsApp.",
      tab: "Groups" as TabId,
      scr: "settlement_brief" as ScreenId,
    },
  ];

  // Per-group SettledBy drafts & history
  const [draftsByGroup, setDraftsByGroup] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [llmData, setLlmData] = useState<SettledByLLMResponse | null>(null);
  const [brief, setBrief] = useState<SettlementBrief | null>(null);
  const [briefHistory, setBriefHistory] = useState<SettlementBrief[]>([]);
  const [mathExpanded, setMathExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  const activeGroup = groups.find((g) => g.id === activeGroupId) || groups[0];
  const rawText = draftsByGroup[activeGroup.id] || "";

  function setRawText(val: string) {
    setDraftsByGroup((prev) => ({ ...prev, [activeGroup.id]: val }));
  }

  function addMemberChip() {
    const cleaned = memberInput.replace(/,/g, "").trim();
    if (cleaned && !newMembers.includes(cleaned)) {
      setNewMembers([...newMembers, cleaned]);
    }
    setMemberInput("");
  }

  function handleMemberKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addMemberChip();
    }
  }

  function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const created: Group = {
      id: `grp_${Date.now()}`,
      name: newGroupName.trim(),
      type: newGroupType,
      customCategory: newGroupType === "Other" ? customCategory.trim() : undefined,
      members: newMembers.length > 0 ? newMembers : ["You"],
      summaryText: "No expenses yet",
      positive: true,
      expenses: [],
    };
    setGroups([created, ...groups]);
    setActiveGroupId(created.id);
    setNewGroupName("");
    setCustomCategory("");
    setShowCreateGroup(false);
    setActiveTab("Groups");
    setScreen("group_detail");
  }

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(expAmount);
    if (!expTitle.trim() || isNaN(amt) || amt <= 0) return;
    const share = Math.round(amt / Math.max(1, activeGroup.members.length));
    const newExp: GroupExpense = {
      id: `exp_${Date.now()}`,
      day: "15",
      month: "Nov",
      category: "other",
      title: expTitle.trim(),
      paidBy: expPaidBy,
      amount: amt,
      statusText: expPaidBy === "You" ? "you lent" : "you borrowed",
      shareAmount: expPaidBy === "You" ? amt - share : share,
      positive: expPaidBy === "You",
    };
    setGroups(
      groups.map((g) =>
        g.id === activeGroup.id
          ? {
              ...g,
              summaryText:
                expPaidBy === "You"
                  ? `You are owed ₹${(amt - share).toLocaleString("en-IN")}`
                  : `You owe ${expPaidBy} ₹${share.toLocaleString("en-IN")}`,
              positive: expPaidBy === "You",
              expenses: [newExp, ...g.expenses],
            }
          : g
      )
    );
    setExpTitle("");
    setExpAmount("");
    setShowAddExpense(false);
    setActiveTab("Groups");
    setScreen("group_detail");
  }

  function handleAddFriend(e: React.FormEvent) {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    setFriendsList([
      { name: newFriendName.trim(), amount: "settled up", pos: true },
      ...friendsList,
    ]);
    setNewFriendName("");
    setShowAddFriend(false);
  }

  async function handleGenerate() {
    if (!rawText.trim()) {
      setError("Please paste trip notes or tap 'Load Sample Goa Trip'.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/settledby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupName: activeGroup.name,
          members: activeGroup.members,
          rawText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to analyze trip notes.");
        setLoading(false);
        return;
      }
      setLlmData(data);
      setScreen("review_split");
    } catch {
      setError("Network error while calling SettledBy AI.");
    } finally {
      setLoading(false);
    }
  }

  function handleToggleAmbiguity(ambId: string, value: string) {
    if (!llmData) return;
    setLlmData({
      ...llmData,
      ambiguities: llmData.ambiguities.map((a) =>
        a.id === ambId ? { ...a, selectedValue: value } : a
      ),
    });
  }

  function handleConfirmReview() {
    if (!llmData) return;
    const computed = computeSettlementBrief(
      activeGroup.name,
      activeGroup.members,
      llmData
    );
    setBrief(computed);
    setBriefHistory([computed, ...briefHistory]);
    setScreen("settlement_brief");
  }

  async function handleCopyBrief() {
    if (!brief) return;
    try {
      await navigator.clipboard.writeText(brief.neutralSummaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
    }
  }

  function handleSelectTab(tab: TabId) {
    setActiveTab(tab);
    if (tab === "Groups") setScreen("groups_list");
  }

  return (
    <div className="min-h-screen bg-[#E2E8F0] flex flex-col items-center justify-center p-0 sm:py-6 sm:px-6 font-sans text-[#111827]">
      <div className="w-full max-w-[920px] flex flex-col lg:flex-row items-center justify-center gap-10">
        {/* Desktop Side Context Panel (hidden on mobile) */}
        <aside className="hidden lg:flex flex-col items-center text-center max-w-[380px] space-y-6">
          <div className="flex flex-col items-center text-center bg-white px-5 py-3.5 rounded-2xl border border-[#7C5DFA]/30 shadow-sm w-fit mx-auto">
            <div className="flex items-center gap-2">
              <SparkleIcon className="w-5 h-5 text-[#7C5DFA]" />
              <span className="text-lg font-extrabold text-slate-900">
                Settled
              </span>
            </div>
            <span className="text-xs font-extrabold text-[#7C5DFA] mt-0.5">
              By Splitwise
            </span>
            <span className="text-[11px] font-semibold text-slate-600 mt-0.5">
              AI Split Brief from Splitwise
            </span>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-3xl font-extrabold text-slate-900 leading-tight">
              Close shared trip &amp; group bills within 7 days.
            </h2>
            <p className="text-base text-slate-800 font-medium leading-relaxed">
              Most friends pay via UPI outside Splitwise, but balances still
              drag on because people want to verify the math (64%) and feel
              awkward chasing money (36%). SettledBy turns messy trip notes into
              verified math and a neutral, copyable summary.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-300 shadow-sm space-y-3 text-sm text-slate-800 text-left w-full">
            <p className="font-extrabold text-slate-900 uppercase tracking-wider text-xs">
              How to Test (3 Steps)
            </p>
            <div className="space-y-2.5 font-medium">
              <p>
                <span className="font-extrabold text-[#7C5DFA]">1.</span> Open
                any group (or create a new one) and tap{" "}
                <span className="font-bold text-slate-900">SettledBy</span>.
              </p>
              <p>
                <span className="font-extrabold text-[#7C5DFA]">2.</span> Paste
                messy trip notes or tap{" "}
                <span className="font-bold text-slate-900">
                  Load Sample Goa Trip
                </span>
                , then tap{" "}
                <span className="font-bold text-slate-900">Generate</span>.
              </p>
              <p>
                <span className="font-extrabold text-[#7C5DFA]">3.</span>{" "}
                Resolve any flagged ambiguities, verify the itemized math, and
                copy the neutral summary.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold w-fit shadow-sm">
              Zero auto-reminders • Zero rewards • Never contacts anyone
            </div>
            <button
              onClick={() => {
                setTourStep(0);
                setActiveTab(TOUR_STEPS[0].tab);
                setScreen(TOUR_STEPS[0].scr);
              }}
              className="px-4 py-2 rounded-xl bg-[#7C5DFA] text-white text-xs font-bold shadow-sm hover:bg-[#6D4AE8] transition"
            >
              ✨ Take a 30s Tour
            </button>
          </div>
        </aside>

        <div className="flex flex-col items-center">
          {/* Minimalist Reset link on desktop */}
          <div className="hidden sm:flex w-full max-w-[420px] justify-end mb-2 px-2">
            <button
              onClick={() => {
                setGroups(INITIAL_GROUPS);
                setActiveGroupId("goa-trip");
                setActiveTab("Groups");
                setScreen("groups_list");
                setDraftsByGroup({});
                setBriefHistory([]);
                setError(null);
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
            >
              Reset Demo
            </button>
          </div>

          {/* Realistic iPhone-Style Bezel Frame */}
          <div className="w-full sm:w-[420px] shrink-0 min-h-screen sm:min-h-[820px] sm:max-h-[840px] bg-white sm:rounded-[44px] sm:border-[8px] sm:border-slate-900 sm:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.35)] flex flex-col overflow-hidden relative">
        {/* TAB: FRIENDS */}
        {activeTab === "Friends" && (
          <div className="flex-1 flex flex-col">
            <div className="px-5 pt-6 pb-3 flex items-center justify-between">
              <span className="text-lg font-bold text-gray-900">Friends</span>
              <button
                onClick={() => setShowAddFriend(true)}
                className="text-[#1CC29F] font-bold text-sm hover:opacity-80"
              >
                Add friends
              </button>
            </div>
            <div className="px-5 pb-4 flex items-center justify-between">
              <p className="text-lg font-bold text-gray-900">
                Overall, you are owed{" "}
                <span className="text-[#1CC29F]">₹3,250</span>
              </p>
              <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M6 12h12M10 20h4" />
              </svg>
            </div>
            <div className="flex-1 divide-y divide-gray-100 px-5 overflow-y-auto pb-20">
              {friendsList.map((f) => (
                <button
                  key={f.name}
                  onClick={() => setSelectedFriend(f)}
                  className="w-full py-4 flex items-center justify-between text-left hover:bg-gray-50 transition rounded-xl px-1"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-sm">
                      {f.name[0]}
                    </div>
                    <span className="font-semibold text-base text-gray-900">
                      {f.name}
                    </span>
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      f.amount === "settled up"
                        ? "text-gray-400"
                        : f.pos
                        ? "text-[#1CC29F]"
                        : "text-[#FF652F]"
                    }`}
                  >
                    {f.amount}
                  </span>
                </button>
              ))}
              <div className="pt-5 flex justify-center">
                <button
                  onClick={() => setShowAddFriend(true)}
                  className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Add more friends
                </button>
              </div>
            </div>
            <AddExpenseFAB onClick={() => setShowAddExpense(true)} />
            <BottomNav active={activeTab} onSelect={handleSelectTab} />
          </div>
        )}

        {/* TAB: ACTIVITY */}
        {activeTab === "Activity" && (
          <div className="flex-1 flex flex-col">
            <div className="px-5 pt-6 pb-4 border-b border-gray-100">
              <h1 className="text-lg font-bold text-gray-900">Recent activity</h1>
            </div>
            <div className="flex-1 divide-y divide-gray-100 px-5 overflow-y-auto pb-20">
              {briefHistory.map((b, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setBrief(b);
                    setActiveTab("Groups");
                    setScreen("settlement_brief");
                  }}
                  className="w-full py-4 flex items-start gap-3.5 text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] text-[#7C5DFA] flex items-center justify-center shrink-0 mt-0.5">
                    <SparkleIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">
                      You generated a SettledBy Brief in &ldquo;{b.groupName}&rdquo;
                    </p>
                    <p className="text-xs text-[#7C5DFA] font-semibold mt-0.5">
                      ₹{b.totalSpend.toLocaleString("en-IN")} verified • Tap to view
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">Just now</p>
                  </div>
                </button>
              ))}
              <div className="py-4 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center shrink-0 mt-0.5">
                  <CategoryIcon category="cab" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Rahul added &ldquo;Airport Cab&rdquo; in &ldquo;Goa Trip&rdquo;
                  </p>
                  <p className="text-xs text-[#1CC29F] font-bold mt-0.5">
                    You lent ₹1,600
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">2 hours ago</p>
                </div>
              </div>
              <div className="py-4 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center shrink-0 mt-0.5">
                  <CategoryIcon category="food" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    You added &ldquo;Beach Shack Dinner&rdquo; in &ldquo;Goa Trip&rdquo;
                  </p>
                  <p className="text-xs text-[#1CC29F] font-bold mt-0.5">
                    You lent ₹2,400
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Thursday at 11:29 PM</p>
                </div>
              </div>
            </div>
            <AddExpenseFAB onClick={() => setShowAddExpense(true)} />
            <BottomNav active={activeTab} onSelect={handleSelectTab} />
          </div>
        )}

        {/* TAB: ACCOUNT */}
        {activeTab === "Account" && (
          <div className="flex-1 flex flex-col">
            <div className="px-5 pt-6 pb-4 border-b border-gray-100">
              <h1 className="text-lg font-bold text-gray-900">Account</h1>
            </div>
            <div className="p-5 space-y-5 flex-1">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-[#1CC29F] text-white font-bold text-xl flex items-center justify-center">
                  Y
                </div>
                <div>
                  <p className="text-base font-bold text-gray-900">You</p>
                  <p className="text-xs text-gray-500">Splitwise Member</p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#F5F3FF] border border-[#7C5DFA]/25">
                <div className="flex items-center gap-2">
                  <SparkleIcon className="w-4 h-4 text-[#7C5DFA]" />
                  <span className="text-sm font-bold text-gray-900">
                    SettledBy • AI Split Brief
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  Works strictly from your notes. Never moves money or contacts anyone.
                </p>
              </div>
              <div className="divide-y divide-gray-100 border-t border-gray-100">
                {["Connected Accounts", "Notifications", "Security", "Rate Splitwise"].map(
                  (item) => (
                    <div
                      key={item}
                      className="py-3.5 flex items-center justify-between text-sm font-semibold text-gray-800"
                    >
                      <span>{item}</span>
                      <span className="text-gray-400">›</span>
                    </div>
                  )
                )}
              </div>
            </div>
            <BottomNav active={activeTab} onSelect={handleSelectTab} />
          </div>
        )}

        {/* SCREEN 1: GROUPS LIST */}
        {activeTab === "Groups" && screen === "groups_list" && (
          <div className="flex-1 flex flex-col">
            <div className="px-5 pt-5 pb-3 flex items-center justify-between">
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <button
                onClick={() => setShowCreateGroup(true)}
                className="text-[#1CC29F] font-bold text-sm hover:opacity-80"
              >
                Create group
              </button>
            </div>

            <div className="px-5 pb-3">
              <p className="text-lg font-bold text-gray-900">
                Overall, you are owed{" "}
                <span className="text-[#1CC29F]">₹3,250</span>
              </p>
            </div>

            {/* SettledBy Quick-Launch Card */}
            <div className="px-5 pb-3">
              <button
                onClick={() => {
                  setError(null);
                  setScreen("input_sheet");
                }}
                className="w-full p-3.5 rounded-2xl bg-[#F5F3FF] border border-[#7C5DFA]/25 flex items-center justify-between text-left hover:bg-[#EDE9FE]/70 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#7C5DFA] text-white flex items-center justify-center shrink-0">
                    <SparkleIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">
                      SettledBy Brief
                    </p>
                    <p className="text-xs text-gray-600">
                      Paste messy trip notes for {activeGroup.name}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#7C5DFA]">Open →</span>
              </button>
            </div>

            <div className="flex-1 divide-y divide-gray-100 px-5 overflow-y-auto">
              {groups.map((grp) => (
                <button
                  key={grp.id}
                  onClick={() => {
                    setActiveGroupId(grp.id);
                    setScreen("group_detail");
                  }}
                  className="w-full py-3.5 flex items-center justify-between text-left hover:bg-gray-50/80 transition rounded-xl px-1"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-sm ${
                        grp.type === "Trip"
                          ? "bg-gradient-to-br from-amber-400 to-orange-500"
                          : grp.type === "Home"
                          ? "bg-gradient-to-br from-indigo-400 to-purple-600"
                          : "bg-gradient-to-br from-emerald-400 to-teal-600"
                      }`}
                    >
                      {grp.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-base">
                        {grp.name}
                      </p>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          grp.positive ? "text-[#1CC29F]" : "text-[#FF652F]"
                        }`}
                      >
                        {grp.summaryText}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 text-xs font-bold border border-gray-200 rounded-lg text-gray-700 bg-white">
                    Open
                  </span>
                </button>
              ))}

              <div className="pt-5 pb-8 flex justify-center">
                <button
                  onClick={() => setShowCreateGroup(true)}
                  className="px-5 py-2.5 border border-[#1CC29F] text-[#1CC29F] rounded-lg text-sm font-bold hover:bg-[#1CC29F]/5 transition"
                >
                  + Start a new group
                </button>
              </div>
            </div>

            <BottomNav active={activeTab} onSelect={handleSelectTab} />
          </div>
        )}

        {/* SCREEN 2 & SCREEN 6: GROUP DETAIL */}
        {activeTab === "Groups" &&
          (screen === "group_detail" || screen === "updated_group_detail") && (
            <div className="flex-1 flex flex-col overflow-y-auto relative">
              <div className="h-28 bg-gradient-to-r from-[#1CC29F] via-teal-500 to-emerald-600 relative px-4 pt-4 flex justify-between items-start shrink-0">
                <button
                  onClick={() => setScreen("groups_list")}
                  className="w-8 h-8 rounded-full bg-black/25 text-white flex items-center justify-center text-sm backdrop-blur-sm"
                >
                  ←
                </button>
                <button
                  onClick={() => setShowAddExpense(true)}
                  className="px-3 py-1 rounded-full bg-black/25 text-white text-xs font-bold backdrop-blur-sm"
                >
                  + Add expense
                </button>
              </div>

              <div className="px-5 -mt-7 pb-4 relative z-10">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 border-2 border-white shadow-md flex items-center justify-center text-white font-bold text-lg mb-2">
                  {activeGroup.name.slice(0, 2).toUpperCase()}
                </div>

                {screen === "updated_group_detail" && (
                  <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-[#ECFDF5] border border-[#1CC29F]/40 flex items-center gap-2 text-xs text-emerald-900 font-semibold">
                    <span className="text-[#1CC29F] font-bold">✓</span>
                    Settlement Brief ready to share, copied to clipboard
                  </div>
                )}

                <h1 className="text-xl font-bold text-gray-900">
                  {activeGroup.name}
                </h1>
                <p className="text-sm text-gray-600 font-medium mt-0.5">
                  {activeGroup.members.length} members • {activeGroup.summaryText}
                </p>

                <div className="flex items-center gap-2 mt-4 overflow-x-auto pb-1">
                  <button
                    onClick={() => setGroupModal("settle_up")}
                    className="px-4 py-1.5 rounded-full bg-[#FF652F] text-white text-xs font-bold shrink-0"
                  >
                    Settle up
                  </button>
                  <button
                    onClick={() => {
                      setError(null);
                      setScreen("input_sheet");
                    }}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold shrink-0 flex items-center gap-1.5 shadow-sm transition ${
                      screen === "updated_group_detail"
                        ? "bg-[#F5F3FF] text-[#7C5DFA] border border-[#7C5DFA]/30"
                        : "bg-[#7C5DFA] text-white hover:bg-[#6D4AE8]"
                    }`}
                  >
                    <SparkleIcon className="w-3.5 h-3.5" />
                    <span>
                      {screen === "updated_group_detail"
                        ? "Brief Ready"
                        : "SettledBy"}
                    </span>
                  </button>
                  <button
                    onClick={() => setGroupModal("balances")}
                    className="px-4 py-1.5 rounded-full bg-white border border-gray-200 text-gray-700 text-xs font-semibold shrink-0"
                  >
                    Balances
                  </button>
                  <button
                    onClick={() => setGroupModal("totals")}
                    className="px-4 py-1.5 rounded-full bg-white border border-gray-200 text-gray-700 text-xs font-semibold shrink-0"
                  >
                    Totals
                  </button>
                </div>
              </div>

              <div className="px-5 pb-20 flex-1">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                  November 2026
                </p>

                <div className="space-y-4">
                  {briefHistory
                    .filter((b) => b.groupName === activeGroup.name)
                    .map((b, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setBrief(b);
                          setScreen("settlement_brief");
                        }}
                        className="flex items-center justify-between cursor-pointer bg-[#F5F3FF]/70 p-3 rounded-xl border border-[#7C5DFA]/25"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-[#7C5DFA]/15 text-[#7C5DFA] flex items-center justify-center">
                            <SparkleIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">
                              Brief Generated
                            </p>
                            <p className="text-xs text-gray-600">
                              Logged via SettledBy • ₹
                              {b.totalSpend.toLocaleString("en-IN")} verified
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#7C5DFA]">
                          View
                        </span>
                      </div>
                    ))}

                  {activeGroup.expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="text-center w-7 text-[11px] text-gray-500 leading-tight">
                          {exp.month}
                          <br />
                          <span className="text-sm font-bold text-gray-800">
                            {exp.day}
                          </span>
                        </div>
                        <div className="w-9 h-9 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center">
                          <CategoryIcon category={exp.category} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            {exp.title}
                          </p>
                          <p className="text-xs text-gray-500 font-medium">
                            {exp.paidBy} paid ₹
                            {exp.amount.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-[11px] font-semibold ${
                            exp.positive ? "text-[#1CC29F]" : "text-[#FF652F]"
                          }`}
                        >
                          {exp.statusText}
                        </p>
                        <p
                          className={`text-sm font-bold ${
                            exp.positive ? "text-[#1CC29F]" : "text-[#FF652F]"
                          }`}
                        >
                          ₹{exp.shareAmount.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <BottomNav active={activeTab} onSelect={handleSelectTab} />
            </div>
          )}

        {/* SCREEN 3: SETTLEDBY INPUT SHEET */}
        {activeTab === "Groups" && screen === "input_sheet" && (
          <div className="flex-1 flex flex-col">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <button
                onClick={() => setScreen("group_detail")}
                className="text-[#1CC29F] text-sm font-bold"
              >
                Cancel
              </button>
              <span className="font-bold text-gray-900 flex items-center gap-1.5">
                <SparkleIcon className="w-4 h-4 text-[#7C5DFA]" />
                SettledBy
              </span>
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="text-[#7C5DFA] text-sm font-bold disabled:opacity-50"
              >
                {loading ? "..." : "Generate"}
              </button>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-500 mb-3">
                <span>
                  Group: {activeGroup.name} • {activeGroup.members.length}{" "}
                  members
                </span>
                <span className="px-2.5 py-0.5 bg-gray-100 rounded-full">
                  Private draft
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F5F3FF] border border-[#7C5DFA]/20 text-xs text-[#4C1D95] mb-4 flex items-start gap-2.5 font-medium">
                <svg
                  className="w-4 h-4 text-[#7C5DFA] shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span>
                  Paste messy trip notes, WhatsApp chat, or partial UPI
                  payments. Works only from what you paste and never contacts
                  anyone.
                </span>
              </div>

              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="e.g., Rahul paid 2400 cab, I paid 3200 dinner, Priya already sent 500 on GPay, Amit didn't drink..."
                className="w-full h-44 p-3.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#7C5DFA]/40 resize-none"
              />

              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setRawText(SAMPLE_TRIP_TEXT);
                    setError(null);
                  }}
                  className="px-4 py-2 rounded-full bg-[#F5F3FF] text-[#7C5DFA] text-xs font-bold border border-[#7C5DFA]/25 hover:bg-[#EDE9FE] transition flex items-center gap-1.5"
                >
                  <SparkleIcon className="w-3.5 h-3.5" />
                  Load Sample Goa Trip
                </button>
              </div>

              {error && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              <div className="mt-auto pt-4">
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-[#7C5DFA] text-white font-bold text-sm shadow-md hover:bg-[#6D4AE8] disabled:opacity-60 transition flex items-center justify-center gap-2"
                >
                  <SparkleIcon className="w-4 h-4" />
                  <span>
                    {loading
                      ? "Analyzing messy notes with AI..."
                      : "Generate Settlement Brief"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 4: AMBIGUITY & ITEM REVIEW */}
        {activeTab === "Groups" && screen === "review_split" && llmData && (
          <div className="flex-1 flex flex-col overflow-y-auto">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <button
                onClick={() => setScreen("input_sheet")}
                className="text-gray-700 text-sm font-bold"
              >
                ← Back
              </button>
              <span className="font-bold text-gray-900">Review Split</span>
              <button
                onClick={handleConfirmReview}
                className="text-[#7C5DFA] text-sm font-bold"
              >
                Confirm
              </button>
            </div>

            <div className="p-5 space-y-5 flex-1">
              {llmData.ambiguities.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-sm font-bold text-gray-900">
                      Ambiguities Found ({llmData.ambiguities.length})
                    </h2>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F5F3FF] text-[#7C5DFA] font-bold">
                      Needs input
                    </span>
                  </div>

                  <div className="space-y-3">
                    {llmData.ambiguities.map((amb) => (
                      <div
                        key={amb.id}
                        className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200"
                      >
                        <p className="text-xs font-bold text-amber-950 mb-2.5">
                          {amb.question}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {amb.options.map((opt) => {
                            const active = amb.selectedValue === opt.value;
                            return (
                              <button
                                key={opt.value}
                                onClick={() =>
                                  handleToggleAmbiguity(amb.id, opt.value)
                                }
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                                  active
                                    ? "bg-[#7C5DFA] text-white"
                                    : "bg-white text-gray-700 border border-gray-200"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-sm font-bold text-gray-900">
                    Parsed Expenses ({llmData.parsedExpenses.length})
                  </h2>
                  <span className="text-xs font-semibold text-gray-500">
                    ₹
                    {llmData.parsedExpenses
                      .reduce((s, e) => s + e.amount, 0)
                      .toLocaleString("en-IN")}{" "}
                    total
                  </span>
                </div>

                <div className="space-y-2.5">
                  {llmData.parsedExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-3 rounded-xl border border-gray-200 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {exp.title}
                        </p>
                        <p className="text-xs text-gray-500 font-medium">
                          Paid by {exp.paidBy}, {exp.participants.length} people
                        </p>
                      </div>
                      <span className="text-sm font-bold text-gray-900">
                        ₹{exp.amount.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleConfirmReview}
                  className="w-full py-3.5 rounded-xl bg-[#7C5DFA] text-white font-bold text-sm shadow-md hover:bg-[#6D4AE8]"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 5: VERIFIED SETTLEMENT BRIEF */}
        {activeTab === "Groups" && screen === "settlement_brief" && brief && (
          <div className="flex-1 flex flex-col overflow-y-auto">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <button
                onClick={() => setScreen(llmData ? "review_split" : "input_sheet")}
                className="text-gray-700 text-sm font-bold"
              >
                ← Back
              </button>
              <span className="font-bold text-gray-900">Settlement Brief</span>
              <button
                onClick={() => setScreen("updated_group_detail")}
                className="text-[#1CC29F] text-sm font-bold"
              >
                Done
              </button>
            </div>

            <div className="p-5 space-y-4 flex-1">
              <div className="p-4 rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-gray-900">
                    Who Owes Whom (Netted)
                  </h2>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#1CC29F] font-bold border border-[#1CC29F]/30">
                    ✓ Verified
                  </span>
                </div>
                <div className="divide-y divide-gray-100">
                  {brief.nettedTransfers.map((t, idx) => (
                    <div
                      key={idx}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <span className="font-semibold text-gray-800">
                        {t.from} → {t.to}
                      </span>
                      <span className="font-bold text-[#1CC29F]">
                        ₹{t.amount.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-gray-200 bg-white shadow-sm">
                <button
                  onClick={() => setMathExpanded(!mathExpanded)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      Itemized Math
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                      Exact per-person share • ₹
                      {brief.totalSpend.toLocaleString("en-IN")} total
                    </p>
                  </div>
                  <span className="text-gray-400 text-xs">
                    {mathExpanded ? "▲" : "▼"}
                  </span>
                </button>

                {mathExpanded && (
                  <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
                    {brief.memberBreakdowns[0]?.lines.map((line, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs text-gray-600"
                      >
                        <span>{line.label}</span>
                        <span className="font-bold text-gray-900">
                          ₹{Math.abs(line.amount).toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-bold text-gray-900">
                    Neutral Group Summary
                  </h2>
                  <span className="text-xs font-medium text-gray-500">
                    Ready to paste
                  </span>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#F6F7F9] border border-gray-200 text-xs text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {brief.neutralSummaryText}
                </pre>
              </div>

              <button
                onClick={handleCopyBrief}
                className="w-full py-3.5 rounded-xl bg-[#1CC29F] text-white font-bold text-sm shadow-md hover:bg-[#17ab8b] transition"
              >
                {copied ? "✓ Copied Brief to Clipboard!" : "Copy Brief"}
              </button>
            </div>
          </div>
        )}

        {/* CREATE GROUP MODAL */}
        {showCreateGroup && (
          <div className="absolute inset-0 bg-black/40 z-30 flex items-end sm:items-center justify-center p-4">
            <form
              onSubmit={handleCreateGroup}
              className="w-full bg-white rounded-2xl p-5 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Create a group</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(false)}
                  className="text-gray-400 text-sm"
                >
                  ✕
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Group name
                </label>
                <input
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g., Manali Trip"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Type
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(["Trip", "Home", "Couple", "Other"] as const).map((t) => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setNewGroupType(t)}
                      className={`py-1.5 rounded-lg text-xs font-bold border ${
                        newGroupType === t
                          ? "bg-[#1CC29F]/10 border-[#1CC29F] text-[#1CC29F]"
                          : "border-gray-200 text-gray-600"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {newGroupType === "Other" && (
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Custom category (e.g., Office Lunch)"
                    className="mt-2 w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Members
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {newMembers.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-xs font-semibold text-gray-800"
                    >
                      {m}
                      {m !== "You" && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewMembers(newMembers.filter((x) => x !== m))
                          }
                          className="text-gray-400 hover:text-gray-700"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={memberInput}
                    onChange={(e) => setMemberInput(e.target.value)}
                    onKeyDown={handleMemberKeyDown}
                    placeholder="Type name & press Enter"
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addMemberChip}
                    className="px-3 py-2 rounded-xl bg-gray-100 text-gray-800 text-xs font-bold"
                  >
                    + Add
                  </button>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#1CC29F] text-white font-bold text-sm"
              >
                Save Group
              </button>
            </form>
          </div>
        )}

        {/* FRIEND DETAIL MODAL */}
        {selectedFriend && (
          <div className="absolute inset-0 bg-black/40 z-30 flex items-end sm:items-center justify-center p-4">
            <div className="w-full bg-white rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#1CC29F]/15 text-[#1CC29F] font-bold flex items-center justify-center">
                    {selectedFriend.name[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{selectedFriend.name}</h3>
                    <p className={`text-xs font-bold ${selectedFriend.pos ? "text-[#1CC29F]" : "text-[#FF652F]"}`}>
                      {selectedFriend.amount}
                    </p>
                  </div>
                </div>
                <button onClick={() => setSelectedFriend(null)} className="text-gray-400 text-sm">✕</button>
              </div>
              <p className="text-xs text-gray-600 bg-gray-50 p-3 rounded-xl">
                Most balances with {selectedFriend.name} are settled via Direct UPI outside Splitwise. Use SettledBy to generate a clear math breakdown.
              </p>
              <button
                onClick={() => {
                  setSelectedFriend(null);
                  setActiveTab("Groups");
                  setScreen("input_sheet");
                }}
                className="w-full py-2.5 rounded-xl bg-[#7C5DFA] text-white font-bold text-xs"
              >
                Open SettledBy Brief
              </button>
            </div>
          </div>
        )}

        {/* GROUP PILL MODAL (SETTLE UP / BALANCES / TOTALS) */}
        {groupModal && (
          <div className="absolute inset-0 bg-black/40 z-30 flex items-end sm:items-center justify-center p-4">
            <div className="w-full bg-white rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">
                  {groupModal === "settle_up"
                    ? `Settle up • ${activeGroup.name}`
                    : groupModal === "balances"
                    ? `Balances • ${activeGroup.name}`
                    : `Totals • ${activeGroup.name}`}
                </h3>
                <button onClick={() => setGroupModal(null)} className="text-gray-400 text-sm">✕</button>
              </div>

              {groupModal === "settle_up" && (
                <div className="space-y-2.5 text-xs">
                  <p className="text-gray-600">
                    Record a cash/UPI payment or use SettledBy to verify the exact math first.
                  </p>
                  <div className="p-3 rounded-xl bg-gray-50 flex justify-between font-semibold">
                    <span>{activeGroup.summaryText}</span>
                  </div>
                </div>
              )}

              {groupModal === "balances" && (
                <div className="divide-y divide-gray-100 text-xs">
                  {activeGroup.members.map((m) => (
                    <div key={m} className="py-2.5 flex justify-between font-semibold">
                      <span>{m}</span>
                      <span className="text-gray-500">Active in {activeGroup.name}</span>
                    </div>
                  ))}
                </div>
              )}

              {groupModal === "totals" && (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-600">Total group spend</span>
                    <span className="font-bold text-gray-900">
                      ₹{activeGroup.expenses.reduce((s, e) => s + e.amount, 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-600">Expenses logged</span>
                    <span className="font-bold text-gray-900">{activeGroup.expenses.length}</span>
                  </div>
                </div>
              )}

              <button
                onClick={() => setGroupModal(null)}
                className="w-full py-2.5 rounded-xl bg-gray-900 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* ADD FRIEND MODAL */}
        {showAddFriend && (
          <div className="absolute inset-0 bg-black/40 z-30 flex items-end sm:items-center justify-center p-4">
            <form
              onSubmit={handleAddFriend}
              className="w-full bg-white rounded-2xl p-5 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Add a friend</h3>
                <button
                  type="button"
                  onClick={() => setShowAddFriend(false)}
                  className="text-gray-400 text-sm"
                >
                  ✕
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Friend&apos;s name
                </label>
                <input
                  type="text"
                  required
                  value={newFriendName}
                  onChange={(e) => setNewFriendName(e.target.value)}
                  placeholder="e.g., Ananya"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#1CC29F] text-white font-bold text-sm"
              >
                Add Friend
              </button>
            </form>
          </div>
        )}

        {/* ADD EXPENSE MODAL */}
        {showAddExpense && (
          <div className="absolute inset-0 bg-black/40 z-30 flex items-end sm:items-center justify-center p-4">
            <form
              onSubmit={handleAddExpense}
              className="w-full bg-white rounded-2xl p-5 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">
                  Add expense to {activeGroup.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddExpense(false)}
                  className="text-gray-400 text-sm"
                >
                  ✕
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="e.g., Dinner"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="1200"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    Paid by
                  </label>
                  <select
                    value={expPaidBy}
                    onChange={(e) => setExpPaidBy(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                  >
                    {activeGroup.members.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#1CC29F] text-white font-bold text-sm"
              >
                Save Expense
              </button>
            </form>
          </div>
        )}
          </div>
        </div>
      </div>
      {/* 3-Step Product Tour Floating Card */}
      {tourStep !== null && (
        <div className="fixed bottom-5 left-5 z-50 max-w-xs bg-white border-2 border-[#7C5DFA] rounded-2xl p-4 shadow-2xl space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#7C5DFA]">
            <span>PRODUCT TOUR ({tourStep + 1}/3)</span>
            <button onClick={() => setTourStep(null)} className="text-gray-400 hover:text-gray-700">
              Exit
            </button>
          </div>
          <p className="text-sm font-bold text-gray-900">{TOUR_STEPS[tourStep].title}</p>
          <p className="text-xs text-gray-600">{TOUR_STEPS[tourStep].desc}</p>
          <div className="flex justify-between pt-2">
            <button
              disabled={tourStep === 0}
              onClick={() => {
                const prev = tourStep - 1;
                setTourStep(prev);
                setActiveTab(TOUR_STEPS[prev].tab);
                setScreen(TOUR_STEPS[prev].scr);
              }}
              className="px-3 py-1 rounded-lg bg-gray-100 text-xs font-bold text-gray-700 disabled:opacity-40"
            >
              Back
            </button>
            <button
              onClick={() => {
                if (tourStep + 1 >= TOUR_STEPS.length) {
                  setTourStep(null);
                  setScreen("groups_list");
                } else {
                  const nxt = tourStep + 1;
                  if (TOUR_STEPS[nxt].scr === "settlement_brief" && !brief) {
                    setBrief({
                      groupName: "Goa Trip",
                      totalSpend: 11600,
                      expenseCount: 3,
                      nettedTransfers: [
                        { from: "Rahul", to: "You", amount: 1250 },
                        { from: "Priya", to: "Sam", amount: 950 },
                      ],
                      memberBreakdowns: [
                        {
                          member: "You",
                          netBalance: 1250,
                          lines: [
                            { label: "Airport Cab (Rs 2,400 / 4)", amount: 600 },
                            { label: "Beach Shack Dinner (Rs 3,200 / 4)", amount: 800 },
                            { label: "Airbnb Stay (Rs 6,000 / 4)", amount: 1500 },
                          ],
                        },
                      ],
                      neutralSummaryText:
                        "Goa Trip: Final Split Summary\nTotal verified spend: Rs 11,600 across 3 bills.\n\nWho owes whom:\n- Rahul -> You: Rs 1,250\n- Priya -> Sam: Rs 950\n\nGenerated via SettledBy (Splitwise)",
                      generatedAt: new Date().toISOString(),
                    });
                  }
                  setTourStep(nxt);
                  setActiveTab(TOUR_STEPS[nxt].tab);
                  setScreen(TOUR_STEPS[nxt].scr);
                }
              }}
              className="px-3 py-1 rounded-lg bg-[#1CC29F] text-white text-xs font-bold"
            >
              {tourStep + 1 >= TOUR_STEPS.length ? "Finish" : "Next →"}
            </button>
          </div>
        </div>
      )}
      {/* 3-Step Product Tour Floating Card */}
      {tourStep !== null && (
        <div className="fixed bottom-5 left-5 z-50 max-w-xs bg-white border-2 border-[#7C5DFA] rounded-2xl p-4 shadow-2xl space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#7C5DFA]">
            <span>PRODUCT TOUR ({tourStep + 1}/3)</span>
            <button onClick={() => setTourStep(null)} className="text-gray-400 hover:text-gray-700">
              Exit
            </button>
          </div>
          <p className="text-sm font-bold text-gray-900">{TOUR_STEPS[tourStep].title}</p>
          <p className="text-xs text-gray-600">{TOUR_STEPS[tourStep].desc}</p>
          <div className="flex justify-between pt-2">
            <button
              disabled={tourStep === 0}
              onClick={() => {
                const prev = tourStep - 1;
                setTourStep(prev);
                setActiveTab(TOUR_STEPS[prev].tab);
                setScreen(TOUR_STEPS[prev].scr);
              }}
              className="px-3 py-1 rounded-lg bg-gray-100 text-xs font-bold text-gray-700 disabled:opacity-40"
            >
              Back
            </button>
            <button
              onClick={() => {
                if (tourStep + 1 >= TOUR_STEPS.length) {
                  setTourStep(null);
                  setScreen("groups_list");
                } else {
                  const nxt = tourStep + 1;
                  if (TOUR_STEPS[nxt].scr === "settlement_brief" && !brief) {
                    setBrief({
                      groupName: "Goa Trip",
                      totalSpend: 11600,
                      expenseCount: 3,
                      nettedTransfers: [
                        { from: "Rahul", to: "You", amount: 1250 },
                        { from: "Priya", to: "Sam", amount: 950 },
                      ],
                      memberBreakdowns: [
                        {
                          member: "You",
                          netBalance: 1250,
                          lines: [
                            { label: "Airport Cab (Rs 2,400 / 4)", amount: 600 },
                            { label: "Beach Shack Dinner (Rs 3,200 / 4)", amount: 800 },
                            { label: "Airbnb Stay (Rs 6,000 / 4)", amount: 1500 },
                          ],
                        },
                      ],
                      neutralSummaryText:
                        "Goa Trip: Final Split Summary\nTotal verified spend: Rs 11,600 across 3 bills.\n\nWho owes whom:\n- Rahul -> You: Rs 1,250\n- Priya -> Sam: Rs 950\n\nGenerated via SettledBy (Splitwise)",
                      generatedAt: new Date().toISOString(),
                    });
                  }
                  setTourStep(nxt);
                  setActiveTab(TOUR_STEPS[nxt].tab);
                  setScreen(TOUR_STEPS[nxt].scr);
                }
              }}
              className="px-3 py-1 rounded-lg bg-[#1CC29F] text-white text-xs font-bold"
            >
              {tourStep + 1 >= TOUR_STEPS.length ? "Finish" : "Next →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SparkleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
    </svg>
  );
}

function CategoryIcon({
  category,
}: {
  category: "cab" | "food" | "stay" | "other";
}) {
  if (category === "cab") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 17h8M5 11l1.5-4.5A2 2 0 018.4 5h7.2a2 2 0 011.9 1.5L19 11m-14 0h14v5a1 1 0 01-1 1h-1a1 1 0 01-1-1v-1H8v1a1 1 0 01-1 1H6a1 1 0 01-1-1v-5z" />
      </svg>
    );
  }
  if (category === "food") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-4-8v8m8-12v12" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

function AddExpenseFAB({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="absolute bottom-16 right-4 z-20 px-4 py-2.5 rounded-full bg-[#1CC29F] text-white text-xs font-bold shadow-lg hover:bg-[#17ab8b] transition flex items-center gap-1.5"
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <span>Add expense</span>
    </button>
  );
}

function BottomNav({
  active,
  onSelect,
}: {
  active: TabId;
  onSelect: (tab: TabId) => void;
}) {
  const tabs: TabId[] = ["Friends", "Groups", "Activity", "Account"];
  return (
    <div className="border-t border-gray-200 bg-white px-2 flex items-center justify-around text-[11px] mt-auto">
      {tabs.map((name) => {
        const isActive = name === active;
        return (
          <button
            key={name}
            onClick={() => onSelect(name)}
            className={`flex-1 py-2 flex flex-col items-center gap-1 font-bold border-t-2 transition ${
              isActive
                ? "text-[#1CC29F] border-[#1CC29F]"
                : "text-gray-400 border-transparent hover:text-gray-600"
            }`}
          >
            {name === "Friends" && (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            )}
            {name === "Groups" && (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
            {name === "Activity" && (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            )}
            {name === "Account" && (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              </svg>
            )}
            <span>{name}</span>
          </button>
        );
      })}
    </div>
  );
}
