# Product Requirements Document: SettledBy (Settlement Brief)

## 1. Overview
**Product:** Splitwise (Growth Team)
**Feature:** SettledBy (AI-Native Settlement Brief)
**Strategic Goal:** Increase the percentage of shared expenses fully settled within 7 days of being added.
**Target Segment:** Friends and Trip Crews (71% of surveyed group-expense users).

## 2. Problem Statement
Even when everyone in a group can see their Splitwise balance and paying via UPI is easy, shared expenses stay open past 7 days because:
1. **Verification and Math Friction:** 64% of users had to review the breakdown of their share, and 29% had to ask a question about the math or status before paying.
2. **Off-App Settlement Gap:** 86% of users square up via direct UPI or bank transfer outside the app, leaving partial payments and netted bills unrecorded or confusing.
3. **Social Awkwardness:** 36% of users felt awkward raising money with friends.

Users do not need another reminder. They need a clear, verified final total, an itemized explanation of who owes whom, and a neutral way to share it.

## 3. Hard Constraints
* No automated reminders or nudges sent to people who owe money.
* No monetary incentives, rewards, or gamification.
* No changes to how payments or UPI work.
* The feature must not move money, hold payment credentials, or contact anyone in a group on the user's behalf.
* It must work strictly from what the user provides.

## 4. How the MVP Works (AI-Native Workflow)
1. **Messy Input:** The user pastes raw trip notes, WhatsApp chat snippets, partial UPI payments already made, or Splitwise group text into the Settlement Brief input inside Splitwise.
2. **Prompted LLM Reconciliation (Structured JSON Output):**
   * Parses unstructured, messy, and ambiguous inputs (for example: "Rahul paid 2400 cab, I paid 1800 dinner, Priya already sent 500 on GPay, Amit did not drink").
   * Flags any ambiguities or missing details (for example, unclear split ratios or unconfirmed partial payments) instead of guessing silently.
   * Computes exact itemized shares ("Why you owe Rs X") and minimizes transfers ("Who owes whom").
3. **Verified Breakdown and Neutral Brief:**
   * Displays a clean, Splitwise-native **Settlement Brief** card with line-by-line math so no one has to question the split.
   * Generates a neutral, factual, copyable summary that the user can paste into WhatsApp if they choose.

**Why AI Earns Its Place:** A non-AI calculator or standard Splitwise form cannot parse unstructured chat text, resolve partial off-app UPI payments, infer item exclusions, or draft a neutral, context-aware summary.

## 5. Success and Guardrail Metrics
* **Primary Business Metric:** Percentage of shared expenses fully settled within 7 days of being added.
* **Leading Indicators:**
  * Brief Generation Rate (percentage of open group balances where a user generates a Settlement Brief).
  * Brief Copy Rate (percentage of generated briefs copied by the user).
  * Time to Settlement (median hours from brief generation to marked settled).
* **AI Quality Metric:**
  * Structured Output Accuracy (percentage of generated briefs with zero math errors and accurate ambiguity flags, measured against a 20-item hand-labelled Golden Set).
* **Guardrail Metrics:**
  * Math Dispute Rate (ensuring the brief reduces rather than increases follow-up questions).
  * Group Friction / Abandonment Rate (ensuring users do not abandon the feature due to confusing or inaccurate outputs).
