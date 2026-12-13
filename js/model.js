// Pressure model: data and pure calculations, no DOM access.

// Tire models limited to specific widths; unlisted models allow every width.
export const tireWidths = {
    cadex_race: [28, 30],
    cadex_classics: [28, 30],
    conti_gp5000astr: [25, 28, 32],
    mtb_xc: [2.2, 2.3, 2.4, 2.5, 2.6],
    mtb_trail: [2.2, 2.3, 2.4, 2.5, 2.6],
    mtb_enduro: [2.2, 2.3, 2.4, 2.5, 2.6]
};

// Widths offered for road tires that are not listed above.
export const ROAD_WIDTHS = [25, 28, 30, 32];

// MTB tires (width in inches) by riding style, as a factor on the Trail pressure.
// SRAM guide: XC ride style 0.857 of Trail; Enduro = Trail with reinforced casing (0.948).
export const mtbStyleFactor = { mtb_xc: 0.857, mtb_trail: 1, mtb_enduro: 0.948 };
export const MTB_MIN_PSI = 15;

export const tireMaxPressure = {
    cadex_race: 95, cadex_classics: 95, giant_gavia_course: 105, giant_gavia_fondo: 105, giant_gavia_ac: 105,
    conti_gp5000str: 109, conti_gp5000astr: 109, schwalbe_proone: 95, schwalbe_one: 95,
    pirelli_pzero: 101, pirelli_pzero_rs: 101, pirelli_cinturato: 87, vittoria_corsapro: 95, vittoria_next: 95,
    michelin_power: 95, goodyear_eagle: 95, panaracer_agilest: 95, panaracer_gravelking_slick: 75
};

export const DEFAULT_TIRE_MAX_PSI = 95;

// Tires whose rated maximum depends on width and rim type; these override
// tireMaxPressure. Source: continental-tires.com GP5000 S TR / AS TR size tables
// (read 2026-11), hooked = TC/C, hookless = TSS/SS.
export const tireMaxByWidth = {
    conti_gp5000str: {
        25: { hooked: 109, hookless: 73 },
        28: { hooked: 95, hookless: 73 },
        30: { hooked: 73, hookless: 65 },
        32: { hooked: 73, hookless: 65 }
    },
    // AS TR is not made in 30c.
    conti_gp5000astr: {
        25: { hooked: 109, hookless: 73 },
        28: { hooked: 95, hookless: 73 },
        32: { hooked: 73, hookless: 65 }
    }
};

// Maxxis 29" tubeless-ready MTB tires (maxxis.com spec tables, read 2026-12-13).
// Max PSI by width; where SKUs of one width differ, the lowest. Casing maps to
// SRAM's: EXO = standard, EXO+ / DoubleDown / DH = reinforced. XC race models use
// SRAM's XC ride style. Ikon 29x2.40 is left out: its page says 25 PSI, likely a typo.
const MAXXIS = {
    maxxis_dhf_exo: { style: 'standard', max: { 2.3: 60, 2.5: 50, 2.6: 40 } },
    maxxis_dhf_tough: { style: 'reinforced', max: { 2.3: 60, 2.5: 50, 2.6: 40 } },
    maxxis_dhr2_exo: { style: 'standard', max: { 2.3: 60, 2.4: 50, 2.6: 40 } },
    maxxis_dhr2_tough: { style: 'reinforced', max: { 2.3: 60, 2.4: 50, 2.5: 50, 2.6: 40 } },
    maxxis_assegai_exo: { style: 'standard', max: { 2.5: 50, 2.6: 40 } },
    maxxis_assegai_tough: { style: 'reinforced', max: { 2.5: 50, 2.6: 40 } },
    maxxis_dissector_exo: { style: 'standard', max: { 2.4: 50, 2.6: 40 } },
    maxxis_dissector_tough: { style: 'reinforced', max: { 2.4: 50, 2.6: 40 } },
    maxxis_hr3_tough: { style: 'reinforced', max: { 2.4: 50 } },
    maxxis_aggressor_exo: { style: 'standard', max: { 2.3: 60, 2.5: 50 } },
    maxxis_aggressor_dd: { style: 'reinforced', max: { 2.3: 60, 2.5: 50 } },
    maxxis_shorty_exo: { style: 'standard', max: { 2.4: 40 } },
    maxxis_shorty_tough: { style: 'reinforced', max: { 2.4: 40 } },
    maxxis_rekon_exo: { style: 'standard', max: { 2.25: 60, 2.4: 50, 2.6: 40 } },
    maxxis_rekon_exoplus: { style: 'reinforced', max: { 2.4: 50, 2.6: 40 } },
    maxxis_forekaster_exo: { style: 'standard', max: { 2.4: 50, 2.6: 40 } },
    maxxis_forekaster_exoplus: { style: 'reinforced', max: { 2.4: 50, 2.6: 40 } },
    maxxis_rekon_race: { style: 'xc', max: { 2.25: 60, 2.35: 60, 2.4: 40 } },
    maxxis_aspen: { style: 'xc', max: { 2.25: 50, 2.4: 40 } },
    maxxis_ikon: { style: 'xc', max: { 2.2: 60, 2.35: 40, 2.6: 40 } },
    maxxis_ardent_race: { style: 'xc', max: { 2.2: 60, 2.35: 60 } }
};

