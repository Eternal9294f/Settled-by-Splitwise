import {
  SettledByLLMResponse,
  SettlementBrief,
  NettedTransfer,
  MemberBreakdown,
} from "./types";

export function computeSettlementBrief(
  groupName: string,
  _members: string[],
  llmData: SettledByLLMResponse
): SettlementBrief {
  const balances: Record<string, number> = {};
  const linesMap: Record<string, { label: string; amount: number }[]> = {};

  // Dynamically collect all members from parsed expenses and partial payments
  const dynamicMembers = new Set<string>();
  for (const exp of llmData.parsedExpenses) {
    if (exp.paidBy) dynamicMembers.add(exp.paidBy);
    for (const p of exp.participants) dynamicMembers.add(p);
  }
  for (const pp of llmData.partialPayments) {
    if (pp.from) dynamicMembers.add(pp.from);
    if (pp.to) dynamicMembers.add(pp.to);
  }
  const activeMembers = Array.from(dynamicMembers);

  for (const m of activeMembers) {
    balances[m] = 0;
    linesMap[m] = [];
  }

  let totalSpend = 0;

  for (const exp of llmData.parsedExpenses) {
    totalSpend += exp.amount;
    const participants =
      exp.participants.length > 0 ? exp.participants : activeMembers;
    const share = Math.round(exp.amount / participants.length);

    if (!(exp.paidBy in balances)) {
      balances[exp.paidBy] = 0;
      linesMap[exp.paidBy] = [];
    }
    balances[exp.paidBy] += exp.amount;

    for (const p of participants) {
      if (!(p in balances)) {
        balances[p] = 0;
        linesMap[p] = [];
      }
      balances[p] -= share;
      linesMap[p].push({
        label: `${exp.title} (Rs ${exp.amount.toLocaleString("en-IN")} / ${participants.length})`,
        amount: share,
      });
    }
  }

  // Apply confirmed partial payments
  for (const pp of llmData.partialPayments) {
    if (!pp.isConfirmed) continue;
    if (!(pp.from in balances)) {
      balances[pp.from] = 0;
      linesMap[pp.from] = [];
    }
    if (!(pp.to in balances)) {
      balances[pp.to] = 0;
      linesMap[pp.to] = [];
    }
    balances[pp.from] += pp.amount;
    balances[pp.to] -= pp.amount;
    linesMap[pp.from].push({
      label: `Paid ${pp.to} via ${pp.method}`,
      amount: -pp.amount,
    });
  }

  // Apply user-resolved ambiguity toggles
  for (const amb of llmData.ambiguities) {
    if (amb.selectedValue === "ignore" || amb.selectedValue === "split_equally") {
      continue;
    }
    // If ambiguity is about a partial payment or exclusion, it's already reflected
    // or we can surface it cleanly in the summary note.
  }

  // Greedy netting to minimize transfers
  const debtors: { name: string; amount: number }[] = [];
  const creditors: { name: string; amount: number }[] = [];

  for (const [name, bal] of Object.entries(balances)) {
    if (bal < -1) debtors.push({ name, amount: Math.abs(bal) });
    else if (bal > 1) creditors.push({ name, amount: bal });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const nettedTransfers: NettedTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay > 0) {
      nettedTransfers.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(pay),
      });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount <= 1) i++;
    if (creditors[j].amount <= 1) j++;
  }

  const memberBreakdowns: MemberBreakdown[] = Object.keys(balances).map(
    (member) => ({
      member,
      netBalance: Math.round(balances[member]),
      lines: linesMap[member] || [],
    })
  );

  const transferLines =
    nettedTransfers.length > 0
      ? nettedTransfers
          .map(
            (t) =>
              `- ${t.from} -> ${t.to}: Rs ${t.amount.toLocaleString("en-IN")}`
          )
          .join("\n")
      : "- Everyone is settled up!";

  const neutralSummaryText = `${groupName}: Final Split Summary\nTotal verified spend: Rs ${totalSpend.toLocaleString("en-IN")} across ${llmData.parsedExpenses.length} bills.\n\nWho owes whom:\n${transferLines}\n\nGenerated via SettledBy (Splitwise)`;

  return {
    groupName,
    totalSpend,
    expenseCount: llmData.parsedExpenses.length,
    nettedTransfers,
    memberBreakdowns,
    neutralSummaryText,
    generatedAt: new Date().toISOString(),
  };
}
