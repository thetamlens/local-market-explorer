# local-market-explorer

A free command-line snapshot of any US city's market for a skilled trade, built
entirely from public government data: US Census demographics for the city, plus
BLS employment, establishment counts, and wages for the trade statewide.

Zero dependencies. One free API key. MIT licensed.

```
$ local-market-explorer "Cedar Rapids, IA" --trade roofing

Cedar Rapids, IA — Roofing Contractors

City demographics (Census ACS 2023 5-year)
  Population                 136,859
  Median household income    $67,859
  Median age                 36.9
  Median home value          $177,100
  Households                 58,870
  Owner-occupied             68%

Iowa statewide, NAICS 238160 (BLS QCEW 2025 annual avg)
  Establishments             302
  Employment                 1,918
  Avg weekly wage            $1,321
  Avg annual pay             $68,680

  One roofing business per 10,583 residents statewide.
  At that rate, Cedar Rapids supports roughly 13 roofing businesses.
```

## Setup

Requires Node 18+ and a free Census API key
([instant signup](https://api.census.gov/data/key_signup.html), email only).

```sh
npx local-market-explorer "Boise, ID" --trade plumbing
# or
git clone https://github.com/thetamlens/local-market-explorer
cd local-market-explorer
node index.js "Boise, ID" --trade plumbing
```

Set the key in your environment first:

```sh
export CENSUS_API_KEY=your_key_here   # PowerShell: $env:CENSUS_API_KEY="your_key_here"
```

Add `--json` for machine-readable output.

## Supported trades

plumbing, hvac, electrical, roofing, painting, flooring, drywall, masonry,
concrete, siding, excavation, landscaping, pest-control, janitorial,
remodeling, homebuilding, auto-repair, towing, locksmith, septic

Each maps to a 6-digit NAICS code (see `lib/trades.js`). Adding a trade is a
one-line pull request.

## Data sources

Both sources are public domain and free.

- **US Census Bureau, American Community Survey (ACS) 5-year estimates** -
  city population, median household income, median age, median home value,
  households, owner-occupancy. 5-year estimates are used so small cities have
  reliable numbers.
- **US Bureau of Labor Statistics, Quarterly Census of Employment and Wages
  (QCEW)** - statewide establishment counts, employment, and wages for the
  trade's NAICS code, from the keyless open-data CSV API. QCEW is a census of
  employers (not a survey), so the counts are actual counts.

The "supports roughly N businesses" line applies the statewide
residents-per-establishment ratio to the city's population. It is context, not
a forecast: it says what the city would hold if it matched the state average.

## What this tool does not tell you

Government data answers "how many people live there and how many competitors
exist statewide." It cannot answer whether anyone in that city is actually
searching for the trade right now, who ranks for those searches, or what the
competitors' ads say. That half of the picture comes from live search and ads
data, which is what [TamLens](https://tamlens.com) adds on top of the same
public sources used here.

## License

[MIT](LICENSE)
