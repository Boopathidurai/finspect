# 02 — Primary Customer Personas & Discovery Questions

*Status: All personas below are `[ASSUMPTION]` / `[PROPOSED]` hypotheses constructed from Indian BFSI domain knowledge. Zero customer interviews have been conducted yet; validate via discovery before locking P1/P2 features.*

---

## 1. Primary Customer Personas

### Persona 1: Aarav — The Multi-Account Urban Salaried Professional
- **Profile**: 29, Senior Software Engineer in Bengaluru/Chennai/Hyderabad; earns ₹18–35 LPA.
- **Financial Footprint**: 1 primary salary account (HDFC/ICICI), 1 secondary savings account (SBI/Axis), 2–3 credit cards (for rewards/travel), heavy UPI user (80–150 transactions/month).
- **Leakage Exposure**: Multiple OTT platforms, cloud storage (iCloud/Google One), gym/cult memberships, forgotten annual app-store renewals, occasional double-debit on food delivery/cab aggregators, silent price increases on broadband/OTT.
- **Privacy Posture**: Understands data monetization; refuses to grant SMS read permissions or link Gmail to consumer fintech apps. Comfortable running a local web app or Docker/JAR locally.
- **Core Job-to-be-Done**: "Once a quarter, let me drop in my bank and card CSVs and show me in 2 minutes what I'm paying repeatedly, what went up in price, and whether I got double-charged."

### Persona 2: Meera — The Independent Indian Freelancer / Solo Consultant
- **Profile**: 33, Independent Product Designer / Developer / Content Strategist; bills Indian and international clients.
- **Financial Footprint**: 1 savings/current account (HDFC/Axis/ICICI), 1 international-enabled credit card; mixes personal and business SaaS subscriptions (Figma, Notion, Adobe, AWS, ChatGPT/Claude, domain renewals, Zoho).
- **Leakage Exposure**: High — idle SaaS tools kept after a client project ends, USD-to-INR forex markups + GST making renewals fluctuate slightly in INR (breaking naive exact-amount matchers), annual domain/hosting renewals, duplicate software seats.
- **Privacy Posture**: High — bank statements contain client identities, retainer amounts, and tax-sensitive cash flows she will not upload to an unknown cloud startup.
- **Core Job-to-be-Done**: "Help me audit my recurring software and overhead burn before quarterly advance tax / GST filing, and track which tools I actually cancelled."

### Persona 3: Karthik & Priya — The Dual-Income Household Auditor (Secondary Persona)
- **Profile**: 36 & 34, salaried couple sharing household bills across 2 bank accounts and 2 credit cards.
- **Leakage Exposure**: Overlapping family subscriptions (two separate Prime/Spotify/iCloud plans), utility bill spikes, forgotten insurance/club add-ons.
- **Core Job-to-be-Done**: "Merge our exported statements locally for a weekend financial clean-up without mixing up duplicate file uploads or losing track of whose card paid what."

### Explicit Anti-Personas (Out of Scope for 30-Day MVP)
- **Active Day Traders / Crypto Investors**: High-frequency brokerage/margin flows are not subscription/leakage auditing.
- **MSMEs needing full GST/TDS double-entry accounting**: LeakRadar is an audit & leakage tool, not Tally/Zoho Books.
- **Users demanding zero-effort automatic background sync**: Incompatible with the privacy-first, no-AA, local-first P0 architecture.

---

## 2. Customer Discovery Interview Guide (Non-Leading / Mom-Test Style)
*Conduct 5–10 interviews (15–20 mins each) across Persona 1 and Persona 2. Record raw notes in `evidence/01-understand/` without paraphrasing into confirmation.*

### A. Current Behavior & Statement Export Friction
1. "Walk me through the last time you checked your bank or credit card statements to see where your money was going. What triggered you to look?"
2. "Which exact banks and credit cards do you use, and when you download statements, what format do you actually get (CSV, Excel, PDF)? How long did it take last time?"
3. "Have you ever tried uploading or importing your bank statements into Excel or another app? What broke or annoyed you?"

### B. Leakage Reality & Pain Severity
4. "Think about the last 12 months — can you recall a specific time you discovered a recurring charge, price increase, or duplicate debit you didn't expect? How did you find it, and how much was it?"
5. "When you found that unexpected charge, what did you actually do to resolve it (cancel, email support, raise a bank dispute)? Did you follow up to confirm the refund?"
6. "How do you currently track recurring payments across UPI AutoPay, credit card SI, and international SaaS tools?"

### C. Privacy, Trust & Local-First Trade-offs
7. "Have you used apps like CRED, Fold, Axio, or Jupiter? If you stopped using or avoided any of them, what specifically made you hesitate?"
8. "If a tool ran completely on your own laptop with zero cloud upload, would you be willing to download CSVs from your bank once a month/quarter? What is the maximum time you'd spend doing that?"
9. "If the tool deletes all your uploaded statement data when you close it (unless you explicitly export a report), is that reassuring or frustrating?"

### D. Trust in Findings & Evidence
10. "If an app flags a transaction as a 'potential duplicate' or 'price increase', what exact proof on screen would you need before you trust it enough to contact your bank or cancel a service?"
