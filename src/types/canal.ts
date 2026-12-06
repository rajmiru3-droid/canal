export type UnitSystem = 'si' | 'us';

export type ChannelShape =
  | 'trapezoidal'
  | 'rectangular'
  | 'triangular'
  | 'circular'
  | 'parabolic';

export type CalculationMode =
  | 'discharge'    // Verify entered Bedwidth, FSD, Freeboard against Irrigable Area
  | 'normalDepth'  // Given Q (from irrigable area or manual) & Bedwidth -> solve FSD
  | 'bedWidth'     // Given Q & FSD -> solve Bedwidth
  | 'optimal';     // Given Q -> solve best hydraulic (non-overdesigned) section

export interface LiningMaterial {
  id: string;
  name: string;
  category: 'Concrete & Masonry' | 'Earthen' | 'Vegetated & Armor';
  manningN: number;
  nMin: number;
  nMax: number;
  vMin: number; // m/s non-silting minimum
  vMax: number; // m/s non-scouring maximum
  tauMax: number; // Pa permissible shear stress
  recommendedZ: number; // H:V side slope
  notes: string;
}

export type CanalClass = 'main' | 'distributary' | 'field';
export type IrrigableUnit = 'acres' | 'hectares';

export interface CanalClassDuty {
  id: CanalClass;
  label: string;
  acresPerCusec: number;
  description: string;
}

export interface CanalInputs {
  reachName: string;
  unitSystem: UnitSystem;
  canalClass: CanalClass;
  shape: ChannelShape;
  mode: CalculationMode;
  liningId: string;
  manningN: number;
  bedSlope: number; // dimensionless m/m or ft/ft
  bedWidth: number; // Bedwidth b (m or ft)
  sideSlope: number; // z (zH : 1V)
  flowDepth: number; // FSD — Full Supply Depth y (m or ft)
  targetDischarge: number; // Manual Q fallback (m³/s or cfs)
  freeboard: number; // Freeboard FB (m or ft)
  autoFreeboard: boolean;
  // Irrigable Area & Ponrajah Duty Parameters
  useIrrigableArea: boolean;
  irrigableArea: number; // Acres or Hectares
  irrigableAreaUnit: IrrigableUnit;
  dutyAcresPerCusec: number; // e.g., 40 Ac/cusec (Main), 35 Ac/cusec (Distributary), 30 Ac/cusec (Field)
  conveyanceEfficiency: number; // % (100% when using direct canal-head Ac/cusec duty)
  operatingHoursPerDay: number; // hours/day (24 continuous)
  // Reach quantities
  reachLength: number; // L (m or ft)
  liningThickness: number; // t (mm or in)
  bankTopWidth: number; // berm / bank crest width (m or ft)
}

export type FlowRegime = 'Subcritical' | 'Critical' | 'Supercritical';
export type CheckSeverity = 'pass' | 'warn' | 'fail';
export type OverallDesignStatus = 'satisfied' | 'overdesigned' | 'unsatisfied';

export interface EngineeringCheck {
  id: string;
  label: string;
  statusText: string;
  severity: CheckSeverity;
  detail: string;
}

export interface OptimumRecommendation {
  bedWidth: number;
  fsd: number;
  freeboard: number;
  sideSlope: number;
  discharge: number;
  velocity: number;
  area: number;
  excavationSavingsPct: number;
}

export interface HydraulicResults {
  valid: boolean;
  errorMessage?: string;
  solvedDepth: number; // FSD y_n (m or ft)
  solvedBedWidth: number; // b or D (m or ft)
  solvedDischarge: number; // Canal capacity Q_cap (m³/s or cfs)
  requiredDischarge: number; // Required Q_req from Irrigable Area & Duty (m³/s or cfs)
  area: number; // A (m² or ft²)
  wettedPerimeter: number; // P (m or ft)
  hydraulicRadius: number; // R (m or ft)
  topWidth: number; // T (m or ft)
  hydraulicDepth: number; // D_h = A/T (m or ft)
  bByYRatio: number; // b / FSD ratio
  velocity: number; // V_Manning (m/s or ft/s)
  froudeNumber: number; // Fr
  reynoldsNumber: number; // Re
  flowRegime: FlowRegime;
  criticalDepth: number; // y_c (m or ft)
  criticalVelocity: number; // V_c (m/s or ft/s)
  criticalSlope: number; // S_c (m/m)
  specificEnergy: number; // E (m or ft)
  minSpecificEnergy: number; // E_min (m or ft)
  alternateDepth: number | null; // y_alt (m or ft)
  shearStress: number; // tau_0 (Pa or psf)
  conveyance: number; // K = Q / sqrt(S_0)
  sectionFactor: number; // Z = A * sqrt(D_h)
  recommendedFreeboard: number; // Ponrajah / USBR recommended FB
  effectiveFreeboard: number; // FB used
  totalDepth: number; // FSD + FB
  totalTopWidth: number; // T_bank
  bankfullDischarge: number; // Q at totalDepth
  capacityUtilizationPct: number; // Q_req / Q_cap or Q_cap / bankfull
  // Overall Ponrajah Design Verdict
  overallStatus: OverallDesignStatus;
  overallTitle: string;
  overallSummary: string;
  capacityRatio: number; // Q_cap / Q_req
  capacityMarginPct: number; // (Q_cap - Q_req)/Q_req * 100
  isOverDesigned: boolean;
  overDesignReasons: string[];
  optimumSection: OptimumRecommendation;
  checks: EngineeringCheck[];
  earthwork: {
    excavationArea: number;
    excavationVolume: number;
    liningSurfaceArea: number;
    liningVolume: number;
    crestToCrestWidth: number;
    bedFall: number;
  };
}

export interface CurvePoint {
  depth: number;
  energy: number;
  discharge: number;
  velocity: number;
  froude: number;
}

export interface SavedReach {
  id: string;
  createdAt: string;
  inputs: CanalInputs;
  results: HydraulicResults;
}

export interface TabulationRow {
  id: string;
  station: number; // Chainage (m or ft)
  strippingLength: number; // m or ft
  cuttingArea: number; // m² or ft²
  fillingArea: number; // m² or ft²
  turfingLength: number; // m or ft
  // Optional field leveling inputs for auto-computing GL -> Cut/Fill
  bs?: number | null;
  is?: number | null;
  fs?: number | null;
  riseFall?: number | null;
  gl?: number | null;
}

export interface TabulationComputedRow extends TabulationRow {
  distance: number | null;
  strippingMeanLength: number | null;
  strippingArea: number | null;
  cuttingMeanArea: number | null;
  cuttingVolume: number | null;
  fillingMeanArea: number | null;
  fillingVolume: number | null;
  turfingMeanLength: number | null;
  turfingArea: number | null;
}

export interface TabulationTotals {
  totalDistance: number;
  totalStrippingArea: number;
  totalCuttingVolume: number;
  totalFillingVolume: number;
  totalTurfingArea: number;
}

