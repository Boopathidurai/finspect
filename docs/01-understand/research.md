# Understand

## Problem and evidence

FinSpect investigates historical recurring charges from statements. A debit alone establishes its posting date and amount, while authorization, contractual dates and refund promises require separate evidence. For product context, RBI describes pre-debit notifications in its 2026 e-mandate directions. This provides context for India-specific recurring payments. It provides no evidence about willingness to use FinSpect. [RBI Directions, April 2026](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13374)

| Product | Documented workflow | FinSpect design hypothesis |
| --- | --- | --- |
| Rocket Money | Recurring tab for subscriptions and bills, including upcoming and calendar views. [Product help](https://help.rocketmoney.com/en/articles/3117398-where-can-i-view-my-subscriptions-and-bills) | A statement-first evidence trail may suit users who do not want account linking. |
| Issuer e-mandate controls | Issuer notifications and mandate controls for covered payments. [RBI Directions](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13374) | Posted-transaction review can complement individual mandate notifications. |

Sources consulted 2026-12-04. Screenshots and interviews are pending.

## Personas and interview plan

Recruit 12 consenting adults across salaried households, freelancers and account-linking-averse users (four per group). Ask each to reconstruct their last recurring-charge review from memory, then run a synthetic task: locate a price change, show its evidence and explain the limits. Ask where they currently record promised refunds, how they distinguish transfers and reversals, and which data they would share. Collect task completion and comprehension without names, balances or statements. Report counts and dissenting observations after the study. Persona needs and willingness to import are hypotheses.

## Synthetic CSV profiles

All layouts are invented. Bank compatibility is unverified. UTF-8, optional BOM, first line headers, one record per line. Signed layouts use negative debit and positive credit. Currency is ISO 4217 and amounts must respect its minor units.

| Profile | Header | Date |
| --- | --- | --- |
| Signed | date,description,amount,currency,account,reference | YYYY-MM-DD |
| Card | posted,merchant,total,iso,card,id | MM/DD/YYYY |
| Wallet | day,payee,value,ccy,wallet,txn | DD/MM/YYYY |
| Split | date,description,debit,credit,currency,account,reference | DD-MM-YYYY |
| Balance | date,description,amount,currency,account,reference,balance | YYYY-MM-DD |

## Priorities and candidate gates

P0 is synthetic onboarding, CSV validation, traceable recurrence, price and duplicate rules, and sample isolation. P1 is investigation, settings, aggregate telemetry and private local CSV. P2 is independently verified additional formats, review/export workflow and broader matching. Success targets are 99% valid-row extraction, 100% exact accepted amounts, 90% precision, 85% recall and at most 5 seconds p95 on 5,000 rows. Golden labels must identify the rule and expected source rows, with control negatives, independent review and coverage across all formats. The in-repo smoke scenarios are development fixtures.
