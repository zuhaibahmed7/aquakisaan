// Crop coefficient (Kc) lookup table based on FAO-56 (Allen et al., 1998,
// Table 12, typical values). Crop water need: ETc = ETo * Kc.
//
// Growth stages are mapped to the classic FAO-56 season phases:
//   Seedling   -> initial       (Kc ini)
//   Vegetative -> development   (Kc dev, mid-point of the rising curve)
//   Flowering  -> mid-season    (Kc mid, peak water use)
//   Maturity   -> late season   (Kc end)

export const CROPS = ['Wheat', 'Cotton', 'Sugarcane', 'Rice', 'Maize'];
export const STAGES = ['Seedling', 'Vegetative', 'Flowering', 'Maturity'];

// 5 crops x 4 stages = 20 values, hardcoded from FAO-56 published ranges.
const KC_TABLE = {
  Wheat:     { initial: 0.35, development: 0.70, mid: 1.15, late: 0.40 },
  Cotton:    { initial: 0.35, development: 0.75, mid: 1.15, late: 0.55 },
  Rice:      { initial: 1.05, development: 1.20, mid: 1.20, late: 0.90 },
  Sugarcane: { initial: 0.50, development: 0.95, mid: 1.25, late: 0.70 },
  Maize:     { initial: 0.37, development: 0.75, mid: 1.15, late: 0.45 }
};

const STAGE_TO_PHASE = {
  Seedling: 'initial',
  Vegetative: 'development',
  Flowering: 'mid',
  Maturity: 'late'
};

/**
 * @returns {number} Kc for the given crop + growth stage
 */
export function getCropCoefficient(crop, stage) {
  const phase = STAGE_TO_PHASE[stage] ?? 'mid';
  return KC_TABLE[crop]?.[phase] ?? 1.0;
}

export { STAGE_TO_PHASE };
