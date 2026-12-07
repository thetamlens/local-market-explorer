// Statewide population from the same ACS vintage, used to put the QCEW
// statewide trade counts on a per-resident footing.
export async function getStatePopulation(stateFips, year = 2023) {
  const key = process.env.CENSUS_API_KEY;
  if (!key) return null;
  const url = `https://api.census.gov/data/${year}/acs/acs5?get=B01003_001E&for=state:${stateFips}&key=${key}`;
  const res = await fetch(url, { redirect: "manual" });
  if (!res.ok) return null; // density stat is optional context, not worth failing the run
  const body = await res.text();
  if (body.trimStart().startsWith("<")) return null;
  const rows = JSON.parse(body);
  const v = Number(rows[1]?.[0]);
  return Number.isFinite(v) && v > 0 ? v : null;
}
