// Deterministic scoring engine — standalone reference
// The same logic lives inline in app/page.jsx for the client component.
// This file exists as a clean importable module for testing or server-side use.

export const COUNTRY_PROFILES = {
  chile:    { id:"chile",    name:"Chile",     flag:"🇨🇱", baseline:{ opportunity_size:4, demand_maturity:4, regulatory_complexity:4, operational_ease:5, local_presence_required:4, channel_fit:4, buyer_maturity:4, price_sensitivity:3, sales_speed:3 }, context:"Most open economy in LATAM. Stable institutions, English adoption, strong B2B culture. Key sectors: mining, energy, agritech." },
  peru:     { id:"peru",     name:"Perú",      flag:"🇵🇪", baseline:{ opportunity_size:4, demand_maturity:3, regulatory_complexity:3, operational_ease:3, local_presence_required:3, channel_fit:4, buyer_maturity:3, price_sensitivity:3, sales_speed:3 }, context:"Growing fast. World-class mining portfolio. More complex operationally than Chile but high upside. Relationships are central." },
  mexico:   { id:"mexico",   name:"México",    flag:"🇲🇽", baseline:{ opportunity_size:5, demand_maturity:4, regulatory_complexity:3, operational_ease:3, local_presence_required:2, channel_fit:4, buyer_maturity:4, price_sensitivity:3, sales_speed:3 }, context:"Largest market but highest entry friction. Nearshoring boom creates strong demand. Local presence and trusted networks are essential." },
  colombia: { id:"colombia", name:"Colombia",  flag:"🇨🇴", baseline:{ opportunity_size:4, demand_maturity:3, regulatory_complexity:3, operational_ease:3, local_presence_required:3, channel_fit:4, buyer_maturity:3, price_sensitivity:3, sales_speed:3 }, context:"Fastest-growing major economy in LATAM. Strong tech ecosystem in Bogotá and Medellín. Oil, mining and agri sectors active." },
  argentina:{ id:"argentina",name:"Argentina", flag:"🇦🇷", baseline:{ opportunity_size:3, demand_maturity:4, regulatory_complexity:2, operational_ease:2, local_presence_required:3, channel_fit:3, buyer_maturity:4, price_sensitivity:2, sales_speed:2 }, context:"Sophisticated buyers and strong technical talent, but macro volatility, currency controls and regulatory instability create high operational friction." },
  brasil:   { id:"brasil",   name:"Brasil",    flag:"🇧🇷", baseline:{ opportunity_size:5, demand_maturity:4, regulatory_complexity:2, operational_ease:2, local_presence_required:2, channel_fit:3, buyer_maturity:4, price_sensitivity:3, sales_speed:2 }, context:"Largest market in LATAM by far but extremely complex: Portuguese language, heavy tax burden, long sales cycles and strong need for local presence." },
  ecuador:  { id:"ecuador",  name:"Ecuador",   flag:"🇪🇨", baseline:{ opportunity_size:3, demand_maturity:3, regulatory_complexity:3, operational_ease:3, local_presence_required:3, channel_fit:3, buyer_maturity:3, price_sensitivity:2, sales_speed:3 }, context:"Dollarized economy, politically volatile but operationally straightforward. Oil and mining sectors active. Good test bed alongside Perú." },
  uruguay:  { id:"uruguay",  name:"Uruguay",   flag:"🇺🇾", baseline:{ opportunity_size:2, demand_maturity:4, regulatory_complexity:5, operational_ease:5, local_presence_required:4, channel_fit:3, buyer_maturity:4, price_sensitivity:3, sales_speed:4 }, context:"Most stable and business-friendly environment in LATAM. Small market but high buyer sophistication. Often used as regional HQ base." },
};

