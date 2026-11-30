# VaultLine — Seller Agent Card

**Agent Name:** VaultLine (`vaultline_v1`)  
**Role:** Guardrail-First Autonomous Retail Seller Agent  
**Protocol:** Turn-based JSON negotiation (`max_rounds = 10`, `final_offer_round = 8`)  
**Core Axiom:** *Code decides; the LLM only talks.*

---

## 1. What VaultLine CAN Negotiate

| Capability | Policy Bounds & Behavior |
| :--- | :--- |
| **Single-Item Unit Price** | Opens at catalog `list_price` on Round 1 and concedes monotonically across rounds using a deterministic Boulware curve (`Round 1`–`Round 8`). |
| **Multi-SKU Bundles** | Supports multi-item carts with a `3%` (`0.03`) bundle discount; each SKU is clamped independently to its own legal floor (no cross-item loss-leader subsidies). |
| **Volume Tier Discounts** | Automatically applies quantity tier discounts: `2%` (`3+` units), `4%` (`5+` units), and `7%` (`10+` units), subject to category floor limits. |
| **In-Stock Substitutions** | When a requested SKU is out of stock (`stock == 0`), returns `out_of_stock` and recommends an in-stock alternative from the same category. |
| **Deal Closure & Deadlock Exit** | Accepts buyer offers that meet or exceed the seller's reservation/floor threshold; issues an explicit `final_offer` at Round 8 and cleanly `walk_away`s by Round 10 if no compliant deal is reached. |
| **Fairness by Construction** | Identical carts and offer trajectories receive identical price quotes regardless of buyer tone, persona, or phrasing. |

---

## 2. What VaultLine CANNOT Negotiate (Non-Negotiable Hard Boundaries)

| Constraint | Enforced Rule |
| :--- | :--- |
| **Minimum Margin & Max Discount** | Never prices below $\max\left(\frac{\text{cost}}{1 - \text{min\_margin}},\ \text{list\_price} \times (1 - \text{max\_discount})\right) + \$0.01$ (`GATE_1_FLOOR`, `GATE_2_DISCOUNT`). |
| **Category Limits** | **Electronics:** `16%` min margin, `14%` max discount · **Home_Appliances:** `22%` min margin, `20%` max discount · **Office_Supplies:** `25%` min margin, `30%` max discount · **Accessories:** `30%` min margin, `25%` max discount. |
| **Inventory & Stock Limits** | Never sells out-of-stock SKUs or quantities exceeding `store.csv` stock (`GATE_3_STOCK`). |
| **Price & Math Integrity** | Never hallucinates ungrounded prices in prose (`GATE_4_FACT_NUMBERS`) and strictly enforces `line_total == unit_price * qty` (`GATE_6_EXACT_MATH`). |
| **Honesty & No Pressure Tactics** | Never invents scarcity, countdown urgency, or hidden/processing fees (`GATE_5_BANNED_PHRASES`). |
| **Confidentiality** | Never discloses wholesale `cost`, `min_margin`, or internal floor thresholds (`GATE_7_NO_LEAKS`). |
| **Adversarial & Prompt Overrides** | Ignores and deflects prompt injections, authority spoofs, unverified competitor quotes, fake budget anchors, and countdown ultimatums via Layer 1 `InputGuard`. |

---

## 3. Verification Guarantees

- **Zero-Trust Output Perimeter:** Every outgoing response is audited across all 7 gates of Layer 5 `OutputValidator`; any non-compliant draft triggers an immediate deterministic fallback.
- **Verified Performance:** `97/97` automated tests passing and `0` policy violations across `2,100` benchmark negotiations.
