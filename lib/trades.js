// Trade name -> 6-digit NAICS code used by BLS QCEW.
// Codes verified against the 2022 NAICS manual (census.gov/naics).
export const TRADES = {
  "plumbing": ["238220", "Plumbing, Heating, and Air-Conditioning Contractors"],
  "hvac": ["238220", "Plumbing, Heating, and Air-Conditioning Contractors"],
  "electrical": ["238210", "Electrical Contractors and Other Wiring Installation"],
  "roofing": ["238160", "Roofing Contractors"],
  "painting": ["238320", "Painting and Wall Covering Contractors"],
  "flooring": ["238330", "Flooring Contractors"],
  "drywall": ["238310", "Drywall and Insulation Contractors"],
  "masonry": ["238140", "Masonry Contractors"],
  "concrete": ["238110", "Poured Concrete Foundation and Structure Contractors"],
  "siding": ["238170", "Siding Contractors"],
  "excavation": ["238910", "Site Preparation Contractors"],
  "landscaping": ["561730", "Landscaping Services"],
  "pest-control": ["561710", "Exterminating and Pest Control Services"],
  "janitorial": ["561720", "Janitorial Services"],
  "remodeling": ["236118", "Residential Remodelers"],
  "homebuilding": ["236115", "New Single-Family Housing Construction"],
  "auto-repair": ["811111", "General Automotive Repair"],
  "towing": ["488410", "Motor Vehicle Towing"],
  "locksmith": ["561622", "Locksmiths"],
  "septic": ["562991", "Septic Tank and Related Services"],
};

export function tradeFromName(name) {
  const key = name.toLowerCase().replace(/[\s_]+/g, "-");
  const hit = TRADES[key];
  if (!hit) {
    const options = Object.keys(TRADES).join(", ");
    throw new Error(`Unknown trade "${name}". Known trades: ${options}`);
  }
  return { key, naics: hit[0], title: hit[1] };
}
