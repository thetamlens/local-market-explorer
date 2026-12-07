#!/usr/bin/env node
// local-market-explorer: free Census + BLS snapshot of a US city for one trade.
//
//   npx local-market-explorer "Cedar Rapids, IA" --trade roofing
//   npx local-market-explorer "Boise, ID" --trade plumbing --json
//
// Data sources (both public domain, no API key required):
//   - US Census Bureau, American Community Survey 5-year estimates
//   - US Bureau of Labor Statistics, Quarterly Census of Employment and Wages

import { getCityDemographics } from "./lib/census.js";
import { getStateTradeStats } from "./lib/qcew.js";
import { getStatePopulation } from "./lib/statepop.js";
import { tradeFromName, TRADES } from "./lib/trades.js";

function usage(code = 1) {
  console.log(`Usage: local-market-explorer "City, ST" --trade <trade> [--json]

Trades: ${Object.keys(TRADES).join(", ")}

Examples:
  local-market-explorer "Cedar Rapids, IA" --trade roofing
  local-market-explorer "Boise, ID" --trade plumbing --json`);
  process.exit(code);
}

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h") || args.length === 0) usage(0);

const asJson = args.includes("--json");
const tradeIdx = args.indexOf("--trade");
const tradeName = tradeIdx >= 0 ? args[tradeIdx + 1] : null;
const place = args.filter((a, i) => !a.startsWith("--") && i !== tradeIdx + 1).join(" ");

const m = place.match(/^(.+?),\s*([A-Za-z]{2})$/);
if (!m) {
  console.error(`Give the place as "City, ST" (got: "${place}")`);
  usage();
}
if (!tradeName) {
  console.error("Give a trade with --trade");
  usage();
}

const [, city, st] = m;

try {
  const trade = tradeFromName(tradeName);
  const demo = await getCityDemographics(city.trim(), st);
  const [stats, statePop] = await Promise.all([
    getStateTradeStats(trade.naics, demo.state.fips),
    getStatePopulation(demo.state.fips, demo.acsYear),
  ]);

  const residentsPerEstab =
    stats.available && stats.establishments && statePop
      ? Math.round(statePop / stats.establishments)
      : null;
  const supportedLocally =
    residentsPerEstab && demo.population
      ? Math.round(demo.population / residentsPerEstab)
      : null;

  if (asJson) {
    console.log(JSON.stringify({ city: demo, trade, stateTrade: stats, statePopulation: statePop, derived: { residentsPerEstablishment: residentsPerEstab, establishmentsCitySupportsAtStateRate: supportedLocally } }, null, 2));
    process.exit(0);
  }

  const fmt = (n) => (n == null ? "n/a" : n.toLocaleString("en-US"));
  const usd = (n) => (n == null ? "n/a" : "$" + Math.round(n).toLocaleString("en-US"));

  console.log(`\n${demo.matchedName} — ${trade.title}\n`);
  console.log(`City demographics (Census ACS ${demo.acsYear} 5-year)`);
  console.log(`  Population                 ${fmt(demo.population)}`);
  console.log(`  Median household income    ${usd(demo.medianHouseholdIncome)}`);
  console.log(`  Median age                 ${demo.medianAge ?? "n/a"}`);
  console.log(`  Median home value          ${usd(demo.medianHomeValue)}`);
  console.log(`  Households                 ${fmt(demo.households)}`);
  console.log(`  Owner-occupied             ${demo.ownerOccupiedShare == null ? "n/a" : Math.round(demo.ownerOccupiedShare * 100) + "%"}`);

  console.log(`\n${demo.state.name} statewide, NAICS ${trade.naics} (BLS QCEW ${stats.year} annual avg)`);
  if (!stats.available) {
    console.log("  Not published for this state/industry (small-cell suppression).");
  } else {
    console.log(`  Establishments             ${fmt(stats.establishments)}`);
    console.log(`  Employment                 ${fmt(stats.employment)}`);
    console.log(`  Avg weekly wage            ${usd(stats.avgWeeklyWage)}`);
    console.log(`  Avg annual pay             ${usd(stats.avgAnnualPay)}`);
    if (residentsPerEstab) {
      console.log(`\n  One ${trade.key} business per ${fmt(residentsPerEstab)} residents statewide.`);
      if (supportedLocally != null) console.log(`  At that rate, ${city.trim()} supports roughly ${fmt(supportedLocally)} ${trade.key} businesses.`);
    }
  }
  console.log("");
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
