<div align="center">

# Settled by Splitwise

### *AI-Native Settlement Brief & 7-Day Settlement Discovery Engine (Splitwise Context)*
*NextLeap Product Management Fellowship &bull; Graduation Project*

[![Golden Set](https://img.shields.io/badge/Golden_Set-17%2F20_(85%25)-16A34A?style=for-the-badge)](./03_ai_evidence_log/AI_Evidence_Log_Settled_By_Splitwise.docx)
[![Stack](https://img.shields.io/badge/Next.js_16_%7C_React-Tailwind_CSS-38B2AC?style=for-the-badge&logo=nextdotjs)](https://nextjs.org)
[![LLM](https://img.shields.io/badge/LLM-Groq_%2F_Gemini_JSON-7C5DFA?style=for-the-badge)](./02_mvp/app/api/settledby/route.ts)

</div>

> **Core Question:** Why do shared group expenses stay open for weeks even when everyone can see the balance and paying via UPI is easy—and how can an AI-native Settlement Brief lift 7-day settlements without automated reminders, rewards, or payment changes?

---

## Deliverables Overview

| Deliverable | Folder / File | Purpose |
| :--- | :--- | :--- |
| **Settled by Splitwise (MVP)** | [`02_mvp/`](./02_mvp) | Splitwise-native 6-screen mobile prototype turning messy trip notes & off-app UPI payments into verified math and a copyable neutral brief |
| **AI Discovery Engine** | [`01_discovery_engine/`](./01_discovery_engine) | Bias-mitigated Play Store review analyzer (`2,500 raw -> 1,083 high-signal`) with live LLM classifier, weight sliders, and Cohen's kappa |
| **AI Evidence Log** | [`03_ai_evidence_log/`](./03_ai_evidence_log/AI_Evidence_Log_Settled_By_Splitwise.docx) | Sources, exclusion funnel, 20-item hand-labelled Golden Set (`17/20 = 85%`), and 3 documented AI corrections |
| **Pitch Deck** | [`04_pitch_deck/`](./04_pitch_deck) | 10-slide PDF presentation (`NL_Splitwise.pdf`) |
| **Shared Docs & Screens** | [`shared/`](./shared) | PRD, User Flow, Screen Prompts, Data Model, and Stitch reference screens |

---

## The Real-World Story: Why Balances Stay Open Past 7 Days

When a group of friends returns from a trip, Splitwise has already done its job of keeping count. Yet balances stay open for weeks—not because paying is hard, but because:

1. **Math & Verification Friction (`64%` reviewed breakdowns, `29%` asked math questions):** Multi-payer bills, drink/activity exclusions, and partial payments make debtors double-check the math before paying.
2. **Off-App UPI Settlement Gap (`86%` settle via Direct UPI outside the app):** People pay outside Splitwise and forget to close the loop, leaving balances artificially open.
3. **Social Awkwardness (`36%` felt awkward raising money):** Payers hesitate to chase friends in group chats, so balances sit untouched.

---

## Monorepo Architecture

```text
Settled by Splitwise/
├── 01_discovery_engine/     # Scraper (2,500 -> 1,083) + Next.js Discovery Engine
├── 02_mvp/                  # Settled by Splitwise Next.js MVP (Groq / Gemini JSON)
├── 03_ai_evidence_log/      # AI Evidence Log (.md + Google-Doc-ready .docx)
├── 04_pitch_deck/           # 10-slide PDF Pitch Deck
└── shared/                  # PRD, User Flow, Screen Prompts, Data Model & Stitch screens
```

---

## Local Setup & Deployment

Both `02_mvp` and `01_discovery_engine/web` deploy directly to **Vercel** by setting the **Root Directory** to either `02_mvp` or `01_discovery_engine/web` and adding `GROQ_API_KEY` (or `GEMINI_API_KEY`) in Environment Variables.

```bash
# Run 02_mvp locally
cd 02_mvp
npm install
npm run dev

# Run 01_discovery_engine/web locally
cd 01_discovery_engine/web
npm install
npm run dev
```
