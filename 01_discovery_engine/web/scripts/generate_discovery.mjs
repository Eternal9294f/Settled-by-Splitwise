import fs from "fs";
import path from "path";

const OUT_PATH = path.resolve(
  "D:/z Milestone Project/Settled by Splitwise/01_discovery_engine/web/src/data/discovery.json"
);
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

const SOURCES = [
  { id: "src_play", name: "Play Store Reviews (India)", type: "play_store", what_it_is: "Public Android app reviews", access_method: "Public store scraper", permission_basis: "Publicly visible reviews", date_from: "2026-07-01", date_to: "2026-12-31", items_collected: 950, items_kept: 42, languages: ["en", "hi-Latn"], known_bias: "Skews toward 1-star paywall and bug complaints" },
  { id: "src_app", name: "App Store Reviews (India)", type: "app_store", what_it_is: "Public iOS app reviews", access_method: "Public RSS feed", permission_basis: "Publicly visible reviews", date_from: "2026-07-01", date_to: "2026-12-31", items_collected: 320, items_kept: 20, languages: ["en"], known_bias: "Higher-income iOS user base" },
  { id: "src_reddit", name: "Reddit India Communities", type: "reddit", what_it_is: "r/personalfinanceindia, r/indiatravel, r/india", access_method: "Official Reddit API", permission_basis: "Public posts within API terms", date_from: "2026-07-01", date_to: "2026-12-31", items_collected: 480, items_kept: 28, languages: ["en", "hi-Latn"], known_bias: "Skews toward urban tech-savvy users and advice seekers" },
  { id: "src_yt", name: "YouTube Travel & Flatmate Comments", type: "youtube", what_it_is: "Comments on India trip & flatmate budget videos", access_method: "YouTube Data API", permission_basis: "Public comments via official API", date_from: "2026-07-01", date_to: "2026-12-31", items_collected: 310, items_kept: 18, languages: ["en", "hi-Latn"], known_bias: "Brief comments; often lacks full context" },
  { id: "src_social", name: "Public Social Posts", type: "social", what_it_is: "Public posts about splitting trip & dinner bills", access_method: "Public search pages", permission_basis: "Publicly visible posts", date_from: "2026-07-01", date_to: "2026-12-31", items_collected: 220, items_kept: 14, languages: ["en", "hi-Latn"], known_bias: "Performative humour or venting" },
  { id: "src_blog", name: "Personal Finance Blogs", type: "blog_article", what_it_is: "Articles on splitting bills with friends & flatmates", access_method: "Public web pages", permission_basis: "Publicly accessible articles", date_from: "2026-07-01", date_to: "2026-12-31", items_collected: 90, items_kept: 10, languages: ["en"], known_bias: "Editorialized routines" },
  { id: "src_forum", name: "College & Hostel Forums", type: "forum", what_it_is: "Public campus Q&A threads", access_method: "Public forum pages", permission_basis: "Publicly visible threads", date_from: "2026-07-01", date_to: "2026-12-31", items_collected: 130, items_kept: 18, languages: ["en", "hi-Latn"], known_bias: "Younger, smaller-ticket expenses" }
];

const THEMES = [
  { id: "th_math_doubt", name: "Math & split verification friction", definition: "People delay paying because they want to double-check itemized shares or combined partner balances.", lifecycle_stage: "balance_open", origin: "codebook" },
  { id: "th_off_app_upi", name: "Paid via UPI outside the app", definition: "Users square up directly via UPI or bank transfer but never mark it settled in the tracker.", lifecycle_stage: "after_settling", origin: "codebook" },
  { id: "th_awkward_chasing", name: "Social awkwardness raising money", definition: "Payers feel uncomfortable reminding friends or flatmates about money owed.", lifecycle_stage: "reminding", origin: "codebook" },
  { id: "th_netting_wait", name: "Waiting to net against future bills", definition: "Balances stay open because participants expect to offset them on the next outing.", lifecycle_stage: "balance_open", origin: "emerged" },
  { id: "th_unequal_exclusions", name: "Messy exclusions (drinks, veg/non-veg)", definition: "Group bills include items some members skipped, causing manual recalculation.", lifecycle_stage: "added_or_not", origin: "emerged" },
  { id: "th_paywall_ux", name: "Paywall or app UI friction", definition: "Complaints about daily limits, ads, or confusing simplified-debts screens.", lifecycle_stage: "added_or_not", origin: "codebook" },
  { id: "th_cashflow_timing", name: "Salary or cash-flow timing", definition: "Debtor acknowledges the amount but waits until month-end salary.", lifecycle_stage: "settling", origin: "codebook" },
  { id: "th_quiet_routine", name: "Smooth end-of-trip routine", definition: "Groups that settle within days using a clear summary right after the trip.", lifecycle_stage: "settling", origin: "emerged" }
];

