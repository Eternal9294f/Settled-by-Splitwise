# AI Evidence Log: SettledBy Discovery Engine

## 1. Sources and Volume Analyzed
* **Primary Public Source:** Google Play Store (`com.Splitwise.SplitwiseMobile`, India, English)
  * **Raw Reviews Scraped:** 2,500
  * **Noise / Short Reviews Filtered Out:** 1,417 (fewer than 8 words or generic praise/ads complaints without settlement/group context)
  * **High-Signal Corpus:** 1,083 reviews
* **Primary Research Cross-Check (Bias Correction):**
  * Survey of group-expense users in India (last 3 months), capturing both fast-settlers (within 7 days) and slow-settlers (open >7 days) across Friends/Trip Crews (71%), Partner/Family (14%), and Roommates (7%).
  * **Why Cross-Checking Matters:** Public Play Store reviews over-represent 1-star paywall/bug complaints, while expenses that settle quietly via direct UPI (86% of surveyed users) leave no public trace. Cross-referencing public themes with survey behavior prevents over-indexing on paywall noise and isolates the true 7-day settlement blockers: **Math/Verification Friction (64% reviewed breakdown, 29% asked math questions)** and **Social Awkwardness (36% felt awkward raising money)**.

---

## 2. 20-Item Hand-Labelled Golden Set
Each item below is drawn from `01_discovery_engine/data/high_signal_corpus.json` and hand-labelled for **Primary Opportunity Theme** (`math_verification_friction`, `off_app_settlement_gap`, `paywall_or_app_ux`, `positive_or_other`).

* **Overall Engine Agreement:** **17 / 20 (85%)**
* **Disagreements / Failures:** 3 items (`play_5ed9c8ba`, `play_bf711398`, `play_9614a333`)

| # | Item ID | Source | Hand Label (Ground Truth) | LLM Engine Output | Match? |
|---|---|---|---|---|---|
| 1 | `play_5170b1be-7c46-487f-8d0d-bee8439dac6a` | Play Store | `paywall_or_app_ux` | `paywall_or_app_ux` | Yes |
| 2 | `play_acbf9a11-9482-4dd9-996c-de60c06e17cd` | Play Store | `positive_or_other` | `positive_or_other` | Yes |
| 3 | `play_5ed9c8ba-f7f6-4251-9db8-4482a38f8f10` | Play Store | `math_verification_friction` | `off_app_settlement_gap` | **No** |
| 4 | `play_9360a4d1-d247-47d1-a955-fba61c30a278` | Play Store | `paywall_or_app_ux` | `paywall_or_app_ux` | Yes |
| 5 | `play_1f89836c-3984-4a50-b4e8-a19c46555ce1` | Play Store | `math_verification_friction` | `math_verification_friction` | Yes |
| 6 | `play_f4762e1f-f718-4437-ad24-b5fa5b5d727d` | Play Store | `positive_or_other` | `positive_or_other` | Yes |
| 7 | `play_04b7340f-51f8-4894-991f-19f0a1ed19b7` | Play Store | `positive_or_other` | `positive_or_other` | Yes |
| 8 | `play_c3689285-5066-4397-a4cb-ef641f500f1b` | Play Store | `paywall_or_app_ux` | `paywall_or_app_ux` | Yes |
| 9 | `play_de483332-3613-4624-8451-d6c7fa030d25` | Play Store | `math_verification_friction` | `math_verification_friction` | Yes |
| 10 | `play_cfd81dbf-2abb-4b1a-bfcd-a1fa098ddafb` | Play Store | `paywall_or_app_ux` | `paywall_or_app_ux` | Yes |
| 11 | `play_9614a333-4f5c-459f-ad27-2afc677c9f6a` | Play Store | `off_app_settlement_gap` | `positive_or_other` | **No** |
| 12 | `play_13fd819b-dc44-4fb2-a6a9-3f511e0d4b02` | Play Store | `math_verification_friction` | `math_verification_friction` | Yes |
| 13 | `play_bf711398-3302-4601-9c80-2ff320c60127` | Play Store | `math_verification_friction` | `paywall_or_app_ux` | **No** |
| 14 | `play_d4e580ce-30b6-467b-bd02-1d5af726be21` | Play Store | `paywall_or_app_ux` | `paywall_or_app_ux` | Yes |
| 15 | `play_86452fa6-432e-40af-84f0-302188056ede` | Play Store | `paywall_or_app_ux` | `paywall_or_app_ux` | Yes |
| 16 | `survey_resp_laoy4Bp` | Primary Survey | `math_verification_friction` | `math_verification_friction` | Yes |
| 17 | `survey_resp_RWX4dZj` | Primary Survey | `math_verification_friction` | `math_verification_friction` | Yes |
| 18 | `survey_resp_bZBk9p7` | Primary Survey | `off_app_settlement_gap` | `off_app_settlement_gap` | Yes |
| 19 | `survey_resp_o9rOZ75` | Primary Survey | `math_verification_friction` | `math_verification_friction` | Yes |
| 20 | `survey_resp_aObv9k9` | Primary Survey | `math_verification_friction` | `math_verification_friction` | Yes |

---

## 3. Three Places Where AI Output Was Rejected or Corrected (and Why)
1. **Override 1 (`play_5ed9c8ba-f7f6-4251-9db8-4482a38f8f10` — Couples Combined Settlement):**
   * **AI Output:** Classified as `off_app_settlement_gap` because the user mentioned "one bank transfer."
   * **Human Correction:** Re-labelled as `math_verification_friction`. The user explicitly stated *"Currently, we have to manually calculate the combined balance of both partners"*, which is a calculation/clarity blocker, not a payment-rail issue.
2. **Override 2 (`play_bf711398-3302-4601-9c80-2ff320c60127` — Missing Group Member Balance):**
   * **AI Output:** Classified as `paywall_or_app_ux` because the user mentioned "new update."
   * **Human Correction:** Re-labelled as `math_verification_friction`. Showing the owe balance of only 1 member out of 3 directly destroys trust in the numbers, causing users to stall settlement while they verify manually.
3. **Override 3 (`play_9614a333-4f5c-459f-ad27-2afc677c9f6a` — Off-Record Travel Groups):**
   * **AI Output:** Classified as `positive_or_other` because the review gave 5 stars.
   * **Human Correction:** Re-labelled as `off_app_settlement_gap`. The reviewer explicitly noted *"travel groups, that has many people sharing their money off the record"*, which is a key behavioral signal about off-app settlement.