export function computeScore(assessment, country) {
  const b = country.baseline, a = assessment;
  let langScore   = { none:1, basic:2, conversational:3, fluent:4, native:5 }[a.language_readiness] || 2;
  let budgetScore = { lt20k:1, "20_50k":2, "50_150k":3, "150k_plus":5 }[a.entry_budget] || 2;
  let commCapScore = a.dedicated_resource ? 4 : 2;
  let supportScore = { none:1, remote_only:3, hybrid:4, local_required:2 }[a.support_model] || 2;
  let intlExpScore = parseInt(a.international_experience) || 2;
  let ticketFit   = { lt10k:b.buyer_maturity>=4?3:4, "10_50k":4, "50_200k":b.buyer_maturity>=4?5:3, "200k_plus":b.buyer_maturity>=4?4:2 }[a.avg_ticket] || 3;
  let channelFit  = b.channel_fit;
  let buyerFit    = { direct:b.buyer_maturity, channel_partner:b.channel_fit, both:Math.round((b.buyer_maturity+b.channel_fit)/2) }[a.sales_model] || 3;
  let priceFit    = Math.min(5, Math.max(1, parseInt(a.price_sensitivity_tolerance) + (b.price_sensitivity - 3)));
  let speedFit    = { lt3mo:b.sales_speed>=4?4:1, "3_6mo":b.sales_speed>=3?4:2, "6_12mo":4, "12mo_plus":5 }[a.expected_speed] || 3;
  let execPenalty=0, commBonus=0, riskPenalty=0;
  if (langScore<=2)                                                                  { execPenalty+=1.5; riskPenalty+=0.5; }
  if (budgetScore<=2 && b.local_presence_required<=2)                                { riskPenalty+=2; }
  if ((a.sales_model==="channel_partner"||a.preferred_channel==="distributor") && b.channel_fit>=4) { commBonus+=1; }
  if ((a.avg_ticket==="50_200k"||a.avg_ticket==="200k_plus") && a.sales_model==="direct" && b.buyer_maturity>=4) { ticketFit=Math.min(5,ticketFit+1); }
  if (a.support_model==="local_required" && b.local_presence_required<=2)            { riskPenalty+=2; }
  if (intlExpScore<=2 && b.operational_ease<=3)                                      { riskPenalty+=1.5; }
  if (a.expected_speed==="lt3mo" && b.sales_speed<=3)                                { speedFit=Math.max(1,speedFit-2); riskPenalty+=1; }
  if (!a.dedicated_resource)                                                          { execPenalty+=1; }
  if (a.industry==="mining" && (country.id==="chile"||country.id==="peru"))          { commBonus+=0.5; }
  if (budgetScore>=5)                                                                 { riskPenalty=Math.max(0,riskPenalty-1); }
  if (country.id==="brasil" && langScore<=3)                                          { riskPenalty+=2; execPenalty+=1; }
  if (country.id==="argentina")                                                       { riskPenalty+=2; if(budgetScore>=4) riskPenalty-=0.5; }
  if (country.id==="ecuador" && a.avg_ticket==="200k_plus")                          { riskPenalty+=1; }
  if (country.id==="uruguay" && budgetScore<=2)                                      { riskPenalty+=1; }
  if (a.industry==="mining" && (country.id==="ecuador"||country.id==="colombia"))    { commBonus+=0.3; }
  const marketAttr = (b.opportunity_size+b.demand_maturity)/2;
  const easeEntry  = (b.regulatory_complexity+b.operational_ease+b.local_presence_required)/3;
  const commFit    = Math.min(5,(ticketFit+channelFit+buyerFit+priceFit+speedFit)/5+commBonus);
  const execReady  = Math.max(1,(langScore+budgetScore+commCapScore+supportScore+intlExpScore)/5-execPenalty);
  const penalty    = Math.min(10,riskPenalty);
  const raw = (marketAttr/5*100*0.30)+(easeEntry/5*100*0.20)+(commFit/5*100*0.30)+(execReady/5*100*0.20)-penalty;
  return {
    country_id: country.id,
    market_attractiveness: Math.round(marketAttr*10)/10,
    ease_of_entry:         Math.round(easeEntry*10)/10,
    commercial_fit:        Math.round(commFit*10)/10,
    execution_readiness:   Math.round(execReady*10)/10,
    risk_penalty:          Math.round(penalty*10)/10,
    total_score:           Math.round(Math.min(100,Math.max(0,raw))),
  };
}

export function runScoring(assessment) {
  return Object.values(COUNTRY_PROFILES)
    .map(c => ({ ...computeScore(assessment, c), country: c }))
    .sort((a, b) => b.total_score - a.total_score);
}