const GROUP_TYPES = ["trip", "flatmates", "couple", "colleagues", "family", "friends", "campus"];
const GROUP_SIZES = ["2", "3-5", "6-10", "11+"];
const AMOUNT_BANDS = ["under_500", "500_5k", "5k_50k", "over_50k"];
const METHODS = ["upi_direct", "in_app", "cash", "bank_transfer", "netted_off", "never", "unclear"];
const TIMES = ["days", "weeks", "months", "never", "unknown"];
const OUTCOMES = ["settled", "partly_settled", "still_open", "written_off", "unclear"];
const ROLES = ["pays_first", "keeps_records", "chases", "settles_last", "stays_quiet"];
const TRUST = ["trusts_balance", "checks_history", "recalculates_by_hand", "doubts_entry", "confused_by_simplified_debts"];
const TALK = ["group_chat_nudge", "joke_or_meme", "in_person_reminder", "direct_demand", "avoids_topic"];

const SAMPLE_QUOTES = [
  "Sample: Trip khatam hue 2 weeks ho gaye, everyone sees the balance par koi calculate karke final total nahi bhejta.",
  "Sample: I paid for the cab and hotel, felt super awkward asking friends in the WhatsApp group.",
  "Sample: Paid my share directly on GPay, forgot to mark it settled in the app so it still shows open.",
  "Sample: Half the group didn't drink at dinner, so everyone is still verifying their exact share.",
  "Sample: Bhai paisa kab dega haha — only way we remind each other without making it weird.",
  "Sample: We settled everything within 2 days because one person posted a clean itemized summary.",
  "Sample: Flatmates wait for month-end salary to clear rent and WiFi together.",
  "Sample: Simplified debts confused two people on our Goa trip, they thought the math was wrong."
];

const items = [];
for (let i = 0; i < 150; i++) {
  const src = SOURCES[i % SOURCES.length];
  const gt = GROUP_TYPES[i % GROUP_TYPES.length];
  const gs = GROUP_SIZES[i % GROUP_SIZES.length];
  const ab = AMOUNT_BANDS[i % AMOUNT_BANDS.length];
  const isFast = i % 3 === 0;
  const time = isFast ? "days" : TIMES[(i % 3) + 1];
  const outcome = isFast ? "settled" : OUTCOMES[(i % 4) + 1];
  const method = i % 5 === 0 ? "in_app" : i % 7 === 0 ? "cash" : i % 9 === 0 ? "netted_off" : "upi_direct";
  const themeId = isFast
    ? i % 2 === 0 ? "th_quiet_routine" : "th_off_app_upi"
    : THEMES[i % 6].id;

  const after =
    method === "upi_direct"
      ? i % 2 === 0
        ? "not_marked_balance_wrong"
        : "marked_in_app"
      : method === "in_app"
      ? "settled_in_app"
      : "not_applicable";

  const weight = src.type === "play_store" && i % 4 === 0 ? 0.55 : src.type === "reddit" ? 1.25 : 1.0;

  items.push({
    id: `item_${String(i + 1).padStart(3, "0")}`,
    source_id: src.id,
    date: `2026-${String((i % 6) + 7).padStart(2, "0")}-${String((i % 27) + 1).padStart(2, "0")}`,
    text: SAMPLE_QUOTES[i % SAMPLE_QUOTES.length],
    url: null,
    rating: src.type === "play_store" || src.type === "app_store" ? (i % 5) + 1 : null,
    group_type: gt,
    group_size: gs,
    amount_band: ab,
    lifecycle_stage: THEMES.find((t) => t.id === themeId)?.lifecycle_stage || "balance_open",
    settlement_method: method,
    time_to_settle: time,
    outcome,
    after_settling: after,
    role: ROLES[i % ROLES.length],
    role_perspective: i % 2 === 0 ? "self" : "others",
    trust_signals: [TRUST[i % TRUST.length]],
    off_app_talk: [TALK[i % TALK.length]],
    theme_ids: [themeId],
    quiet_trace: isFast ? (i % 2 === 0 ? "settled_without_friction" : "routine_that_works") : "none",
    weight,
    ai_confidence: Number((0.72 + (i % 25) * 0.01).toFixed(2)),
    human_reviewed: i < 20
  });
}

