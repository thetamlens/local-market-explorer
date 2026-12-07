// City demographics from the Census Bureau's ACS 5-year API.
// Needs a free API key (instant signup at api.census.gov/data/key_signup.html)
// in the CENSUS_API_KEY environment variable — the Census stopped serving
// keyless requests in 2025 and redirects them to an HTML error page.
import { stateFromAbbrev } from "./states.js";

function apiKey() {
  const key = process.env.CENSUS_API_KEY;
  if (!key) {
    throw new Error(
      "CENSUS_API_KEY is not set. Get a free key at https://api.census.gov/data/key_signup.html (instant, email only) and export it."
    );
  }
  return key;
}

const ACS_YEAR = 2023;

const VARS = {
  B01003_001E: "population",
  B19013_001E: "medianHouseholdIncome",
  B01002_001E: "medianAge",
  B25077_001E: "medianHomeValue",
  B25003_001E: "households",
  B25003_002E: "ownerOccupiedHouseholds",
};

// ACS place names carry a legal suffix ("Cedar Rapids city, Iowa"). Strip it
// so plain city names match.
const SUFFIX =
  /\s+(city|town|village|borough|municipality|CDP|city \(balance\)|metro government \(balance\)|metropolitan government \(balance\)|urban county|consolidated government \(balance\)|unified government \(balance\)|comunidad|zona urbana)$/i;

function normalize(name) {
  return name.toLowerCase().replace(SUFFIX, "").replace(/[.''-]/g, " ").replace(/\s+/g, " ").trim();
}

export async function getCityDemographics(city, stateAbbrev, year = ACS_YEAR) {
  const state = stateFromAbbrev(stateAbbrev);
  const fields = ["NAME", ...Object.keys(VARS)].join(",");
  const url = `https://api.census.gov/data/${year}/acs/acs5?get=${fields}&for=place:*&in=state:${state.fips}&key=${apiKey()}`;

  const res = await fetch(url, { redirect: "manual" });
  // A redirect or HTML body means the key was missing or rejected.
  if (res.status >= 300 && res.status < 400) {
    throw new Error("Census API rejected the request (redirect to error page). Check that CENSUS_API_KEY is valid and activated — activation can take a few minutes after signup.");
  }
  if (!res.ok) throw new Error(`Census API ${res.status} for ${url.replace(/&key=.*/, "")}`);
  const body = await res.text();
  if (body.trimStart().startsWith("<")) {
    throw new Error("Census API returned HTML instead of data — the API key was likely rejected.");
  }
  const rows = JSON.parse(body);
  const header = rows[0];

  const want = normalize(city);
  let match = null;
  for (const row of rows.slice(1)) {
    const name = row[header.indexOf("NAME")].split(",")[0];
    if (normalize(name) === want) { match = { row, name }; break; }
    // "Indianapolis" should find "Indianapolis city (balance)".
    if (!match && normalize(name).startsWith(want + " ")) match = { row, name };
  }
  if (!match) throw new Error(`No Census place named "${city}" in ${state.name}. Check the spelling, or try the name the Census uses (e.g. "Winston-Salem", "St. Louis").`);

  const displayName = match.name.replace(SUFFIX, "");
  const out = { matchedName: `${displayName}, ${state.abbrev}`, censusName: match.name, acsYear: year, state };
  for (const [code, label] of Object.entries(VARS)) {
    const raw = Number(match.row[header.indexOf(code)]);
    // The ACS uses large negative sentinels for suppressed values.
    out[label] = Number.isFinite(raw) && raw >= 0 ? raw : null;
  }
  out.ownerOccupiedShare =
    out.households && out.ownerOccupiedHouseholds != null
      ? out.ownerOccupiedHouseholds / out.households
      : null;
  return out;
}
