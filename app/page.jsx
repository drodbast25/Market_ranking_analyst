"use client";
import { useState, useEffect } from "react";

// ============================================================
// COUNTRY DATA CONFIG
// ============================================================
const COUNTRY_PROFILES = {
  chile: {
    id: "chile", name: "Chile", flag: "🇨🇱",
    baseline: {
      opportunity_size: 4, demand_maturity: 4, regulatory_complexity: 4,
      operational_ease: 5, local_presence_required: 4,
      channel_fit: 4, buyer_maturity: 4, price_sensitivity: 3, sales_speed: 3
    },
    context: "Most open economy in LATAM. Stable institutions, English adoption, strong B2B culture. Key sectors: mining, energy, agritech."
  },
  peru: {
    id: "peru", name: "Perú", flag: "🇵🇪",
    baseline: {
      opportunity_size: 4, demand_maturity: 3, regulatory_complexity: 3,
      operational_ease: 3, local_presence_required: 3,
      channel_fit: 4, buyer_maturity: 3, price_sensitivity: 3, sales_speed: 3
    },
    context: "Growing fast. World-class mining portfolio. More complex operationally than Chile but high upside. Relationships are central."
  },
  mexico: {
    id: "mexico", name: "México", flag: "🇲🇽",
    baseline: {
      opportunity_size: 5, demand_maturity: 4, regulatory_complexity: 3,
      operational_ease: 3, local_presence_required: 2,
      channel_fit: 4, buyer_maturity: 4, price_sensitivity: 3, sales_speed: 3
    },
    context: "Largest market but highest entry friction. Nearshoring boom creates strong demand. Local presence and trusted networks are essential."
  },
  colombia: {
    id: "colombia", name: "Colombia", flag: "🇨🇴",
    baseline: {
      opportunity_size: 4, demand_maturity: 3, regulatory_complexity: 3,
      operational_ease: 3, local_presence_required: 3,
      channel_fit: 4, buyer_maturity: 3, price_sensitivity: 3, sales_speed: 3
    },
    context: "Fastest-growing major economy in LATAM. Strong tech and startup ecosystem in Bogotá and Medellín. Oil, mining and agri sectors active. Security context improving."
  },
  argentina: {
    id: "argentina", name: "Argentina", flag: "🇦🇷",
    baseline: {
      opportunity_size: 3, demand_maturity: 4, regulatory_complexity: 2,
      operational_ease: 2, local_presence_required: 3,
      channel_fit: 3, buyer_maturity: 4, price_sensitivity: 2, sales_speed: 2
    },
    context: "Sophisticated buyers and strong technical talent, but macro volatility, currency controls and regulatory instability create high operational friction. High-risk, high-upside."
  },
  brasil: {
    id: "brasil", name: "Brasil", flag: "🇧🇷",
    baseline: {
      opportunity_size: 5, demand_maturity: 4, regulatory_complexity: 2,
      operational_ease: 2, local_presence_required: 2,
      channel_fit: 3, buyer_maturity: 4, price_sensitivity: 3, sales_speed: 2
    },
    context: "Largest market in LATAM by far but extremely complex: Portuguese language, heavy tax burden, long sales cycles and strong need for local presence. High reward for those who commit."
  },
  ecuador: {
    id: "ecuador", name: "Ecuador", flag: "🇪🇨",
    baseline: {
      opportunity_size: 3, demand_maturity: 3, regulatory_complexity: 3,
      operational_ease: 3, local_presence_required: 3,
      channel_fit: 3, buyer_maturity: 3, price_sensitivity: 2, sales_speed: 3
    },
    context: "Dollarized economy, politically volatile but operationally straightforward. Oil and mining sectors active. Smaller market, good as a testing ground or alongside Perú."
  },
  uruguay: {
    id: "uruguay", name: "Uruguay", flag: "🇺🇾",
    baseline: {
      opportunity_size: 2, demand_maturity: 4, regulatory_complexity: 5,
      operational_ease: 5, local_presence_required: 4,
      channel_fit: 3, buyer_maturity: 4, price_sensitivity: 3, sales_speed: 4
    },
    context: "Most stable and business-friendly environment in LATAM. Small market but high buyer sophistication. Strong tech and agritech ecosystem. Often used as regional HQ base."
  }
};