const MTB_STYLE = { xc: 0.857, standard: 1, reinforced: 0.948 };
Object.entries(MAXXIS).forEach(([key, tire]) => {
    mtbStyleFactor[key] = MTB_STYLE[tire.style];
    tireWidths[key] = Object.keys(tire.max).map(Number);
    tireMaxByWidth[key] = tire.max;
});

// Rated maximum for a tire at a given width and rim type, or undefined if unknown.
// A width entry is either one number or { hooked, hookless }.
export function tireMaxFor(tireType, tireWidth, rimType) {
    const byWidth = tireMaxByWidth[tireType]?.[tireWidth];
    return (typeof byWidth === 'number' ? byWidth : byWidth?.[rimType]) ?? tireMaxPressure[tireType];
}

// Rim limit for a tire width. A width the rim's table does not list takes the
// next wider listed width, whose limit is lower; past the table, the widest row.
export function rimLimitFor(wheel, tireWidth) {
    const table = wheel.limitByWidth;
    if (!table) return wheel.limit;
    const widths = Object.keys(table).map(Number).sort((a, b) => a - b);
    return table[widths.find(w => w >= tireWidth) ?? widths[widths.length - 1]];
}

export const bikes = {
    'bmc_ac01': {
        name: 'BMC Alpenchallenge 01 THREE',
        weight: 9.6,
        defaultWheel: 'dtc1800',
        distroProfile: 'fitness',
        defaultTire: 'panaracer_gravelking_slick',
        defaultTireWidth: 32,
        frameSize: 'L',
        tireSetup: 'Tubeless'
    },
    'tcr2025': {
        name: 'Giant TCR Adv 0 Di2 2025',
        weight: 7.6,
        defaultWheel: 'slr0',
        distroProfile: 'road_race',
        defaultTire: 'cadex_race',
        defaultTireWidth: 28,
        frameSize: 'L',
        tireSetup: 'Tubeless'
    },
    'tcr2022': {
        name: 'TCR Advanced 2022',
        weight: 8.4,
        defaultWheel: 'dtswiss',
        distroProfile: 'road_race',
        defaultTire: 'giant_gavia_course',
        defaultTireWidth: 28,
        frameSize: 'L',
        tireSetup: 'Tubeless'
    },
    // Giant gives no weights; 14 kg is the generic MTB placeholder.
    'giant_trance_x29': {
        name: 'Giant Trance X 29"',
        weight: 14,
        defaultWheel: 'hope_fortus30',
        distroProfile: 'mtb',
        defaultTire: 'maxxis_dhf_tough',
        defaultTireWidth: 2.5,
        defaultRearTire: 'maxxis_dissector_exo',
        defaultRearTireWidth: 2.4,
        frameSize: '',
        tireSetup: 'Tubeless'
    },
    'giant_talon29': {
        name: 'Giant Talon XC 29"',
        weight: 14,
        defaultWheel: 'dt_e1900',
        distroProfile: 'mtb',
        defaultTire: 'maxxis_rekon_race',
        defaultTireWidth: 2.4,
        frameSize: '',
        tireSetup: 'Tubeless'
    },
    'mtb_generic': {
        name: 'Mountain Bike (generic 29")',
        weight: 14,
        defaultWheel: 'mtb',
        distroProfile: 'mtb',
        defaultTire: 'mtb_trail',
        defaultTireWidth: 2.4,
        frameSize: '',
        tireSetup: 'Tubeless'
    }
};

// ETRTO maximum for hookless rims: 5 bar.
export const HOOKLESS_MAX_PSI = 73;

// DT Swiss tubeless maximum by tire width (inches -> PSI). 2.3" is not listed;
// it takes the 2.4" value to stay on the safe side.
export const DT_MTB_TL_MAX = { 2.2: 41, 2.3: 38, 2.4: 38, 2.5: 35, 2.6: 32 };

