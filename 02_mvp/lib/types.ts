export type ScreenId =
  | "groups_list"
  | "group_detail"
  | "input_sheet"
  | "review_split"
  | "settlement_brief"
  | "updated_group_detail";

export interface SettledByInput {
  groupId: string;
  groupName: string;
  members: string[];
  rawText: string;
}

export interface ParsedExpense {
  id: string;
  title: string;
  category: "cab" | "food" | "stay" | "drinks" | "activity" | "other";
  amount: number;
  paidBy: string;
  participants: string[];
  splitType: "equal" | "custom_exclusion" | "exact";
  notes?: string;
}

export interface AmbiguityOption {
  label: string;
  value: string;
  isDefaultRecommended: boolean;
}

export interface AmbiguityFlag {
  id: string;
  question: string;
  reason: string;
  options: AmbiguityOption[];
  selectedValue: string;
}

export interface PartialPayment {
  id: string;
  from: string;
  to: string;
  amount: number;
  method: "UPI" | "Cash" | "Bank" | "Other";
  isConfirmed: boolean;
}

export interface SettledByLLMResponse {
  parsedExpenses: ParsedExpense[];
  ambiguities: AmbiguityFlag[];
  partialPayments: PartialPayment[];
  missingInfo: string[];
  confidenceScore: number;
}

export interface NettedTransfer {
  from: string;
  to: string;
  amount: number;
}

export interface BreakdownLine {
  label: string;
  amount: number;
}

export interface MemberBreakdown {
  member: string;
  netBalance: number;
  lines: BreakdownLine[];
}

export interface SettlementBrief {
  groupName: string;
  totalSpend: number;
  expenseCount: number;
  nettedTransfers: NettedTransfer[];
  memberBreakdowns: MemberBreakdown[];
  neutralSummaryText: string;
  generatedAt: string;
}