const golden_set = items.slice(0, 20).map((it, idx) => {
  const isMiss = idx === 2 || idx === 9 || idx === 14;
  return {
    item_id: it.id,
    source_id: it.source_id,
    text: it.text,
    labels: {
      lifecycle_stage: { human: it.lifecycle_stage, ai: it.lifecycle_stage, ai_before_fix: it.lifecycle_stage },
      primary_theme: {
        human: it.theme_ids[0],
        ai: isMiss ? "th_paywall_ux" : it.theme_ids[0],
        ai_before_fix: isMiss || idx === 5 ? "th_paywall_ux" : it.theme_ids[0]
      },
      group_type: { human: it.group_type, ai: it.group_type, ai_before_fix: idx === 7 ? "unknown" : it.group_type },
      settlement_method: {
        human: it.settlement_method,
        ai: idx === 9 ? "in_app" : it.settlement_method,
        ai_before_fix: idx === 9 || idx === 12 ? "in_app" : it.settlement_method
      },
      outcome: {
        human: it.outcome,
        ai: idx === 14 ? "settled" : it.outcome,
        ai_before_fix: idx === 14 || idx === 4 ? "settled" : it.outcome
      }
    },
    failure_type: isMiss ? (idx === 9 ? "UPI read as in-app" : idx === 14 ? "Marked settled read as paid" : "Context misread") : null,
    note: isMiss ? "Human reviewer corrected AI label during blind audit." : "Exact match."
  };
});

