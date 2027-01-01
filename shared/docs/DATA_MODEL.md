# Data Model: SettledBy (AI-Native Settlement Brief)

## 1. App Navigation & UI State
```typescript
export type ScreenId =
  | "groups_list"          // Screen 1: Splitwise Groups tab
  | "group_detail"         // Screen 2: Goa Trip detail with SettledBy pill
  | "input_sheet"          // Screen 3: Paste messy notes / WhatsApp chat
  | "review_split"         // Screen 4: Ambiguity flags & parsed expenses
  | "settlement_brief"     // Screen 5: Verified brief & Copy Brief
  | "updated_group_detail" // Screen 6: Loop closed confirmation
```

## 2. User Input Schema (Screen 3)
```typescript
export interface SettledByInput {
  groupId: string;
  groupName: string;
  members: string[]; // e.g., ["You", "Rahul", "Priya", "Sam", "Amit"]
  rawText: string;   // Unstructured WhatsApp chat, trip notes, or partial UPI payments
}
```

## 3. Prompted LLM Structured Output Schema (Screen 4)
The LLM parses `rawText` into strict JSON. It must flag ambiguities instead of guessing silently.

```typescript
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
  question: string;        // e.g., "Priya sent Rs 500 on GPay: deduct from her total share?"
  reason: string;          // Why the LLM flagged this
  options: AmbiguityOption[];
  selectedValue: string;   // Updated by user toggle on Screen 4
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
  confidenceScore: number; // 0.0 to 1.0
}
```

## 4. Verified Settlement Brief Schema (Screen 5 & 6)
Computed after the user confirms/resolves `ambiguities` on Screen 4.

```typescript
export interface NettedTransfer {
  from: string;
  to: string;
  amount: number;
}

export interface BreakdownLine {
  label: string;  // e.g., "Bar Portion (Rs 1,200 / 3, excl. Amit)"
  amount: number; // Positive for owed, negative for already paid
}

export interface MemberBreakdown {
  member: string;
  netBalance: number; // Positive = owed, Negative = owes
  lines: BreakdownLine[];
}

export interface SettlementBrief {
  groupName: string;
  totalSpend: number;
  expenseCount: number;
  nettedTransfers: NettedTransfer[];
  memberBreakdowns: MemberBreakdown[];
  neutralSummaryText: string; // Ready-to-copy factual WhatsApp summary
  generatedAt: string;
}
```