export const wheelsets = {
    'dtc1800': { type: 'hooked', limit: 110, name: 'Hooked Rim', w: 22 },
    'slr0': { type: 'hookless', limit: HOOKLESS_MAX_PSI, name: 'Hookless', w: 22.4 },
    'dtswiss': { type: 'hooked', limit: 110, name: 'Hooked Rim', w: 18.0 },
    // shortcut: generic conservative 35 PSI (2.4 bar) cap; most MTB tires and rims allow more.
    'mtb': { type: 'mtb', mtb: true, limit: 35, name: 'MTB Rim', w: 30 },
    // Hope Fortus (Pro 5 data sheets, hopetech.com, read 2026-12): recommended
    // max 55 PSI on every width; hooked bead seen in the profile drawings.
    'hope_fortus23': { type: 'hooked', mtb: true, limit: 55, name: 'Hope Fortus 23', w: 23 },
    'hope_fortus26': { type: 'hooked', mtb: true, limit: 55, name: 'Hope Fortus 26', w: 26 },
    'hope_fortus30': { type: 'hooked', mtb: true, limit: 55, name: 'Hope Fortus 30 / 30 SC', w: 30 },
    'hope_fortus35': { type: 'hooked', mtb: true, limit: 55, name: 'Hope Fortus 35', w: 35 },
    // DT Swiss Enduro series (dtswiss.com, read 2026-12). The limit depends on tire
    // width, the same for hooked and hookless (DT Swiss wheels manual V2024.05, tubeless).
    'dt_e1900': { type: 'hooked', mtb: true, limit: 41, limitByWidth: DT_MTB_TL_MAX, name: 'DT Swiss E 1900 / EX 1700', w: 30 },
    'dt_exc': { type: 'hookless', mtb: true, limit: 41, limitByWidth: DT_MTB_TL_MAX, name: 'DT Swiss EXC 1200 / EXC 1500 / EXC 330', w: 30 },
    'dt_rim30': { type: 'hooked', mtb: true, limit: 41, limitByWidth: DT_MTB_TL_MAX, name: 'DT Swiss EX 511 / E 532 / EX 441 / E 593', w: 30 },
    'dt_rim25': { type: 'hooked', mtb: true, limit: 41, limitByWidth: DT_MTB_TL_MAX, name: 'DT Swiss E 512 / EX 471', w: 25 },
    'dt_533d': { type: 'hooked', mtb: true, limit: 41, limitByWidth: DT_MTB_TL_MAX, name: 'DT Swiss 533D', w: 22 }
};

// Front share of front+rear pressure, so 0.5 means equal.
export const weightDistributionRatios = {
    'road_race': 0.48,
    'mtb': 0.485,
    'fitness': 0.46
};

export const ATMOSPHERIC_PSI = 14.7;
export const PSI_PER_BAR = 14.5038;
export const MIN_PRESSURE_PSI = 30;

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const toKelvin = celsius => celsius + 273.15;

// Ideal gas law on absolute pressure; pumps show gauge pressure.
export function convertGaugePressure(gaugePSI, fromCelsius, toCelsius) {
    return (gaugePSI + ATMOSPHERIC_PSI) * (toKelvin(toCelsius) / toKelvin(fromCelsius)) - ATMOSPHERIC_PSI;
}

// Surface slider: 1 smooth, 2 mixed, 3 wet, 4 rough.
export function surfaceAdjustment(level) {
    return { 1: 0, 2: -2, 3: -3, 4: -8 }[level] ?? 0;
}

// Preference slider: -1 comfort ... +1 speed.
export function preferenceAdjustment(preference) {
    return preference < 0 ? preference * 4 : preference * 2;
}

// Average (front/rear) pressure, calibrated against Giant's hookless
// calculator (giant-bicycles.com/global/tire-pressure, queried 2026-10).
// Reference: 28c on 22.4 mm inner rim, 78 kg rider ≈ 89 kg system -> 61 PSI.
// Giant takes rider weight only; we use system weight with the offset above.
export function averagePressure({ totalWeight, rimWidth, tireWidth, surface, preference }) {
    let avgPSI = 61;

    // Giant: ~56 PSI at 60 kg, ~66 PSI at 100 kg -> 0.25 PSI per kg.
    avgPSI += (totalWeight - 89) * 0.25;

    // Giant: wider rims need less pressure, more so above 22.4 mm.
    const rimDiff = rimWidth - 22.4;
    avgPSI -= rimDiff * (rimDiff < 0 ? 1.33 : 2.3);

    const tireWidthOffset = { 25: 18, 28: 0, 30: -5, 32: -10 };
    avgPSI += tireWidthOffset[tireWidth] ?? 0;

    avgPSI += surfaceAdjustment(surface);
    avgPSI += preferenceAdjustment(preference);
    return avgPSI;
}

