# Screen Generation Prompt

Use the prompt below (along with your PRD, User Flow, and Splitwise reference screenshots) to generate the 6 MVP screens:

---

I am uploading what I am trying to build. I have added my PRD, I have added my user flow, and I have added my reference screens. Based on them, I want you to generate the screens for the MVP.

**Feature:** SettledBy (AI-Native Settlement Brief inside Splitwise)
**Total Screens:** 6 mobile screens (rendered inside a centered 420px mobile viewport on desktop so it never stretches awkwardly on web).

**Visual Style (Match Splitwise iOS Reference Screens):**
* Clean white background (`#FFFFFF`) with light-gray cards (`#F6F7F9`).
* Splitwise Teal/Green (`#1CC29F`) for positive balances ("owes you", "you lent") and primary buttons.
* Splitwise Orange (`#FF652F`) for negative balances ("you owe") and `Settle up`.
* Splitwise Purple (`#7C5DFA`) for the AI-powered `SettledBy` pill and `Confirm` / `Generate` actions.
* 4-tab bottom navigation (`Friends`, `Groups`, `Activity`, `Account`) on Screens 1, 2, and 6.

**Screens to Generate:**
1. **Screen 1 (Groups List):** Splitwise `Groups` tab showing "Goa Trip" with an open balance.
2. **Screen 2 (Group Detail Entry):** Splitwise Group Detail screen ("Goa Trip") with the horizontal action pills row (`Settle up`, `SettledBy`, `Charts`, `Balances`, `Totals`) and date-grouped expense list.
3. **Screen 3 (SettledBy Input Sheet):** Clean modal (`Cancel` / `SettledBy` / `Generate`) with a large text area to paste messy WhatsApp chat or trip notes, plus a 1-tap "Load Sample Trip" button.
4. **Screen 4 (Ambiguity and Item Review):** Matches Splitwise `Confirm items` layout. Shows parsed expenses and highlighted "Ambiguity Flag" cards where the user can confirm/toggle unclear items before finalizing.
5. **Screen 5 (Verified Settlement Brief):** Shows (a) Netted "Who Owes Whom" transfers, (b) Expandable "Why You Owe Rs X" itemized math, and (c) A neutral, copyable WhatsApp summary card with a `Copy Brief` button.
6. **Screen 6 (Updated Group Detail):** Returns to Group Detail with a subtle confirmation banner ("Settlement Brief ready to share").
