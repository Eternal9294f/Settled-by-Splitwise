export interface DiscoveryItem {
  id: string;
  source_id: string;
  date: string;
  text: string;
  url: string | null;
  rating: number | null;
  group_type: string;
  group_size: string;
  amount_band: string;
  lifecycle_stage: string;
  settlement_method: string;
  time_to_settle: string;
  outcome: string;
  after_settling: string;
  role: string;
  role_perspective: string;
  trust_signals: string[];
  off_app_talk: string[];
  theme_ids: string[];
  quiet_trace: string;
  weight: number;
  ai_confidence: number;
  human_reviewed: boolean;
}

export interface DiscoveryData {
  meta: {
    title: string;
    author: string;
    product_in_focus: string;
    business_metric: string;
    data_window: { from: string; to: string };
    is_sample: boolean;
  };
  headlines: { text: string; theme_ids: string[] }[];
  sources: {
    id: string;
    name: string;
    type: string;
    what_it_is: string;
    access_method: string;
    permission_basis: string;
    date_from: string;
    date_to: string;
    items_collected: number;
    items_kept: number;
    languages: string[];
    known_bias: string;
  }[];
  context_anchors: {
    statement: string;
    document: string;
    period: string;
    used_for: string;
  }[];
  pipeline: {
    step: number;
    name: string;
    what_happens: string;
    ai_role: string;
    human_check: string;
    tools: string[];
    items_in: number;
    items_out: number;
    example_before: string;
    example_after: string;
  }[];
  themes: {
    id: string;
    name: string;
    definition: string;
    lifecycle_stage: string;
    origin: "codebook" | "emerged";
  }[];
  items: DiscoveryItem[];
  questions: {
    id: string;
    question: string;
    short_answer: string;
    long_answer: string;
    theme_ids: string[];
    quote_item_ids: string[];
    cant_tell: string;
  }[];
  unmet_needs: {
    id: string;
    need: string;
    who: string;
    theme_ids: string[];
    quote_item_ids: string[];
    opportunity_id: string;
  }[];
  driver_tree: {
    root: string;
    nodes: { id: string; label: string; parent: string | null }[];
  };
  opportunities: {
    id: string;
    name: string;
    problem: string;
    driver_node_id: string;
    reach: number | null;
    impact: number;
    impact_reason: string;
    confidence: number | null;
    effort: number;
    theme_ids: string[];
    group_types: string[];
    question_ids: string[];
    first_test: string;
    change_my_mind: string;
  }[];
  bias_ledger: {
    bias: string;
    how_it_shows: string;
    what_we_did: string[];
    effect: string;
    remaining_risk: string;
  }[];
  golden_set: {
    item_id: string;
    source_id: string;
    text: string;
    labels: Record<
      string,
      { human: string; ai: string; ai_before_fix: string | null }
    >;
    failure_type: string | null;
    note: string;
  }[];
  corrections: {
    id: string;
    title: string;
    ai_output: string;
    why_wrong: string;
    how_caught: string;
    fix: string;
    impact: string;
  }[];
  limitations: string[];
  next_steps: string[];
}

export function computeEvidenceStrength(
  items: DiscoveryItem[],
  sources: DiscoveryData["sources"]
): "Strong" | "Moderate" | "Thin" {
  const weightedCount = items.reduce((s, it) => s + (it.weight || 1), 0);
  const srcMap = new Map(sources.map((s) => [s.id, s.type]));
  const distinctTypes = new Set(items.map((it) => srcMap.get(it.source_id) || "other"));
  if (weightedCount >= 50 && distinctTypes.size >= 3) return "Strong";
  if (weightedCount >= 20 || distinctTypes.size >= 2) return "Moderate";
  return "Thin";
}

export function computeCohensKappa(pairs: [string, string][]): number {
  const n = pairs.length;
  if (n === 0) return 0;
  let agree = 0;
  const hCounts: Record<string, number> = {};
  const aCounts: Record<string, number> = {};
  for (const [h, a] of pairs) {
    if (h === a) agree++;
    hCounts[h] = (hCounts[h] || 0) + 1;
    aCounts[a] = (aCounts[a] || 0) + 1;
  }
  const po = agree / n;
  const labels = new Set([...Object.keys(hCounts), ...Object.keys(aCounts)]);
  let pe = 0;
  for (const l of labels) {
    pe += ((hCounts[l] || 0) / n) * ((aCounts[l] || 0) / n);
  }
  if (pe >= 1) return 1;
  return Number(((po - pe) / (1 - pe)).toFixed(2));
}

export function computeRankStability(
  opps: { id: string; reach: number; impact: number; confidence: number; effort: number }[],
  targetId: string
): number {
  const steps = [0.5, 1.0, 1.5, 2.0];
  let total = 0;
  let top2Count = 0;
  for (const wR of steps) {
    for (const wI of steps) {
      for (const wC of steps) {
        for (const wE of steps) {
          total++;
          const ranked = [...opps]
            .map((o) => ({
              id: o.id,
              score:
                (Math.pow(o.reach, wR) *
                  Math.pow(o.impact, wI) *
                  Math.pow(o.confidence, wC)) /
                Math.pow(o.effort, wE),
            }))
            .sort((a, b) => b.score - a.score);
          if (ranked[0]?.id === targetId || ranked[1]?.id === targetId) {
            top2Count++;
          }
        }
      }
    }
  }
  return total === 0 ? 0 : Math.round((top2Count / total) * 100);
}

const VALID_METHODS = new Set([
  "in_app",
  "upi_direct",
  "cash",
  "bank_transfer",
  "netted_off",
  "never",
  "unclear",
]);

export function validateDiscoveryJson(raw: unknown): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object") {
    return { valid: false, errors: ["Root must be a JSON object."] };
  }
  const d = raw as Partial<DiscoveryData>;
  if (!d.meta || typeof d.meta.business_metric !== "string") {
    errors.push("meta.business_metric is required.");
  }
  if (!Array.isArray(d.items)) {
    errors.push("items must be an array.");
  } else {
    d.items.forEach((it, idx) => {
      if (!VALID_METHODS.has(it.settlement_method)) {
        errors.push(
          `items[${idx}].settlement_method must be one of: in_app, upi_direct, cash, bank_transfer, netted_off, never, unclear`
        );
      }
    });
  }
  if (!Array.isArray(d.themes)) errors.push("themes must be an array.");
  if (!Array.isArray(d.golden_set)) errors.push("golden_set must be an array.");
  return { valid: errors.length === 0, errors: errors.slice(0, 5) };
}