// Average MTB pressure, fitted to SRAM's tire pressure guide (axs.sram.com,
// MTB Trail/XC, 29", hookless, standard casing, queried 2026-12): 54 points,
// max error 0.21 PSI. Reference: 92 kg system, 2.4", 30 mm rim -> 23.8 PSI.
export function mtbAveragePressure({ totalWeight, rimWidth, tireWidth, tireType, surface, preference, rimType }) {
    const trail = 23.78 * Math.pow(totalWeight / 92, 0.4815)
        * Math.exp(-0.3484 * (tireWidth - 2.4)) * Math.exp(-0.00937 * (rimWidth - 30));
    // SRAM wet is -10%; mixed and rough are the road steps scaled to MTB level.
    const surfaceFactor = { 1: 1, 2: 0.97, 3: 0.9, 4: 0.87 }[surface] ?? 1;
    // SRAM: the same setup on a hooked rim gets about 7.7% more.
    const rimFactor = rimType === 'hooked' ? 1.077 : 1;
    return trail * mtbStyleFactor[tireType] * rimFactor * surfaceFactor * (1 + preferenceAdjustment(preference) / 61);
}

// First calculates the desired OUTSIDE pressure from the bike setup,
// then works backwards to the GARAGE pump value. If the garage value has
// to be capped for safety, `outside` is the safe achievable pressure.
// The rear wheel can have its own tire (rearTireType / rearTireWidth); without
// one it uses the front tire. Each wheel gets its own pressure and limit.
export function computePressure(input) {
    const totalWeight = input.riderWeight + input.bikeWeight + input.gearWeight
        + input.bottleCount * input.bottleWeight;
    const wheel = wheelsets[input.wheel];

    const wheelResult = (tireType, tireWidth, share) => {
        const mtb = tireType in mtbStyleFactor;
        const avgPSI = (mtb ? mtbAveragePressure : averagePressure)({ ...input, tireType, tireWidth, totalWeight, rimType: wheel.type });
        const minPSI = mtb ? MTB_MIN_PSI : MIN_PRESSURE_PSI;
        const rawTireMax = tireMaxFor(tireType, tireWidth, wheel.type);
        const rimMax = rimLimitFor(wheel, tireWidth);
        const safeMax = Math.min(rimMax, rawTireMax ?? DEFAULT_TIRE_MAX_PSI);

        const target = clamp(2 * avgPSI * share, minPSI, safeMax);
        const requiredGarage = convertGaugePressure(target, input.outsideTemp, input.garageTemp);
        const garage = clamp(requiredGarage, minPSI, safeMax);
        const outside = clamp(convertGaugePressure(garage, input.garageTemp, input.outsideTemp), minPSI, safeMax);
        const hitLimit = requiredGarage > safeMax || target >= safeMax - 0.5;
        return { target, garage, outside, hitLimit, safeMax, rimMax, tireMaxKnown: rawTireMax !== undefined };
    };

    const front = wheelResult(input.tireType, input.tireWidth, input.frontRatio);
    const rear = input.rearTireType
        ? wheelResult(input.rearTireType, input.rearTireWidth, 1 - input.frontRatio)
        : wheelResult(input.tireType, input.tireWidth, 1 - input.frontRatio);

    return {
        totalWeight,
        // The lower of the two wheels' limits, for the label and the chart.
        safeMax: Math.min(front.safeMax, rear.safeMax),
        rimMax: Math.min(front.rimMax, rear.rimMax),
        tireMaxKnown: front.tireMaxKnown,
        front,
        rear
    };
}

const PressureModel = {
    tireWidths,
    tireMaxPressure,
    tireMaxByWidth,
    tireMaxFor,
    DEFAULT_TIRE_MAX_PSI,
    bikes,
    HOOKLESS_MAX_PSI,
    wheelsets,
    weightDistributionRatios,
    ATMOSPHERIC_PSI,
    PSI_PER_BAR,
    MIN_PRESSURE_PSI,
    clamp,
    toKelvin,
    convertGaugePressure,
    surfaceAdjustment,
    preferenceAdjustment,
    averagePressure,
    computePressure
};

if (typeof window !== 'undefined') {
    window.PressureModel = PressureModel;
}

export default PressureModel;