// ============================================================
// WEBSITE READER — uses Claude API with web_search tool
// ============================================================
async function fetchCompanyWebsite(url) {
  if (!url || url.trim() === "") return null;

  // Normalise URL
  let target = url.trim();
  if (!/^https?:\/\//i.test(target)) target = "https://" + target;

  try {
    const prompt = `Visit this company website and extract key information for a B2B market entry analysis: ${target}

Return ONLY valid JSON with no markdown, no preamble:
{
  "company_description": "1-2 sentence description of what the company does",
  "core_products": "Main products or services offered (1-2 sentences)",
  "target_customers": "Who their customers are — industry, company size, buyer type",
  "value_proposition": "What makes their offer distinctive or differentiated",
  "existing_markets": "Countries or regions where they currently operate or have sold",
  "latam_signals": "Any mention of LATAM, Spanish-language content, or regional presence (or 'none found')",
  "company_size_signal": "Any signals about company size — employees, revenue, funding (or 'not found')",
  "tech_maturity": "Signal about how mature/established their product is (early stage / established / scaling)",
  "confidence": "high | medium | low — how much useful content was extractable from the site"
}`;

    const response = await fetch("/api/website", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    if (!data.text) return null;

    const clean = data.text.replace(/```json|```/g, "").trim();
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    return JSON.parse(jsonMatch[0]);
  } catch (e) {
    return null;
  }
}

// ============================================================
// SCORING ENGINE
// ============================================================
function computeScore(assessment, country) {
  const b = country.baseline;
  const a = assessment;

  let langScore = { none: 1, basic: 2, conversational: 3, fluent: 4, native: 5 }[a.language_readiness] || 2;
  let budgetScore = { lt20k: 1, "20_50k": 2, "50_150k": 3, "150k_plus": 5 }[a.entry_budget] || 2;
  let commCapScore = a.dedicated_resource ? 4 : 2;
  let supportScore = { none: 1, remote_only: 3, hybrid: 4, local_required: 2 }[a.support_model] || 2;
  let intlExpScore = parseInt(a.international_experience) || 2;

  let ticketFit = { lt10k: b.buyer_maturity >= 4 ? 3 : 4, "10_50k": 4, "50_200k": b.buyer_maturity >= 4 ? 5 : 3, "200k_plus": b.buyer_maturity >= 4 ? 4 : 2 }[a.avg_ticket] || 3;
  let channelFit = b.channel_fit;
  let buyerFit = { direct: b.buyer_maturity, channel_partner: b.channel_fit, both: Math.round((b.buyer_maturity + b.channel_fit) / 2) }[a.sales_model] || 3;
  let priceFit = Math.min(5, Math.max(1, parseInt(a.price_sensitivity_tolerance) + (b.price_sensitivity - 3)));
  let speedFit = { lt3mo: b.sales_speed >= 4 ? 4 : 1, "3_6mo": b.sales_speed >= 3 ? 4 : 2, "6_12mo": 4, "12mo_plus": 5 }[a.expected_speed] || 3;

  let execPenalty = 0, commBonus = 0, riskPenalty = 0;

  if (langScore <= 2) { execPenalty += 1.5; riskPenalty += 0.5; }
  if (budgetScore <= 2 && b.local_presence_required <= 2) { riskPenalty += 2; }
  if ((a.sales_model === "channel_partner" || a.preferred_channel === "distributor") && b.channel_fit >= 4) { commBonus += 1; }
  if ((a.avg_ticket === "50_200k" || a.avg_ticket === "200k_plus") && a.sales_model === "direct" && b.buyer_maturity >= 4) { ticketFit = Math.min(5, ticketFit + 1); }
  if (a.support_model === "local_required" && b.local_presence_required <= 2) { riskPenalty += 2; }
  if (intlExpScore <= 2 && b.operational_ease <= 3) { riskPenalty += 1.5; }
  if (a.expected_speed === "lt3mo" && b.sales_speed <= 3) { speedFit = Math.max(1, speedFit - 2); riskPenalty += 1; }
  if (!a.dedicated_resource) { execPenalty += 1; }
  if (a.industry === "mining" && (country.id === "chile" || country.id === "peru")) { commBonus += 0.5; }
  if (budgetScore >= 5) { riskPenalty = Math.max(0, riskPenalty - 1); }
  // Brasil: Portuguese penalty unless fluent/native — language gap is severe here
  if (country.id === "brasil" && langScore <= 3) { riskPenalty += 2; execPenalty += 1; }
  // Argentina: macro volatility penalty always applied, reduced if large budget
  if (country.id === "argentina") { riskPenalty += 2; if (budgetScore >= 4) riskPenalty -= 0.5; }
  // Ecuador: small market penalty for high-ticket enterprise deals
  if (country.id === "ecuador" && (a.avg_ticket === "200k_plus")) { riskPenalty += 1; }
  // Uruguay: small market penalty — not viable as sole first market for growth-stage companies
  if (country.id === "uruguay" && budgetScore <= 2) { riskPenalty += 1; }
  // Mining sector bonus: Peru, Chile, Ecuador, Colombia
  if (a.industry === "mining" && (country.id === "ecuador" || country.id === "colombia")) { commBonus += 0.3; }

  const marketAttr = (b.opportunity_size + b.demand_maturity) / 2;
  const easeEntry = (b.regulatory_complexity + b.operational_ease + b.local_presence_required) / 3;
  const commFit = Math.min(5, (ticketFit + channelFit + buyerFit + priceFit + speedFit) / 5 + commBonus);
  const execReady = Math.max(1, (langScore + budgetScore + commCapScore + supportScore + intlExpScore) / 5 - execPenalty);
  const penalty = Math.min(10, riskPenalty);

  const raw = (marketAttr / 5 * 100 * 0.30)
    + (easeEntry / 5 * 100 * 0.20)
    + (commFit / 5 * 100 * 0.30)
    + (execReady / 5 * 100 * 0.20)
    - penalty;

  return {
    country_id: country.id,
    market_attractiveness: Math.round(marketAttr * 10) / 10,
    ease_of_entry: Math.round(easeEntry * 10) / 10,
    commercial_fit: Math.round(commFit * 10) / 10,
    execution_readiness: Math.round(execReady * 10) / 10,
    risk_penalty: Math.round(penalty * 10) / 10,
    total_score: Math.round(Math.min(100, Math.max(0, raw)))
  };
}

function runScoring(assessment) {
  return Object.values(COUNTRY_PROFILES)
    .map(c => ({ ...computeScore(assessment, c), country: c }))
    .sort((a, b) => b.total_score - a.total_score);
}

// ============================================================
// AI GENERATOR
// ============================================================
async function generateAIContent(assessment, scores, companyName, webContext) {
  const top = scores[0], second = scores[1], third = scores[2];
  const name = companyName || "the company";

  const companySummary = `Company: ${name}. Industry: ${assessment.industry}, Product: ${assessment.product_type}, Avg ticket: ${assessment.avg_ticket}, Sales model: ${assessment.sales_model}, Language readiness: ${assessment.language_readiness}, Entry budget: ${assessment.entry_budget}, Intl experience: ${assessment.international_experience}/5, Dedicated LATAM resource: ${assessment.dedicated_resource ? "yes" : "no"}, Post-sale support: ${assessment.support_model}, Preferred channel: ${assessment.preferred_channel}, Expected speed to revenue: ${assessment.expected_speed}`;

  const webSection = webContext ? `
WEBSITE INTELLIGENCE (extracted from ${assessment.company_url}):
- Description: ${webContext.company_description || "n/a"}
- Core products/services: ${webContext.core_products || "n/a"}
- Target customers: ${webContext.target_customers || "n/a"}
- Value proposition: ${webContext.value_proposition || "n/a"}
- Existing markets: ${webContext.existing_markets || "n/a"}
- LATAM signals: ${webContext.latam_signals || "none found"}
- Company size signal: ${webContext.company_size_signal || "not found"}
- Tech/product maturity: ${webContext.tech_maturity || "n/a"}

Use this website intelligence to make the analysis more specific and grounded. Reference actual product details, existing market experience, or LATAM signals where relevant. If the website reveals gaps or mismatches with the assessment answers, flag them in the BDM notes.` : `
No website provided — analysis based on assessment answers only.`;

  const allScoresText = scores.map((s, i) =>
    `${i + 1}. ${s.country.name}: ${s.total_score}/100 — Market Attractiveness: ${s.market_attractiveness}, Ease of Entry: ${s.ease_of_entry}, Commercial Fit: ${s.commercial_fit}, Execution Readiness: ${s.execution_readiness}, Risk Penalty: -${s.risk_penalty}`
  ).join("\n");

  const prompt = `You are a senior Latin America market development advisor working with a trade promotion agency (New Zealand Trade and Enterprise). Your role is to help BDMs prepare strategic briefings for NZ companies evaluating LATAM market entry.

COMPANY PROFILE (from assessment):
${companySummary}
${webSection}

SCORING RESULTS — ${scores.length} countries ranked (out of 5 per component, total out of 100):
${allScoresText}

Generate a strategic briefing for the BDM. Focus analysis on the top 3 ranked countries but acknowledge the full ranking. Be specific to this company — reference their actual product, website details if available, and commercial profile. No generic LATAM advice.

Respond ONLY with valid JSON, no markdown, no preamble:

{
  "narrative": {
    "p1": "Why ${top.country.name} is the recommended first market — reference specific product, commercial model, and any website signals. Max 85 words.",
    "p2": "Why ${second.country.name} is a viable second option — what specifically makes it interesting for this company. Max 85 words.",
    "p3": "Why ${third.country.name} is third — and a brief note on why the lower-ranked markets are not recommended as first markets for this company. Max 90 words."
  },
  "web_summary": ${webContext ? `"2-sentence summary of what was found on the website and how it informed the analysis"` : `null`},
  "bdm_notes": "3-4 sentences of internal notes for the BDM: what to flag, what conversation to have, what to watch out for. Flag any gaps or mismatches between website content and assessment answers if relevant. Internal only.",
  "risks": [
    {"title": "Short title", "description": "Specific risk for this company", "validate": "Concrete validation action in 2-4 weeks"},
    {"title": "...", "description": "...", "validate": "..."},
    {"title": "...", "description": "...", "validate": "..."},
    {"title": "...", "description": "...", "validate": "..."}
  ],
  "entry_mode": {
    "mode": "one of: distributor_led | rep_agent | direct_exploration | pilot_first | partner_first | digital_first",
    "label": "Human-readable label",
    "rationale": "Why this fits their specific profile — 2 sentences.",
    "first_step": "The single most important first action for the BDM to recommend"
  },
  "plan": {
    "phase1": {"theme": "Foundation", "tasks": ["Task 1", "Task 2", "Task 3"]},
    "phase2": {"theme": "Activation", "tasks": ["Task 1", "Task 2", "Task 3"]},
    "phase3": {"theme": "Validation", "tasks": ["Task 1", "Task 2", "Task 3"]}
  }
}`;

  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) throw new Error("API error");
  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return JSON.parse(data.text.replace(/```json|```/g, "").trim());
}

function buildFallback(assessment, scores, companyName) {
  const top = scores[0], second = scores[1], third = scores[2];
  const name = companyName || "this company";
  return {
    narrative: {
      p1: `${top.country.name} is the recommended first market for ${name}. With a score of ${top.total_score}/100, it offers the strongest alignment between market conditions, their commercial model, and current execution capacity.`,
      p2: `${second.country.name} (${second.total_score}/100) is a viable second option. It offers strong commercial upside but requires more relationship-building time and operational preparation.`,
      p3: `${third.country.name} scores ${third.total_score}/100 and is not recommended as first market at this stage. The combination of higher execution requirements and current capacity creates unnecessary risk.`
    },
    web_summary: null,
    bdm_notes: `Recommend clarifying the company's realistic timeline expectations before committing. The execution readiness score suggests gaps to address — particularly around language and local support — that the BDM should raise in the next conversation.`,
    risks: [
      { title: "Language & relationship barriers", description: "B2B sales in LATAM depend heavily on Spanish-language relationship-building.", validate: "Identify a bilingual commercial resource or trusted local partner before the first market visit." },
      { title: "Sales cycle length", description: "Complex B2B sales cycles in LATAM often run 30–60% longer than expected.", validate: "Conduct 3–5 exploratory calls with potential buyers to calibrate realistic timelines." },
      { title: "Channel availability", description: "The preferred route to market may not match the actual partner landscape in the target market.", validate: "Map 3–5 potential channel partners and assess their client portfolios within 30 days." },
      { title: "Budget adequacy", description: "Initial budget may underestimate the true cost of establishing credibility and closing first deals.", validate: "Build a 90-day cost model including 2–3 market visits, local advisory, and conversion costs." }
    ],
    entry_mode: {
      mode: "partner_first", label: "Partner-First Approach",
      rationale: "Given current capacity constraints, entering through a trusted local partner reduces risk and accelerates credibility.",
      first_step: "Define the ideal partner profile and identify 3–5 candidate organisations in the target market."
    },
    plan: {
      phase1: { theme: "Foundation", tasks: ["Define ideal partner profile and map 5 candidate organisations", "Prepare Spanish-language company presentation and product overview", "Plan first market visit with 6–8 structured meetings"] },
      phase2: { theme: "Activation", tasks: ["Conduct market visit and run structured partner and prospect meetings", "Evaluate top 2 partner candidates and negotiate terms of collaboration", "Submit first joint or pilot proposal with an anchor client"] },
      phase3: { theme: "Validation", tasks: ["Close first partner agreement or pilot contract", "Document learnings: pricing feedback, objections, decision process", "Refine go-to-market and define next-quarter plan based on results"] }
    }
  };
}

// ============================================================
// QUESTIONS CONFIG
// ============================================================
const STEPS = [
  {
    id: "step1", label: "Step 1 of 3 · Company profile", title: "Company & offering",
    questions: [
      { id: "company_name", label: "Company name", helper: "For reference in the report.", type: "text", placeholder: "e.g. Acme Technologies Ltd", optional: true },
      { id: "company_url", label: "Company website", helper: "Optional — if provided, we'll read the site to enrich the analysis.", type: "url", placeholder: "e.g. acmetechnologies.com", optional: true },
      {
        id: "industry", label: "Primary industry sector", helper: "The sector this company's product or service targets in LATAM.",
        type: "select", options: [
          { value: "mining", label: "⛏ Mining & Resources" },
          { value: "energy", label: "⚡ Energy & Utilities" },
          { value: "construction", label: "🏗 Construction & Infrastructure" },
          { value: "agritech", label: "🌾 Agritech & Food" },
          { value: "saas", label: "💻 SaaS & Software" },
          { value: "industrial", label: "🔧 Industrial & Manufacturing" },
          { value: "other", label: "○ Other B2B" }
        ]
      },
      {
        id: "product_type", label: "Type of offering", helper: "Primary category of what they sell.",
        type: "select", options: [
          { value: "software", label: "Software / SaaS" },
          { value: "hardware", label: "Hardware / Equipment" },
          { value: "service", label: "Professional Services" },
          { value: "solution", label: "Integrated Solution (hardware + software + services)" }
        ]
      },
      {
        id: "avg_ticket", label: "Typical deal value (USD)", helper: "Average closed deal value — not the largest.",
        type: "select", options: [
          { value: "lt10k", label: "Under $10,000" },
          { value: "10_50k", label: "$10,000 – $50,000" },
          { value: "50_200k", label: "$50,000 – $200,000" },
          { value: "200k_plus", label: "Over $200,000" }
        ]
      },
      {
        id: "sales_model", label: "Primary sales model", helper: "How they reach and close customers.",
        type: "select", options: [
          { value: "direct", label: "Direct (their team sells directly)" },
          { value: "channel_partner", label: "Channel / distributor (through partners)" },
          { value: "both", label: "Both direct and channel" }
        ]
      }
    ]
  },
  {
    id: "step2", label: "Step 2 of 3 · Commercial model", title: "Commercial model",
    questions: [
      {
        id: "preferred_channel", label: "Preferred route to market in LATAM", helper: "How they expect to reach first customers.",
        type: "select", options: [
          { value: "distributor", label: "Through a local distributor" },
          { value: "rep_agent", label: "Through a commercial rep / agent" },
          { value: "direct_hire", label: "By hiring a local commercial resource" },
          { value: "digital", label: "Digital / inbound first" },
          { value: "unsure", label: "Not defined yet" }
        ]
      },
      { id: "price_sensitivity_tolerance", label: "Expected buyer price sensitivity in LATAM", helper: "1 = Expect heavy price pushback.   5 = Premium pricing will be accepted.", type: "scale", min: 1, max: 5, labels: ["Heavy pushback expected", "Premium accepted"] },
      {
        id: "expected_speed", label: "Required time to first revenue in the new market", helper: "How quickly they need to show commercial results.",
        type: "select", options: [
          { value: "lt3mo", label: "Under 3 months" },
          { value: "3_6mo", label: "3 – 6 months" },
          { value: "6_12mo", label: "6 – 12 months" },
          { value: "12mo_plus", label: "12 months or more" }
        ]
      }
    ]
  },
  {
    id: "step3", label: "Step 3 of 3 · Execution capacity", title: "Execution capacity",
    questions: [
      {
        id: "language_readiness", label: "Spanish-language capability of the team", helper: "Be realistic — this affects execution in all 3 markets.",
        type: "select", options: [
          { value: "none", label: "None — full translation support needed" },
          { value: "basic", label: "Basic — enough for simple exchanges" },
          { value: "conversational", label: "Conversational — functional in business contexts" },
          { value: "fluent", label: "Fluent — strong business-level Spanish" },
          { value: "native", label: "Native / Heritage speaker on the team" }
        ]
      },
      {
        id: "entry_budget", label: "Market entry budget for next 12 months (USD)", helper: "Include travel, commercial setup, local support, and marketing.",
        type: "select", options: [
          { value: "lt20k", label: "Under $20,000" },
          { value: "20_50k", label: "$20,000 – $50,000" },
          { value: "50_150k", label: "$50,000 – $150,000" },
          { value: "150k_plus", label: "Over $150,000" }
        ]
      },
      { id: "dedicated_resource", label: "Dedicated person leading LATAM commercial development?", helper: "Or is this shared with other regional responsibilities?", type: "boolean" },
      {
        id: "support_model", label: "Post-sale support model in new market", helper: "Think installation, training, and ongoing customer support.",
        type: "select", options: [
          { value: "none", label: "No structured support yet" },
          { value: "remote_only", label: "Remote only (calls, video, documentation)" },
          { value: "hybrid", label: "Hybrid (remote + occasional on-site)" },
          { value: "local_required", label: "Local presence required" }
        ]
      },
      { id: "international_experience", label: "Company's international track record", helper: "1 = No export experience.   5 = Extensive, proven global track record.", type: "scale", min: 1, max: 5, labels: ["No experience", "Extensive track record"] }
    ]
  }
];

// ============================================================
// STYLES
// ============================================================
const S = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #f5f4f0; --surface: #ffffff; --surface2: #eeece6;
    --border: #dedad0; --border2: #c8c3b5;
    --text: #1c1a16; --muted: #72706a;
    --accent: #1a4a8a; --accent-light: rgba(26,74,138,0.08); --accent-border: rgba(26,74,138,0.2);
    --green: #1a6640; --green-light: rgba(26,102,64,0.08);
    --amber: #92520a; --amber-light: rgba(146,82,10,0.08);
    --nzte-blue: #1a4a8a;
    --shadow: 0 1px 3px rgba(0,0,0,0.05), 0 4px 12px rgba(0,0,0,0.04);
    --shadow-lg: 0 4px 20px rgba(0,0,0,0.07), 0 12px 40px rgba(0,0,0,0.05);
  }
  body { font-family:'Outfit',sans-serif; background:var(--bg); color:var(--text); min-height:100vh; font-size:14px; line-height:1.6; }
  .page { animation:fadeUp 0.3s ease forwards; }
  @keyframes fadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }

  /* TOPBAR */
  .topbar { background:var(--nzte-blue); padding:0 40px; display:flex; align-items:center; justify-content:space-between; height:52px; position:sticky; top:0; z-index:100; }
  .topbar-brand { display:flex; align-items:center; gap:12px; }
  .nzte-logo { font-family:'Outfit',sans-serif; font-size:13px; font-weight:700; color:white; letter-spacing:0.05em; border-right:1px solid rgba(255,255,255,0.2); padding-right:12px; }
  .tool-name { font-size:12px; color:rgba(255,255,255,0.65); font-weight:400; }
  .topbar-meta { font-family:'JetBrains Mono',monospace; font-size:10px; color:rgba(255,255,255,0.4); letter-spacing:0.08em; text-transform:uppercase; }

  /* HOME */
  .home-shell { min-height:calc(100vh - 52px); display:flex; align-items:center; justify-content:center; padding:60px 24px; }
  .home-card { background:var(--surface); border:1px solid var(--border); border-radius:16px; max-width:680px; width:100%; overflow:hidden; box-shadow:var(--shadow-lg); }
  .home-card-header { background:var(--nzte-blue); padding:36px 40px; }
  .home-card-eyebrow { font-family:'JetBrains Mono',monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.12em; color:rgba(255,255,255,0.5); margin-bottom:10px; }
  .home-card-title { font-family:'DM Serif Display',serif; font-size:32px; line-height:1.15; color:white; margin-bottom:10px; }
  .home-card-title em { font-style:italic; color:rgba(255,255,255,0.75); }
  .home-card-sub { font-size:14px; color:rgba(255,255,255,0.6); line-height:1.6; }
  .home-card-body { padding:36px 40px; }
  .home-how { display:grid; grid-template-columns:1fr 1fr 1fr; gap:20px; margin-bottom:32px; }
  .home-how-num { font-family:'JetBrains Mono',monospace; font-size:10px; color:var(--accent); text-transform:uppercase; letter-spacing:0.1em; margin-bottom:6px; }
  .home-how-title { font-size:13px; font-weight:600; color:var(--text); margin-bottom:4px; }
  .home-how-desc { font-size:12px; color:var(--muted); line-height:1.5; }
  .home-divider { height:1px; background:var(--border); margin-bottom:28px; }
  .home-start-btn { width:100%; background:var(--nzte-blue); color:white; font-family:'Outfit',sans-serif; font-size:15px; font-weight:600; padding:14px 28px; border-radius:8px; border:none; cursor:pointer; transition:all 0.2s; display:flex; align-items:center; justify-content:center; gap:10px; }
  .home-start-btn:hover { background:#133b72; transform:translateY(-1px); box-shadow:0 6px 20px rgba(26,74,138,0.3); }
  .home-note { text-align:center; font-size:12px; color:var(--muted); margin-top:14px; display:flex; align-items:center; justify-content:center; gap:12px; }
  .home-note span::before { content:"·"; margin-right:12px; color:var(--border2); }
  .home-note span:first-child::before { display:none; }

  /* ASSESSMENT */
  .assessment-shell { min-height:calc(100vh - 52px); }
  .assessment-progress { background:var(--surface); border-bottom:1px solid var(--border); padding:14px 40px; display:flex; align-items:center; justify-content:space-between; }
  .progress-steps { display:flex; align-items:center; gap:8px; }
  .prog-step { display:flex; align-items:center; gap:6px; font-size:12px; font-weight:500; color:var(--muted); }
  .prog-step.active { color:var(--accent); }
  .prog-step.done { color:var(--green); }
  .prog-dot { width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:9px; font-weight:700; background:var(--border); color:var(--muted); transition:all 0.25s; }
  .prog-step.active .prog-dot { background:var(--accent); color:white; }
  .prog-step.done .prog-dot { background:var(--green); color:white; }
  .prog-line { width:28px; height:2px; background:var(--border); transition:background 0.25s; }
  .prog-line.done { background:var(--green); }
  .assessment-body { display:flex; justify-content:center; padding:48px 24px; }
  .assessment-form { width:100%; max-width:560px; }
  .step-head { margin-bottom:36px; }
  .step-label-text { font-family:'JetBrains Mono',monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.12em; color:var(--muted); margin-bottom:6px; }
  .step-title-text { font-family:'DM Serif Display',serif; font-size:28px; line-height:1.2; color:var(--text); }

  /* QUESTION BLOCKS */
  .q-block { margin-bottom:24px; }
  .q-label { font-size:14px; font-weight:600; color:var(--text); margin-bottom:3px; }
  .q-helper { font-size:12px; color:var(--muted); margin-bottom:10px; line-height:1.5; }
  .q-optional-tag { font-size:10px; color:var(--muted); font-weight:400; background:var(--surface2); border:1px solid var(--border); padding:1px 6px; border-radius:3px; margin-left:6px; vertical-align:middle; font-family:'JetBrains Mono',monospace; text-transform:uppercase; letter-spacing:0.05em; }

  .opt-list { display:flex; flex-direction:column; gap:6px; }
  .opt-btn { display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:var(--surface); border:1.5px solid var(--border); border-radius:7px; cursor:pointer; text-align:left; font-family:'Outfit',sans-serif; font-size:13px; color:var(--text); transition:all 0.12s; width:100%; }
  .opt-btn:hover { border-color:var(--accent); background:var(--accent-light); }
  .opt-btn.sel { border-color:var(--accent); background:var(--accent-light); }
  .opt-btn.sel::after { content:"✓"; color:var(--accent); font-weight:700; font-size:12px; }

  .scale-row { display:flex; gap:6px; }
  .scale-btn { width:42px; height:42px; border-radius:7px; background:var(--surface); border:1.5px solid var(--border); cursor:pointer; font-family:'Outfit',sans-serif; font-size:14px; font-weight:600; color:var(--muted); transition:all 0.12s; }
  .scale-btn:hover { border-color:var(--accent); color:var(--accent); }
  .scale-btn.sel { border-color:var(--accent); background:var(--accent); color:white; }
  .scale-labels { display:flex; justify-content:space-between; font-size:11px; color:var(--muted); margin-top:5px; padding:0 2px; }

  .bool-row { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .bool-btn { padding:12px; border-radius:7px; border:1.5px solid var(--border); cursor:pointer; font-family:'Outfit',sans-serif; font-size:13px; font-weight:600; background:var(--surface); transition:all 0.12s; display:flex; align-items:center; justify-content:center; gap:6px; }
  .bool-btn:hover { border-color:var(--accent); }
  .bool-btn.sel { border-color:var(--accent); background:var(--accent-light); color:var(--accent); }

  .text-input { width:100%; padding:10px 14px; background:var(--surface); border:1.5px solid var(--border); border-radius:7px; font-family:'Outfit',sans-serif; font-size:13px; color:var(--text); outline:none; transition:border-color 0.15s; }
  .text-input:focus { border-color:var(--accent); }
  .text-input::placeholder { color:var(--muted); }

  /* URL input — with prefix */
  .url-input-wrap { display:flex; align-items:center; background:var(--surface); border:1.5px solid var(--border); border-radius:7px; transition:border-color 0.15s; overflow:hidden; }
  .url-input-wrap:focus-within { border-color:var(--accent); }
  .url-prefix { padding:10px 10px 10px 14px; font-size:13px; color:var(--muted); background:var(--surface2); border-right:1px solid var(--border); white-space:nowrap; font-family:'JetBrains Mono',monospace; }
  .url-input { flex:1; padding:10px 14px; border:none; outline:none; font-family:'Outfit',sans-serif; font-size:13px; color:var(--text); background:transparent; }
  .url-input::placeholder { color:var(--muted); }
  .url-status { padding:0 12px; font-size:11px; white-space:nowrap; }

  .step-nav { display:flex; align-items:center; justify-content:space-between; margin-top:36px; padding-top:20px; border-top:1px solid var(--border); }
  .btn-back-nav { background:none; border:none; cursor:pointer; font-family:'Outfit',sans-serif; font-size:13px; color:var(--muted); display:flex; align-items:center; gap:5px; padding:8px 0; transition:color 0.15s; }
  .btn-back-nav:hover { color:var(--text); }
  .btn-next-nav { background:var(--nzte-blue); color:white; font-family:'Outfit',sans-serif; font-size:14px; font-weight:600; padding:11px 24px; border-radius:7px; border:none; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; gap:7px; }
  .btn-next-nav:hover { background:#133b72; }
  .btn-next-nav:disabled { opacity:0.35; cursor:not-allowed; }

  /* PROCESSING */
  .proc-screen { min-height:calc(100vh - 52px); display:flex; align-items:center; justify-content:center; flex-direction:column; gap:28px; padding:48px; }
  .proc-icon { width:72px; height:72px; border-radius:50%; background:var(--surface); border:1.5px solid var(--border); display:flex; align-items:center; justify-content:center; font-size:28px; animation:pulse 2s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
  .proc-title { font-family:'DM Serif Display',serif; font-size:24px; color:var(--text); margin-bottom:6px; text-align:center; }
  .proc-sub { font-size:13px; color:var(--muted); text-align:center; }
  .proc-steps { display:flex; flex-direction:column; gap:8px; width:100%; max-width:340px; }
  .proc-step-item { display:flex; align-items:center; gap:10px; font-size:13px; color:var(--muted); padding:9px 14px; border-radius:7px; background:var(--surface); border:1px solid var(--border); transition:all 0.3s; }
  .proc-step-item.active { color:var(--text); border-color:var(--border2); }
  .proc-step-item.done { color:var(--green); }
  .proc-step-item.skipped { color:var(--muted); opacity:0.5; }
  .proc-step-dot { width:7px; height:7px; border-radius:50%; background:var(--border); flex-shrink:0; transition:background 0.3s; }
  .proc-step-item.active .proc-step-dot { background:var(--accent); animation:pulse 1s ease-in-out infinite; }
  .proc-step-item.done .proc-step-dot { background:var(--green); }

  /* RESULTS */
  .results-shell { min-height:calc(100vh - 52px); background:var(--bg); }
  .results-subbar { background:var(--surface); border-bottom:1px solid var(--border); padding:14px 40px; display:flex; align-items:center; justify-content:space-between; }
  .results-subbar-left { display:flex; flex-direction:column; gap:2px; }
  .results-company-label { font-family:'JetBrains Mono',monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.1em; color:var(--muted); }
  .results-company-name { font-size:15px; font-weight:700; color:var(--text); }
  .results-actions { display:flex; gap:8px; }
  .btn-action { background:var(--surface2); color:var(--muted); border:1px solid var(--border); border-radius:6px; font-family:'Outfit',sans-serif; font-size:12px; font-weight:500; padding:7px 14px; cursor:pointer; transition:all 0.15s; display:flex; align-items:center; gap:5px; }
  .btn-action:hover { border-color:var(--border2); color:var(--text); }
  .results-body { max-width:860px; margin:0 auto; padding:40px 32px 64px; }
  .results-eyebrow { font-family:'JetBrains Mono',monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.1em; color:var(--muted); margin-bottom:6px; }
  .results-main-title { font-family:'DM Serif Display',serif; font-size:34px; line-height:1.15; color:var(--text); margin-bottom:8px; }
  .results-main-title em { font-style:italic; color:var(--nzte-blue); }
  .results-main-sub { font-size:14px; color:var(--muted); margin-bottom:36px; }

  /* WEBSITE INTEL BADGE */
  .web-intel-badge {
    display:inline-flex; align-items:center; gap:8px;
    background:var(--green-light); border:1px solid rgba(26,102,64,0.2);
    border-radius:6px; padding:6px 12px;
    font-size:12px; color:var(--green); font-weight:500;
    margin-bottom:24px;
  }
  .web-intel-badge a { color:var(--green); text-decoration:underline; text-underline-offset:2px; font-size:11px; }

  /* RANKING */
  .ranking-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px; margin-bottom:20px; }
  .rank-card { background:var(--surface); border:1.5px solid var(--border); border-radius:10px; padding:20px; transition:box-shadow 0.2s; }
  .rank-card:hover { box-shadow:var(--shadow-lg); }
  .rank-card.r1 { border-color:var(--nzte-blue); box-shadow:0 0 0 1px rgba(26,74,138,0.12); }
  .rc-badge { font-family:'JetBrains Mono',monospace; font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; padding:3px 7px; border-radius:3px; margin-bottom:10px; display:inline-block; }
  .r1 .rc-badge { background:var(--accent-light); color:var(--accent); }
  .r2 .rc-badge, .r3 .rc-badge { background:var(--surface2); color:var(--muted); }
  .rc-country { display:flex; align-items:center; gap:8px; margin-bottom:12px; }
  .rc-flag { font-size:24px; }
  .rc-name { font-family:'DM Serif Display',serif; font-size:20px; color:var(--text); }
  .rc-score { font-family:'DM Serif Display',serif; font-size:42px; line-height:1; color:var(--text); }
  .r1 .rc-score { color:var(--nzte-blue); }
  .rc-score-sub { font-size:10px; color:var(--muted); font-family:'JetBrains Mono',monospace; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:14px; margin-top:2px; }
  .rc-bars { display:flex; flex-direction:column; gap:5px; }
  .rc-bar-row { display:flex; align-items:center; gap:6px; }
  .rc-bar-label { font-size:10px; color:var(--muted); min-width:76px; }
  .rc-bar-track { flex:1; height:4px; background:var(--border); border-radius:2px; overflow:hidden; }
  .rc-bar-fill { height:100%; border-radius:2px; }
  .rc-bar-val { font-family:'JetBrains Mono',monospace; font-size:10px; min-width:20px; text-align:right; }

  /* SECTION CARD */
  .sec-card { background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:24px; margin-bottom:16px; }
  .sec-header { display:flex; align-items:center; gap:10px; margin-bottom:18px; }
  .sec-icon { width:34px; height:34px; border-radius:7px; background:var(--surface2); display:flex; align-items:center; justify-content:center; font-size:15px; flex-shrink:0; }
  .sec-title { font-family:'DM Serif Display',serif; font-size:18px; color:var(--text); }
  .sec-sub { font-size:12px; color:var(--muted); margin-top:1px; }

  .narrative-p { font-size:14px; line-height:1.75; color:#3a3530; margin-bottom:14px; }
  .narrative-p:last-child { margin-bottom:0; }

  /* WEB SUMMARY */
  .web-summary-row {
    display:flex; align-items:flex-start; gap:10px;
    background:var(--green-light); border:1px solid rgba(26,102,64,0.15);
    border-radius:8px; padding:12px 14px; margin-top:16px;
    font-size:13px; color:var(--green); line-height:1.55;
  }
  .web-summary-icon { font-size:14px; flex-shrink:0; margin-top:1px; }

  /* BDM NOTES */
  .bdm-notes-box { background:var(--accent-light); border:1px solid var(--accent-border); border-radius:8px; padding:16px; margin-top:20px; }
  .bdm-notes-label { font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; letter-spacing:0.12em; color:var(--accent); margin-bottom:8px; display:flex; align-items:center; gap:6px; }
  .bdm-notes-label::before { content:"🔒"; font-size:10px; }
  .bdm-notes-text { font-size:13px; color:var(--muted); line-height:1.65; }

  /* RISKS */
  .risks-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .risk-card { background:var(--surface2); border-radius:8px; padding:14px; border:1px solid var(--border); }
  .risk-title { font-size:12px; font-weight:700; color:var(--text); margin-bottom:5px; display:flex; align-items:flex-start; gap:5px; }
  .risk-title::before { content:"⚠"; font-size:11px; color:var(--amber); margin-top:1px; flex-shrink:0; }
  .risk-desc { font-size:12px; color:var(--muted); line-height:1.5; margin-bottom:7px; }
  .risk-validate { font-size:11px; color:var(--green); font-weight:500; display:flex; align-items:flex-start; gap:4px; }
  .risk-validate::before { content:"→"; flex-shrink:0; }

  /* ENTRY MODE */
  .entry-box { background:var(--accent-light); border:1px solid var(--accent-border); border-radius:9px; padding:18px; }
  .entry-label { font-family:'JetBrains Mono',monospace; font-size:10px; text-transform:uppercase; letter-spacing:0.1em; color:var(--muted); margin-bottom:4px; }
  .entry-title { font-family:'DM Serif Display',serif; font-size:20px; color:var(--accent); margin-bottom:10px; }
  .entry-rationale { font-size:13px; color:var(--muted); line-height:1.6; margin-bottom:12px; }
  .first-step-row { display:flex; align-items:flex-start; gap:8px; background:var(--surface); border-radius:7px; padding:12px; font-size:13px; color:var(--text); border:1px solid var(--border); }
  .first-step-badge { font-family:'JetBrains Mono',monospace; font-size:9px; font-weight:700; text-transform:uppercase; color:var(--accent); background:var(--accent-light); padding:2px 6px; border-radius:3px; flex-shrink:0; margin-top:2px; }

  /* PLAN */
  .plan-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px; }
  .plan-phase { background:var(--surface2); border-radius:9px; padding:16px; border:1px solid var(--border); }
  .plan-phase-label { font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; letter-spacing:0.1em; color:var(--accent); margin-bottom:3px; }
  .plan-phase-theme { font-size:14px; font-weight:700; color:var(--text); margin-bottom:12px; }
  .plan-tasks { display:flex; flex-direction:column; gap:7px; }
  .plan-task { display:flex; align-items:flex-start; gap:7px; font-size:12px; color:var(--muted); line-height:1.5; }
  .plan-task::before { content:""; width:4px; height:4px; border-radius:50%; background:var(--border2); flex-shrink:0; margin-top:6px; }

  /* SCORE TABLE */
  .score-table { width:100%; border-collapse:collapse; font-size:12px; margin-top:8px; }
  .score-table th { text-align:left; padding:6px 8px; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:var(--muted); border-bottom:1px solid var(--border); white-space:nowrap; }
  .score-table td { padding:7px 8px; border-bottom:1px solid var(--border); vertical-align:middle; }
  .score-table tr:last-child td { border-bottom:none; }
  .score-table tr:hover td { background:var(--surface2); }
  .pill { display:inline-block; font-family:'JetBrains Mono',monospace; font-size:11px; padding:2px 7px; border-radius:4px; }
  .pill-blue { background:var(--accent-light); color:var(--accent); }
  .pill-muted { background:var(--surface2); color:var(--muted); }

  /* BOTTOM BAR */
  .results-bottom-bar { background:var(--surface); border-top:1px solid var(--border); padding:16px 40px; display:flex; align-items:center; justify-content:space-between; position:sticky; bottom:0; }
  .bottom-bar-info { font-size:12px; color:var(--muted); }
  .bottom-bar-actions { display:flex; gap:8px; }
  .btn-new-assessment { background:var(--nzte-blue); color:white; font-family:'Outfit',sans-serif; font-size:13px; font-weight:600; padding:9px 18px; border-radius:6px; border:none; cursor:pointer; transition:all 0.15s; }
  .btn-new-assessment:hover { background:#133b72; }

  .skel { background:linear-gradient(90deg,var(--border) 25%,var(--surface2) 50%,var(--border) 75%); background-size:200% 100%; animation:shimmer 1.5s infinite; border-radius:6px; }
  @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

  @media (max-width:720px) {
    .ranking-grid,.risks-grid,.plan-grid,.home-how { grid-template-columns:1fr; }
    .topbar,.assessment-progress,.results-subbar,.results-bottom-bar { padding-left:20px; padding-right:20px; }
    .results-body { padding:24px 16px 60px; }
    .home-card-header,.home-card-body { padding:28px 24px; }
  }
`;

// ============================================================
// SUB-COMPONENTS
// ============================================================
function QuestionBlock({ q, value, onChange }) {
  if (q.type === "text") return (
    <div className="q-block">
      <div className="q-label">{q.label}{q.optional && <span className="q-optional-tag">optional</span>}</div>
      <div className="q-helper">{q.helper}</div>
      <input className="text-input" type="text" placeholder={q.placeholder} value={value || ""} onChange={e => onChange(e.target.value)} />
    </div>
  );

  if (q.type === "url") return (
    <div className="q-block">
      <div className="q-label">{q.label}{q.optional && <span className="q-optional-tag">optional</span>}</div>
      <div className="q-helper">{q.helper}</div>
      <div className="url-input-wrap">
        <span className="url-prefix">🌐</span>
        <input
          className="url-input" type="text"
          placeholder={q.placeholder}
          value={value || ""}
          onChange={e => onChange(e.target.value)}
        />
        {value && value.length > 4 && (
          <span className="url-status" style={{ color: "var(--green)" }}>✓</span>
        )}
      </div>
    </div>
  );

  if (q.type === "select") return (
    <div className="q-block">
      <div className="q-label">{q.label}</div>
      <div className="q-helper">{q.helper}</div>
      <div className="opt-list">
        {q.options.map(o => (
          <button key={o.value} className={`opt-btn ${value === o.value ? "sel" : ""}`} onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
    </div>
  );

  if (q.type === "scale") return (
    <div className="q-block">
      <div className="q-label">{q.label}</div>
      <div className="q-helper">{q.helper}</div>
      <div>
        <div className="scale-row">
          {Array.from({ length: q.max - q.min + 1 }, (_, i) => q.min + i).map(v => (
            <button key={v} className={`scale-btn ${value === String(v) ? "sel" : ""}`} onClick={() => onChange(String(v))}>{v}</button>
          ))}
        </div>
        <div className="scale-labels"><span>{q.labels[0]}</span><span>{q.labels[1]}</span></div>
      </div>
    </div>
  );

  if (q.type === "boolean") return (
    <div className="q-block">
      <div className="q-label">{q.label}</div>
      <div className="q-helper">{q.helper}</div>
      <div className="bool-row">
        <button className={`bool-btn ${value === "true" ? "sel" : ""}`} onClick={() => onChange("true")}>✓ Yes</button>
        <button className={`bool-btn ${value === "false" ? "sel" : ""}`} onClick={() => onChange("false")}>✕ No</button>
      </div>
    </div>
  );
}

function ScoreBar({ value, color, max = 5 }) {
  return (
    <div className="rc-bar-track">
      <div className="rc-bar-fill" style={{ width: `${(value / max) * 100}%`, background: color }} />
    </div>
  );
}



const COUNTRY_COLORS = {
  chile: "#1a4a8a", peru: "#c0520a", mexico: "#1a6640",
  colombia: "#8b1a1a", argentina: "#2d6b8a", brasil: "#1a7a3a",
  ecuador: "#8a6b1a", uruguay: "#4a1a8a"
};
const RANK_LABELS = ["Top Market", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
const MEDALS = ["🥇", "🥈", "🥉", "4", "5", "6", "7", "8"];
const ENTRY_MODE_LABELS = {
  distributor_led: "Distributor-Led", rep_agent: "Rep Agent",
  direct_exploration: "Direct Exploration", pilot_first: "Pilot-First",
  partner_first: "Partner-First", digital_first: "Digital-First"
};

// ============================================================
// SCREENS
// ============================================================
function HomeScreen({ onStart }) {
  return (
    <div className="home-shell page">
      <div className="home-card">
        <div className="home-card-header">
          <div className="home-card-eyebrow">Internal BDM Tool · NZTE LATAM</div>
          <div className="home-card-title">LATAM Entry <em>Snapshot</em></div>
          <div className="home-card-sub">Score a company's fit across Chile, Perú and México. Generates a ranked market comparison, a 90-day entry plan, and internal BDM notes for your advisory conversations.</div>
        </div>
        <div className="home-card-body">
          <div className="home-how">
            <div>
              <div className="home-how-num">01 — Input</div>
              <div className="home-how-title">Enter company profile</div>
              <div className="home-how-desc">Company name, website, industry, offering, commercial model, and execution capacity.</div>
            </div>
            <div>
              <div className="home-how-num">02 — Score</div>
              <div className="home-how-title">Auto-scoring engine</div>
              <div className="home-how-desc">15 variables evaluated per country. Website is read automatically if provided.</div>
            </div>
            <div>
              <div className="home-how-num">03 — Output</div>
              <div className="home-how-title">Snapshot + BDM notes</div>
              <div className="home-how-desc">Ranked results, narrative grounded in website content, risk flags, and internal advisory notes.</div>
            </div>
          </div>
          <div className="home-divider" />
          <button className="home-start-btn" onClick={onStart}>Start new assessment →</button>
          <div className="home-note">
            <span>~8 minutes</span>
            <span>8 LATAM markets</span>
            <span>Reads company website</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AssessmentScreen({ onComplete, onBack }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const currentStep = STEPS[step];
  const required = currentStep.questions.filter(q => !q.optional);
  const allAnswered = required.every(q => answers[q.id] !== undefined && answers[q.id] !== "");

  function next() {
    if (step < STEPS.length - 1) { setStep(s => s + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else {
      onComplete({
        company_name: answers.company_name || "",
        company_url: answers.company_url || "",
        industry: answers.industry || "other",
        product_type: answers.product_type || "software",
        avg_ticket: answers.avg_ticket || "10_50k",
        sales_model: answers.sales_model || "direct",
        preferred_channel: answers.preferred_channel || "unsure",
        price_sensitivity_tolerance: answers.price_sensitivity_tolerance || "3",
        expected_speed: answers.expected_speed || "6_12mo",
        language_readiness: answers.language_readiness || "basic",
        entry_budget: answers.entry_budget || "20_50k",
        dedicated_resource: answers.dedicated_resource === "true",
        support_model: answers.support_model || "remote_only",
        international_experience: answers.international_experience || "2"
      });
    }
  }

  return (
    <div className="assessment-shell page">
      <div className="assessment-progress">
        <div className="progress-steps">
          {STEPS.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {i > 0 && <div className={`prog-line ${step > i - 1 ? "done" : ""}`} />}
              <div className={`prog-step ${step === i ? "active" : step > i ? "done" : ""}`}>
                <div className="prog-dot">{step > i ? "✓" : i + 1}</div>
                <span>{["Company", "Commercial", "Capacity"][i]}</span>
              </div>
            </div>
          ))}
        </div>
        <button className="btn-back-nav" onClick={step === 0 ? onBack : () => setStep(s => s - 1)}>
          ← {step === 0 ? "Back to home" : "Previous step"}
        </button>
      </div>
      <div className="assessment-body">
        <div className="assessment-form">
          <div className="step-head">
            <div className="step-label-text">{currentStep.label}</div>
            <div className="step-title-text">{currentStep.title}</div>
          </div>
          {currentStep.questions.map(q => (
            <QuestionBlock key={q.id} q={q} value={answers[q.id]} onChange={v => setAnswers(a => ({ ...a, [q.id]: v }))} />
          ))}
          <div className="step-nav">
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              {required.filter(q => answers[q.id] !== undefined && answers[q.id] !== "").length} of {required.length} required answered
            </div>
            <button className="btn-next-nav" onClick={next} disabled={!allAnswered}>
              {step < STEPS.length - 1 ? "Continue" : "Generate Snapshot"} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProcessingScreen({ assessment, onDone }) {
  const hasUrl = !!(assessment.company_url && assessment.company_url.trim().length > 4);
  const [procStep, setProcStep] = useState(0);

  const steps = [
    { label: "Reading company profile...", always: true },
    { label: hasUrl ? `Reading ${assessment.company_url}...` : "No website provided — skipping", always: true, skip: !hasUrl },
    { label: "Scoring 8 LATAM markets...", always: true },
    { label: "Applying compatibility rules...", always: true },
    { label: "Generating strategic narrative...", always: true }
  ];

  useEffect(() => {
    let cur = 0;
    let done = false;
    const speed = hasUrl ? 1800 : 1400;

    // Animate steps forward, stop one before end until results are ready
    const iv = setInterval(() => {
      cur++;
      if (cur < steps.length - 1) {
        setProcStep(cur);
      } else {
        clearInterval(iv);
      }
    }, speed);

    async function run() {
      // 1. Score all 8 countries (sync, instant)
      const scores = runScoring(assessment);

      // 2. Fetch website if URL provided (with 12s hard timeout)
      let webContext = null;
      if (hasUrl) {
        try {
          const webPromise = fetchCompanyWebsite(assessment.company_url);
          const webTimeout = new Promise(resolve => setTimeout(() => resolve(null), 12000));
          webContext = await Promise.race([webPromise, webTimeout]);
        } catch (e) { webContext = null; }
      }

      // 3. Generate AI narrative (20s timeout, fallback on any failure)
      let ai = null;
      try {
        const aiPromise = generateAIContent(assessment, scores, assessment.company_name, webContext);
        const aiTimeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 20000));
        ai = await Promise.race([aiPromise, aiTimeout]);
      } catch (e) {
        ai = buildFallback(assessment, scores, assessment.company_name);
      }

      // 4. Tick to final step, brief pause, then transition
      if (!done) {
        done = true;
        setProcStep(steps.length - 1);
        setTimeout(() => onDone({ scores, aiContent: ai, webContext }), 800);
      }
    }

    // Safety net: force advance after 35s no matter what
    const safety = setTimeout(() => {
      if (!done) {
        done = true;
        const scores = runScoring(assessment);
        const ai = buildFallback(assessment, scores, assessment.company_name);
        onDone({ scores, aiContent: ai, webContext: null });
      }
    }, 35000);

    run();
    return () => { clearInterval(iv); clearTimeout(safety); };
  }, []);

  return (
    <div className="proc-screen page">
      <div className="proc-icon">🌎</div>
      <div>
        <div className="proc-title">Building Snapshot</div>
        <div className="proc-sub">{assessment.company_name ? `Analysing ${assessment.company_name}` : "Analysing company profile"}</div>
      </div>
      <div className="proc-steps">
        {steps.map((s, i) => (
          <div key={i} className={`proc-step-item ${s.skip ? "skipped" : i === procStep ? "active" : i < procStep ? "done" : ""}`}>
            <div className="proc-step-dot" />
            {!s.skip && i < procStep ? "✓ " : s.skip ? "— " : ""}{s.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function ResultsScreen({ data, onRestart }) {
  const { scores, aiContent, webContext } = data;
  const top = scores[0];
  const assessment = data.assessment;
  function handleDownload() {
    window.print();
  }

  return (
    <div className="results-shell page">
      <div className="results-subbar">
        <div className="results-subbar-left">
          <div className="results-company-label">Assessment result</div>
          <div className="results-company-name">{top.country.flag} Recommended: {top.country.name} · Score {top.total_score}/100</div>
        </div>
        <div className="results-actions">
          <button className="btn-action" onClick={handleDownload}>"🖨 Print / Save PDF"</button>
          <button className="btn-action" onClick={onRestart}>+ New assessment</button>
        </div>
      </div>

      <div className="results-body">
        <div className="results-eyebrow">LATAM Entry Snapshot · Internal Report</div>
        <div className="results-main-title">Recommended first market:<br /><em>{top.country.name}</em></div>
        <div className="results-main-sub">Scoring across 15 variables · 8-country comparison · AI-assisted analysis</div>

        {/* WEB INTEL BADGE */}
        {webContext && webContext.confidence !== "low" && (
          <div className="web-intel-badge">
            🌐 Website analysis included
            <span style={{ color: "var(--muted)", fontWeight: 400 }}>· {webContext.confidence === "high" ? "Full content extracted" : "Partial content extracted"}</span>
          </div>
        )}

        {/* TOP 3 PODIUM */}
        <div className="ranking-grid">
          {scores.slice(0, 3).map((s, i) => {
            const color = COUNTRY_COLORS[s.country_id];
            return (
              <div key={s.country_id} className={`rank-card r${i + 1}`}>
                <div className="rc-badge">{MEDALS[i]} {RANK_LABELS[i]}</div>
                <div className="rc-country"><span className="rc-flag">{s.country.flag}</span><span className="rc-name">{s.country.name}</span></div>
                <div className="rc-score">{s.total_score}</div>
                <div className="rc-score-sub">/ 100 pts</div>
                <div className="rc-bars">
                  {[["Mkt Attractiveness", s.market_attractiveness], ["Ease of Entry", s.ease_of_entry], ["Commercial Fit", s.commercial_fit], ["Exec Readiness", s.execution_readiness]].map(([label, val]) => (
                    <div className="rc-bar-row" key={label}>
                      <div className="rc-bar-label">{label}</div>
                      <ScoreBar value={val} color={color} />
                      <div className="rc-bar-val" style={{ color }}>{val}</div>
                    </div>
                  ))}
                  {s.risk_penalty > 0 && (
                    <div className="rc-bar-row" style={{ marginTop: 4 }}>
                      <div className="rc-bar-label" style={{ color: "var(--amber)" }}>Risk penalty</div>
                      <div style={{ flex: 1, fontSize: 10, color: "var(--amber)" }}>–{s.risk_penalty} pts applied</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* FULL RANKING TABLE — all 8 countries */}
        <div className="sec-card">
          <div className="sec-header">
            <div className="sec-icon">📐</div>
            <div><div className="sec-title">Full ranking — all 8 markets</div><div className="sec-sub">Scored across 4 dimensions · scale 1–5 per component · total out of 100</div></div>
          </div>
          <table className="score-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Market</th>
                <th>Mkt Attract.</th>
                <th>Ease Entry</th>
                <th>Comm. Fit</th>
                <th>Exec Ready</th>
                <th>Penalty</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s, i) => {
                const color = COUNTRY_COLORS[s.country_id];
                const isTop = i === 0;
                return (
                  <tr key={s.country_id} style={isTop ? { background: "var(--accent-light)" } : {}}>
                    <td style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: "var(--muted)", fontWeight: 600 }}>
                      {i < 3 ? MEDALS[i] : `${i + 1}`}
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <span style={{ fontSize: 16 }}>{s.country.flag}</span>
                        <span style={{ fontWeight: isTop ? 700 : 500, fontSize: 13 }}>{s.country.name}</span>
                      </div>
                    </td>
                    {[s.market_attractiveness, s.ease_of_entry, s.commercial_fit, s.execution_readiness].map((val, vi) => (
                      <td key={vi}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div style={{ width: 36, height: 4, background: "var(--border)", borderRadius: 2, overflow: "hidden", flexShrink: 0 }}>
                            <div style={{ width: `${(val / 5) * 100}%`, height: "100%", background: color, borderRadius: 2 }} />
                          </div>
                          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color }}>{val}</span>
                        </div>
                      </td>
                    ))}
                    <td style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: s.risk_penalty > 0 ? "var(--amber)" : "var(--muted)" }}>
                      {s.risk_penalty > 0 ? `–${s.risk_penalty}` : "—"}
                    </td>
                    <td>
                      <span className={`pill ${isTop ? "pill-blue" : "pill-muted"}`} style={{ fontWeight: isTop ? 700 : 500 }}>
                        {s.total_score}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Country context notes */}
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ fontSize: 11, fontFamily: "'JetBrains Mono',monospace", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)", marginBottom: 4 }}>Market context notes</div>
            {scores.map((s, i) => (
              <div key={s.country_id} style={{ display: "flex", gap: 10, fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
                <span style={{ flexShrink: 0, fontWeight: 600, color: i < 3 ? COUNTRY_COLORS[s.country_id] : "var(--muted)", minWidth: 80 }}>
                  {s.country.flag} {s.country.name}
                </span>
                <span>{s.country.context}</span>
              </div>
            ))}
          </div>
        </div>

        {/* NARRATIVE + WEB SUMMARY + BDM NOTES */}
        <div className="sec-card">
          <div className="sec-header">
            <div className="sec-icon">📋</div>
            <div><div className="sec-title">Strategic read</div><div className="sec-sub">Country-by-country analysis for this company's specific profile{webContext ? " · enriched with website intelligence" : ""}</div></div>
          </div>
          {aiContent?.narrative ? (
            <>
              <p className="narrative-p"><strong>{scores[0].country.flag} {scores[0].country.name}:</strong> {aiContent.narrative.p1}</p>
              <p className="narrative-p"><strong>{scores[1].country.flag} {scores[1].country.name}:</strong> {aiContent.narrative.p2}</p>
              <p className="narrative-p"><strong>{scores[2].country.flag} {scores[2].country.name} & others:</strong> {aiContent.narrative.p3}</p>
            </>
          ) : <>{[1,2,3].map(i => <div key={i} className="skel" style={{ height: 52, marginBottom: 10 }} />)}</>}

          {aiContent?.web_summary && (
            <div className="web-summary-row">
              <span className="web-summary-icon">🌐</span>
              <span>{aiContent.web_summary}</span>
            </div>
          )}

          {aiContent?.bdm_notes && (
            <div className="bdm-notes-box">
              <div className="bdm-notes-label">Internal BDM notes</div>
              <div className="bdm-notes-text">{aiContent.bdm_notes}</div>
            </div>
          )}
        </div>

        {/* RISKS */}
        <div className="sec-card">
          <div className="sec-header">
            <div className="sec-icon">⚠️</div>
            <div><div className="sec-title">Critical risks to validate</div><div className="sec-sub">Key assumptions and friction points to pressure-test before committing</div></div>
          </div>
          {aiContent?.risks ? (
            <div className="risks-grid">
              {aiContent.risks.map((r, i) => (
                <div className="risk-card" key={i}>
                  <div className="risk-title">{r.title}</div>
                  <div className="risk-desc">{r.description}</div>
                  <div className="risk-validate">{r.validate}</div>
                </div>
              ))}
            </div>
          ) : <div className="risks-grid">{[1,2,3,4].map(i => <div key={i} className="skel" style={{ height: 80 }} />)}</div>}
        </div>

        {/* ENTRY MODE */}
        <div className="sec-card">
          <div className="sec-header">
            <div className="sec-icon">🗺</div>
            <div><div className="sec-title">Recommended entry mode</div><div className="sec-sub">For {top.country.name} — based on commercial model and execution capacity</div></div>
          </div>
          {aiContent?.entry_mode ? (
            <div className="entry-box">
              <div className="entry-label">Entry approach</div>
              <div className="entry-title">{ENTRY_MODE_LABELS[aiContent.entry_mode.mode] || aiContent.entry_mode.label}</div>
              <div className="entry-rationale">{aiContent.entry_mode.rationale}</div>
              <div className="first-step-row">
                <span className="first-step-badge">First step</span>
                <span>{aiContent.entry_mode.first_step}</span>
              </div>
            </div>
          ) : <div className="skel" style={{ height: 110 }} />}
        </div>

        {/* 90-DAY PLAN */}
        <div className="sec-card">
          <div className="sec-header">
            <div className="sec-icon">📅</div>
            <div><div className="sec-title">90-day entry roadmap</div><div className="sec-sub">Sequenced action plan for first 90 days in {top.country.name}</div></div>
          </div>
          {aiContent?.plan ? (
            <div className="plan-grid">
              {[{ key: "phase1", label: "Days 1–30" }, { key: "phase2", label: "Days 31–60" }, { key: "phase3", label: "Days 61–90" }].map(({ key, label }) => {
                const phase = aiContent.plan[key];
                return (
                  <div className="plan-phase" key={key}>
                    <div className="plan-phase-label">{label}</div>
                    <div className="plan-phase-theme">{phase?.theme}</div>
                    <div className="plan-tasks">{(phase?.tasks || []).map((t, i) => <div className="plan-task" key={i}>{t}</div>)}</div>
                  </div>
                );
              })}
            </div>
          ) : <div className="plan-grid">{[1,2,3].map(i => <div key={i} className="skel" style={{ height: 140 }} />)}</div>}
        </div>
      </div>

      <div className="results-bottom-bar">
        <div className="bottom-bar-info">NZTE LATAM · Internal use only · {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div>
        <div className="bottom-bar-actions">
          <button className="btn-action" onClick={handleDownload}>"🖨 Print / Save PDF"</button>
          <button className="btn-new-assessment" onClick={onRestart}>+ New assessment</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// APP
// ============================================================
function TopBar() {
  return (
    <div className="topbar">
      <div className="topbar-brand">
        <div className="nzte-logo">NZTE</div>
        <div className="tool-name">LATAM Entry Snapshot</div>
      </div>
      <div className="topbar-meta">Internal · BDM Tool</div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("home");
  const [assessment, setAssessment] = useState(null);
  const [results, setResults] = useState(null);


  return (
    <>
      <style>{S}</style>
      <TopBar />
      {screen === "home" && <HomeScreen onStart={() => setScreen("assessment")} />}
      {screen === "assessment" && (
        <AssessmentScreen
          onComplete={data => { setAssessment(data); setScreen("processing"); }}
          onBack={() => setScreen("home")}
        />
      )}
      {screen === "processing" && assessment && (
        <ProcessingScreen
          assessment={assessment}
          onDone={data => { setResults({ ...data, assessment }); setScreen("results"); }}
        />
      )}
      {screen === "results" && results && (
        <ResultsScreen data={results} onRestart={() => { setAssessment(null); setResults(null); setScreen("home"); }} />
      )}
    </>
  );
}