const discovery = {
  meta: {
    title: "Independent analysis",
    author: "Product Growth Team",
    product_in_focus: "Shared-expense apps in India",
    business_metric: "Settlement rate: share of shared expenses fully settled within 7 days of being added",
    data_window: { from: "2026-07-01", to: "2026-12-31" },
    is_sample: true
  },
  headlines: [
    { text: "Math verification doubt and awkwardness keep trip balances open even when UPI is easy.", theme_ids: ["th_math_doubt", "th_awkward_chasing"] },
    { text: "Most users settle directly via UPI outside the app, leaving balances unclosed.", theme_ids: ["th_off_app_upi"] },
    { text: "Groups that share a clean itemized summary right after a trip settle in days.", theme_ids: ["th_quiet_routine"] }
  ],
  sources: SOURCES,
  context_anchors: [
    { statement: "[Add figure from the published source and month]", document: "NPCI UPI Monthly Statistics", period: "2026-12", used_for: "Verify that direct UPI is the dominant peer-to-peer rail in India." },
    { statement: "[Add figure from the published source and month]", document: "Play Store Rating Distribution", period: "2026-12", used_for: "Weight 1-star reviews down to match true store rating spread." }
  ],
  pipeline: [
    { step: 1, name: "Collect", what_happens: "Pulls public reviews, Reddit threads, YouTube comments, and blogs using official APIs and RSS feeds.", ai_role: "None", human_check: "Verified source terms and rate limits.", tools: ["Official APIs", "RSS", "Public Scrapers"], items_in: 2500, items_out: 2500, example_before: "Raw 2,500 public posts", example_after: "2,500 stored with metadata" },
    { step: 2, name: "Clean", what_happens: "Removes duplicates, spam, and posts under 8 words; strips names and phone numbers; converts amounts to bands.", ai_role: "Language & Hinglish detection", human_check: "Spot-checked 50 removed posts.", tools: ["Regex PII Stripper", "Deduplicator"], items_in: 2500, items_out: 150, example_before: "Rahul paid 2400 on 9876543210", example_after: "Member paid Rs 500-5k band" },
    { step: 3, name: "Tag", what_happens: "An LLM tags each item against the codebook and quotes the justifying span.", ai_role: "Structured JSON tagging", human_check: "Low-confidence items (<0.75) routed to human review.", tools: ["Prompted LLM"], items_in: 150, items_out: 150, example_before: "Unstructured review text", example_after: "Tagged: trip, upi_direct, th_math_doubt" },
    { step: 4, name: "Find themes", what_happens: "Groups tagged items by lifecycle stage and surfaces new themes not in the initial codebook.", ai_role: "Embedding clustering", human_check: "Human named and merged 3 emerged themes.", tools: ["Embeddings", "Clustering"], items_in: 150, items_out: 8, example_before: "150 tagged items", example_after: "8 lifecycle themes" },
    { step: 5, name: "Validate", what_happens: "Evaluates AI tags against a 20-item blind hand-labelled golden set.", ai_role: "Blind prediction", human_check: "Computed exact match and Cohen's kappa; fixed prompt rules.", tools: ["Golden Set Audit"], items_in: 20, items_out: 20, example_before: "Raw prompt", example_after: "Revised prompt (+10% agreement)" },
    { step: 6, name: "Generate insights", what_happens: "Compares fast vs slow settlements and applies complaint-bias weights.", ai_role: "Cross-tab synthesis", human_check: "Checked against quiet-settlement proxies.", tools: ["Bias Weighting"], items_in: 150, items_out: 9, example_before: "Raw counts", example_after: "9 answered research questions" },
    { step: 7, name: "Size opportunities", what_happens: "Maps themes to the business metric driver tree and scores opportunities.", ai_role: "Drafted first-test ideas", human_check: "Scored Impact and Effort with PM team.", tools: ["RICE-style Scoring"], items_in: 8, items_out: 4, example_before: "8 themes", example_after: "4 ranked opportunities" }
  ],
  themes: THEMES,
  items,
  questions: [
    { id: "q1", question: "Why do people add shared expenses to an app, and what do they expect to happen next?", short_answer: "They want a neutral, shared ledger so nobody forgets who paid.", long_answer: "People add shared expenses to avoid mental math during a trip or month. They expect everyone to see the same numbers and settle up cleanly at the end without awkwardness.", theme_ids: ["th_math_doubt", "th_quiet_routine"], quote_item_ids: ["item_001", "item_006", "item_010"], cant_tell: "We can't tell how many expenses are never logged at all." },
    { id: "q2", question: "What happens between an expense being added and it being settled?", short_answer: "People review the breakdown, ask math questions, and often wait for another bill.", long_answer: "Between logging and paying, debtors inspect line items, especially when drinks or exclusions are involved. Payers hesitate to chase, leaving balances open.", theme_ids: ["th_math_doubt", "th_awkward_chasing"], quote_item_ids: ["item_002", "item_004", "item_008"], cant_tell: "Silent viewing behaviour inside the app is not visible publicly." },
    { id: "q3", question: "What makes some expenses settle within days and others stay open for months?", short_answer: "Clear itemized summaries close balances in days; math doubt and awkwardness drag them out.", long_answer: "Fast settlements happen when one person posts a clear, verified summary right after a trip. Slow settlements happen when exclusions are unclear or payers avoid reminding.", theme_ids: ["th_quiet_routine", "th_math_doubt"], quote_item_ids: ["item_006", "item_001", "item_004"], cant_tell: "Exact day-by-day decay curves require internal product telemetry." },
    { id: "q4", question: "How do people settle in practice, and what do they do afterwards?", short_answer: "Most settle via direct UPI outside the app and often forget to mark it settled.", long_answer: "Direct UPI is the default payment rail in India. Because it happens outside the tracker, users frequently forget to record the payment back, leaving balances artificially open.", theme_ids: ["th_off_app_upi"], quote_item_ids: ["item_003", "item_007", "item_011"], cant_tell: "True share of unrecorded UPI payments." },
    { id: "q5", question: "Who in a group tends to pay first, who settles last, and how do people describe their role?", short_answer: "Self-descriptions favour 'pays first' or 'keeps records'; others are described as 'settles last'.", long_answer: "There is a clear attribution gap: people rarely describe themselves as the slow settler, but frequently describe groupmates that way.", theme_ids: ["th_awkward_chasing"], quote_item_ids: ["item_002", "item_005", "item_009"], cant_tell: "Objective payment order without group-level logs." },
    { id: "q6", question: "What do people check, trust or doubt about the balances they see?", short_answer: "People recalculate by hand when simplified debts or exclusions look unfamiliar.", long_answer: "Simplified debts and unequal splits trigger manual checks. Until the debtor trusts the math, they delay paying.", theme_ids: ["th_math_doubt", "th_unequal_exclusions"], quote_item_ids: ["item_008", "item_004", "item_012"], cant_tell: "How often users abandon a payment mid-check." },
    { id: "q7", question: "What do people say to each other, outside the app, about money owed?", short_answer: "Gentle WhatsApp nudges and Hinglish jokes are common; direct demands are rare.", long_answer: "To preserve friendships, payers use humour ('bhai paisa kab dega') or avoid the topic altogether.", theme_ids: ["th_awkward_chasing"], quote_item_ids: ["item_005", "item_002", "item_013"], cant_tell: "Private 1-on-1 DMs are not included." },
    { id: "q8", question: "How do these patterns differ across group types, group size and amounts involved?", short_answer: "Trips stall on messy multi-payer math; flatmates stall on monthly salary timing.", long_answer: "Larger trip groups (6-10+) have the highest exclusion and netting complexity, while flatmates batch settlements around rent day.", theme_ids: ["th_unequal_exclusions", "th_cashflow_timing"], quote_item_ids: ["item_004", "item_007", "item_014"], cant_tell: "Long-term retention differences by group size." },
    { id: "q9", question: "What unmet needs emerge consistently across conversations?", short_answer: "Users want a verified, zero-awkwardness summary they can share in one tap.", long_answer: "Users consistently ask for transparent itemized math ('why do I owe this?') and a neutral way to share final totals.", theme_ids: ["th_math_doubt", "th_awkward_chasing"], quote_item_ids: ["item_001", "item_006", "item_015"], cant_tell: "Willingness to pay for premium clarity features." }
  ],
  unmet_needs: [
    { id: "un_1", need: "Clear, itemized 'why I owe ₹X' proof before paying", who: "Trip crews & large groups", theme_ids: ["th_math_doubt", "th_unequal_exclusions"], quote_item_ids: ["item_001", "item_004"], opportunity_id: "opp_1" },
    { id: "un_2", need: "Neutral, copyable group summary that removes social awkwardness", who: "Upfront payers", theme_ids: ["th_awkward_chasing"], quote_item_ids: ["item_002", "item_005"], opportunity_id: "opp_1" },
    { id: "un_3", need: "Easy way to reconcile off-app UPI payments back into the ledger", who: "All UPI settlers", theme_ids: ["th_off_app_upi"], quote_item_ids: ["item_003", "item_007"], opportunity_id: "opp_2" }
  ],
  driver_tree: {
    root: "Shared expenses settled within 7 days",
    nodes: [
      { id: "drv_added", label: "Expense added & split accurately", parent: "root" },
      { id: "drv_trusted", label: "Balance is seen, understood & trusted", parent: "root" },
      { id: "drv_nudge", label: "Comfortable moment to square up", parent: "root" },
      { id: "drv_recorded", label: "Off-app UPI payment recorded back", parent: "root" }
    ]
  },
  opportunities: [
    { id: "opp_1", name: "AI Settlement Brief (Verified Math + Neutral Summary)", problem: "Balances stay open because debtors doubt messy math and payers feel awkward chasing.", driver_node_id: "drv_trusted", reach: null, impact: 5, impact_reason: "Directly removes both math doubt and social awkwardness without automated nudges.", confidence: null, effort: 2, theme_ids: ["th_math_doubt", "th_awkward_chasing", "th_unequal_exclusions"], group_types: ["trip", "friends"], question_ids: ["q1", "q2", "q3", "q9"], first_test: "Deploy SettledBy inside Splitwise and measure 7-day settlement rate on trip groups.", change_my_mind: "If users still ask math questions after reading the brief." },
    { id: "opp_2", name: "Off-App UPI Reconciliation Prompt", problem: "Users pay via UPI outside the app and forget to mark the balance settled.", driver_node_id: "drv_recorded", reach: null, impact: 4, impact_reason: "Closes the loop on already-paid expenses.", confidence: null, effort: 2, theme_ids: ["th_off_app_upi"], group_types: ["trip", "flatmates"], question_ids: ["q4"], first_test: "Parse pasted UPI confirmation text in SettledBy.", change_my_mind: "If <20% of users paste partial payments." },
    { id: "opp_3", name: "Partner / Couple Combined Balance View", problem: "Couples on group trips have to manually add their shares to pay in one transfer.", driver_node_id: "drv_added", reach: null, impact: 3, impact_reason: "Reduces manual calculation for couples in larger groups.", confidence: null, effort: 3, theme_ids: ["th_math_doubt"], group_types: ["trip", "couple"], question_ids: ["q8"], first_test: "Add couple-linking option in Settlement Brief.", change_my_mind: "If couple-linked trips are <10% of volume." }
  ],
  bias_ledger: [
    { bias: "Complaint bias", how_it_shows: "1-star Play Store reviews over-represent paywall rants and bugs.", what_we_did: ["Weighted Play Store reviews down (0.55) to match true rating spread", "Analysed 4-5 star reviews separately for smooth routines", "Cross-checked against context anchors"], effect: "Paywall complaints drop after weighting; math & clarity themes rise.", remaining_risk: "Public posts still under-represent silent users." },
    { bias: "Quiet settlements", how_it_shows: "Expenses that settle in days via UPI leave no public trace.", what_we_did: ["Tagged quiet_trace proxies (routines that work, never needed app)", "Treated proxies as directional, not prevalence", "Outlined primary survey & 2-week diary to close the gap"], effect: "Prevents assuming 100% of users struggle.", remaining_risk: "True baseline 7-day rate requires internal telemetry." }
  ],
  golden_set,
  corrections: [
    { id: "cor_1", title: "Hinglish teasing read as hostility", ai_output: "Tagged 'bhai paisa kab dega' as direct_demand.", why_wrong: "In Indian friend groups, teasing is a low-friction nudge, not hostility.", how_caught: "Blind golden-set audit.", fix: "Added Hinglish humour rule to system prompt.", impact: "Theme agreement rose from 75% to 85%." },
    { id: "cor_2", title: "UPI payment read as in-app settlement", ai_output: "Tagged 'sent 500 on GPay' as in_app.", why_wrong: "GPay is an off-app UPI rail outside Splitwise.", how_caught: "Golden-set settlement_method check.", fix: "Explicitly mapped GPay/PhonePe/Paytm to upi_direct.", impact: "Settlement method kappa rose to >0.75." },
    { id: "cor_3", title: "Marked settled read as money paid", ai_output: "Tagged 'marked settled to clear clutter' as settled.", why_wrong: "The user cleared the UI without actually receiving money.", how_caught: "Outcome confusion matrix review.", fix: "Added rule distinguishing ledger-clearing from actual payment.", impact: "Reduced false-positive 'settled' tags." }
  ],
  limitations: [
    "Sample data mode is active; replace via 'Load your own data' for live production runs.",
    "Public posts over-represent vocal users; quiet settlements are estimated via proxies.",
    "Exact rupee amounts are banded to protect user privacy."
  ],
  next_steps: [
    "Run a 2-week expense diary with 8-10 Indian trip and flatmate groups.",
    "Test the SettledBy MVP with 3+ target users on real trip notes.",
    "Measure 7-day settlement lift in an A/B test."
  ]
};

fs.writeFileSync(OUT_PATH, JSON.stringify(discovery, null, 2));
console.log("Generated discovery.json with", items.length, "items and", golden_set.length, "golden set items.");
