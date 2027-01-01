# User Flow: SettledBy (Settlement Brief)

## Total Screens: 6

1. **Screen 1: Groups List (Splitwise Home)**
   * Matches Splitwise's native `Groups` tab.
   * Shows active groups (for example, "Goa Trip" with an open balance and a subtle "Open 7+ days" indicator).
   * **User Action:** User taps **"Goa Trip"**.

2. **Screen 2: Group Detail (Entry Point)**
   * Matches Splitwise's native `Group detail` screen.
   * Top header shows group cover image, square group icon, group name, and net balance summary.
   * Horizontal action pills row includes: `Settle up` (orange), `SettledBy` (purple AI pill), `Charts`, `Balances`, `Totals`.
   * **User Action:** User taps **`SettledBy`**.

3. **Screen 3: SettledBy Input Sheet**
   * Matches Splitwise's `Add notes` modal pattern (`Cancel` top-left, `SettledBy` title center, `Generate` top-right).
   * Clean white input area where the user pastes raw WhatsApp chat snippets, trip notes, or partial UPI payments already made outside Splitwise.
   * Includes 1-tap sample presets and a clear note: "Works only from what you paste. Never contacts anyone."
   * **User Action:** User pastes messy text and taps **`Generate`**.

4. **Screen 4: Ambiguity and Item Review**
   * Matches Splitwise's `Confirm items` modal pattern (`Back` top-left, `Review Split` title center, `Confirm` top-right).
   * Displays the LLM's structured extraction:
     * **Parsed Expenses:** Each item, who paid, amount, and participants.
     * **Ambiguity Flags:** Highlighted cards for anything unclear (for example, "Priya sent 500 on GPay: deduct from her share?" or "Amit did not drink: exclude from bar bill?") with simple toggle/confirm chips.
   * **User Action:** User reviews/confirms any flagged ambiguities and taps **`Confirm`**.

5. **Screen 5: Verified Settlement Brief**
   * Splitwise-native summary view with three clean sections:
     1. **Who Owes Whom:** Netted, minimized transfers (for example, "Rahul pays You Rs 1,250").
     2. **Why You Owe Rs X (Itemized Math):** Expandable line-by-line breakdown so nobody doubts the calculation.
     3. **Neutral Group Summary:** A factual, zero-awkwardness text block with a **`Copy Brief`** button so the user can paste it into WhatsApp themselves.
   * **User Action:** User taps **`Copy Brief`** (copies to clipboard with a "Copied!" toast) and taps **`Done`**.

6. **Screen 6: Updated Group Detail (Loop Closed)**
   * Returns to `Group detail` showing a clean confirmation banner ("Settlement Brief ready to share") and updated/reconciled status.
