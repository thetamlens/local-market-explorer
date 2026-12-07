// Statewide employment, establishment counts, and wages for one industry from
// the BLS Quarterly Census of Employment and Wages (QCEW) open-data CSV API.
// No key needed: https://www.bls.gov/cew/additional-resources/open-data/
//
// We read the industry file (one 6-digit NAICS, every area) and keep the
// state-level private-ownership row. Annual files publish each June for the
// prior year, so we fall back a year when the latest is not out yet.

const OWN_PRIVATE = "5";

// Minimal CSV parser (QCEW quotes every field and values contain no newlines).
function parseCsv(text) {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const out = [];
      let cur = "", inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inQ) {
          if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
          else if (ch === '"') inQ = false;
          else cur += ch;
        } else if (ch === '"') inQ = true;
        else if (ch === ",") { out.push(cur); cur = ""; }
        else cur += ch;
      }
      out.push(cur);
      return out;
    });
}

export async function getStateTradeStats(naics, stateFips, year = new Date().getFullYear() - 1) {
  // QCEW publishes some industries at 5-digit depth only (e.g. roofing is
  // 23816, not 238160, because the 5- and 6-digit NAICS levels are identical).
  // Try the code as given, then truncate.
  const codes = [naics];
  if (naics.length === 6) codes.push(naics.slice(0, 5), naics.slice(0, 4));

  let rows = null, usedYear = year, usedCode = naics;
  outer: for (const code of codes) {
    for (const y of [year, year - 1]) {
      const url = `https://data.bls.gov/cew/data/api/${y}/a/industry/${code}.csv`;
      const res = await fetch(url);
      if (res.ok) { rows = parseCsv(await res.text()); usedYear = y; usedCode = code; break outer; }
      if (res.status !== 404) throw new Error(`BLS QCEW API ${res.status} for ${url}`);
    }
  }
  if (!rows) throw new Error(`BLS QCEW has no annual file for NAICS ${naics} (or its parents) in ${year} or ${year - 1}.`);

  const header = rows[0];
  const col = (name) => {
    const i = header.indexOf(name);
    if (i < 0) throw new Error(`QCEW CSV is missing column ${name}`);
    return i;
  };
  // The industry file holds only this industry, so area + private ownership
  // pins down the one statewide row.
  const areaFips = stateFips + "000";
  const hit = rows.find(
    (r) => r[col("area_fips")] === areaFips && r[col("own_code")] === OWN_PRIVATE
  );
  if (!hit) return { year: usedYear, naicsUsed: usedCode, available: false };

  const num = (name) => {
    const v = Number(hit[col(name)]);
    return Number.isFinite(v) && v > 0 ? v : null;
  };
  return {
    year: usedYear,
    naicsUsed: usedCode,
    available: true,
    establishments: num("annual_avg_estabs"),
    employment: num("annual_avg_emplvl"),
    avgWeeklyWage: num("annual_avg_wkly_wage"),
    avgAnnualPay: num("avg_annual_pay"),
    totalAnnualWages: num("total_annual_wages"),
  };
}
