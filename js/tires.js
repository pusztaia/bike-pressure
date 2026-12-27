// Maxxis, Continental and Panaracer tires: maximum pressure (PSI) by rim diameter and width.
// Diameter 622 = 700c / 29", 584 = 650b / 27.5". Widths are mm for road and gravel, inches for MTB.
// A max is one number, or [hooked, hookless] where the maker lists both (Continental TC/C and TSS/SS).
// Road 650 sizes (650c, 571 mm) are left out. Where one width has several SKUs (casing, colour, tube or tubeless), the lowest max is kept.
// MTB tires also give a casing style for the SRAM factor: xc, standard (EXO, Trail) or
// reinforced (EXO+, DoubleDown, DH, Enduro, Downhill, Panaracer ST).
// Sources (read 2026-12):
// - maxxis.com/us spec tables (29" MTB 2026-12-13; 27.5" MTB, road and gravel 2026-12-26)
// - continental-tires.com product range tables (2026-12-26)
// - panaracer.com/en spec tables, cross-checked with panaracerusa.com (2026-12-26); where the two
//   differ the lower max is used.
// Each group is one optgroup of the tire menu; `mtb` groups are shown in MTB mode, and
// `gravel` tires get SRAM's gravel ride style when wider than the road model's widths.

const all = (widths, psi) => Object.fromEntries(widths.map(w => [w, psi]));

export const TIRE_GROUPS = [
    {
        label: 'Continental road',
        tires: [
            ['conti_gp5000str', 'Grand Prix 5000 S TR', { 622: { 25: [109, 73], 28: [95, 73], 30: [73, 65], 32: [73, 65], 35: [66, 58] } }],
            ['conti_gp5000astr', 'Grand Prix 5000 AS TR', { 622: { 25: [109, 73], 28: [95, 73], 32: [73, 65], 35: [66, 58] } }],
            ['conti_gp5000tt', 'Grand Prix 5000 TT TR', { 622: { 25: [109, 73], 28: [95, 73], 30: [73, 65] } }],
            ['conti_aero111', 'Aero 111', { 622: { 26: [102, 73], 29: [102, 73], 32: [95, 65] } }],
            ['conti_gp5000', 'Grand Prix 5000 (tube)', { 622: { 23: 124, 25: 124, 28: 117, 30: 102, 32: 102 } }],
            ['conti_gp_tr', 'Grand Prix TR', { 622: { 25: [109, 73], 28: [95, 73], 30: [73, 65], 32: [73, 65] } }],
            ['conti_gp', 'Grand Prix (tube)', { 622: { 28: 95, 30: 73, 32: 95 } }],
            ['conti_gp_4season', 'Grand Prix 4-Season (tube)', { 622: { 23: 124, 25: 124, 28: 117, 32: 102 } }],
            ['conti_grand_sport_race', 'Grand Sport Race (tube)', { 622: { 23: 124, 25: 124, 28: 117, 32: 102 } }],
            ['conti_ultra_sport', 'Ultra Sport III (tube)', { 622: { 23: 124, 25: 124, 28: 117, 32: 102 } }],
            ['conti_gatorskin', 'Gatorskin (tube)', { 622: { 23: 124, 25: 124, 28: 117, 32: 102 } }]
        ]
    },
    {
        label: 'Continental gravel',
        gravel: true,
        tires: [
            ['conti_terra_competition', 'Terra Competition', { 622: { 35: [80, 58], 40: [73, 51], 45: [66, 44] } }],
            ['conti_terra_speed', 'Terra Speed ProTection', { 622: { 35: [73, 58], 40: [73, 51], 45: [66, 44] }, 584: { 35: [73, 58], 40: [73, 51] } }],
            ['conti_terra_trail', 'Terra Trail ProTection', { 622: { 40: [73, 51] }, 584: { 40: [73, 51] } }],
            ['conti_terra_trail_sw', 'Terra Trail ShieldWall', { 622: { 35: [73, 58], 40: [73, 51], 45: [66, 44] }, 584: { 47: [66, 44] } }],
            ['conti_terra_hardpack', 'Terra Hardpack ShieldWall', { 622: { 50: [66, 44] }, 584: { 50: [66, 44] } }],
            ['conti_terra_adventure', 'Terra Adventure', { 622: { 45: [66, 44], 50: [59, 44], 55: [51, 36] } }]
        ]
    },
    {
        label: 'Maxxis road',
        tires: [
            ['maxxis_high_road_tr', 'High Road TR', { 622: { 25: 85, 28: 95, 30: 80, 32: 75 } }],
            ['maxxis_high_road', 'High Road (tube)', { 622: { 25: 100, 28: 100, 30: 90, 32: 80 } }],
            ['maxxis_high_road_sl_tr', 'High Road SL TR', { 622: { 25: 125, 28: 115 } }],
            ['maxxis_high_road_sl', 'High Road SL (tube)', { 622: { 23: 130, 25: 120, 28: 115 } }],
            // The 30c row (ETRTO 28-622, 130 PSI) is left out: it does not fit the other sizes.
            ['maxxis_pursuer', 'Pursuer (tube)', { 622: { 23: 130, 25: 120, 28: 100, 32: 100 } }],
            ['maxxis_refuse', 'Re-Fuse', { 622: { 25: 120, 28: 115, 32: 110, 40: 75 } }],
            ['maxxis_refuse_gen1', 'Re-Fuse (Gen 1)', { 622: { 23: 120, 25: 120, 28: 120, 32: 75, 40: 60 }, 584: { 47: 60 } }]
        ]
    },
    {
        label: 'Maxxis gravel',
        gravel: true,
        tires: [
            ['maxxis_all_terrane', 'All Terrane', { 622: { 33: 75 } }],
            ['maxxis_rambler', 'Rambler', { 622: all([38, 40, 45, 50], 60), 584: { 47: 60 } }],
            ['maxxis_receptor', 'Receptor', { 622: { 40: 60 }, 584: { 47: 60 } }],
            ['maxxis_reaver', 'Reaver', { 622: { 40: 60, 45: 60 } }],
            ['maxxis_ravager', 'Ravager', { 622: { 40: 60, 50: 60 } }]
        ]
    },
    {
        label: 'Panaracer road',
        tires: [
            ['panaracer_agilest', 'Agilest TLR', { 622: { 25: 115, 28: 95, 30: 85, 32: 80 } }],
            ['panaracer_agilest_clincher', 'Agilest (tube)', { 622: { 23: 150, 25: 140, 28: 110, 30: 100 } }],
            ['panaracer_agilest_fast_tlr', 'Agilest Fast TLR', { 622: { 25: 115, 28: 95, 30: 85 } }],
            ['panaracer_agilest_fast', 'Agilest Fast (tube)', { 622: { 25: 140, 28: 110 } }],
            ['panaracer_agilest_duro_tlr', 'Agilest Duro TLR', { 622: { 25: 115, 28: 95, 30: 85, 32: 80 } }],
            ['panaracer_agilest_duro', 'Agilest Duro (tube)', { 622: { 23: 150, 25: 140, 28: 110, 30: 100 } }],
            ['panaracer_agilest_light', 'Agilest Light (tube)', { 622: { 23: 150, 25: 140, 28: 110 } }],
            ['panaracer_agxero_tlr', 'AGXERO TLR', { 622: { 25: 116, 28: 94, 30: 87 } }],
            ['panaracer_agxero', 'AGXERO (tube)', { 622: { 23: 152, 25: 123, 28: 108, 30: 101 } }],
            ['panaracer_catalyst', 'Catalyst Sport (tube)', { 622: { 23: 120, 25: 110, 28: 100 } }],
            // The older 32c TLC model of the BMC; not in today's range. A 32c slick, so it counts as a road tire.
            ['panaracer_gravelking_slick', 'GravelKing Slick TLC (32c)', { 622: { 32: 75 } }]
        ]
    },
    {
        label: 'Panaracer gravel & CX',
        gravel: true,
        tires: [
            ['panaracer_gk', 'GravelKing (slick)', { 622: { 26: 80, 28: 80, ...all([30, 35, 40, 45], 60) }, 584: { 38: 60, 42: 60, 48: 50 } }],
            ['panaracer_gk_plus', 'GravelKing Plus', { 622: all([30, 35, 40, 45], 60) }],
            ['panaracer_gk_r', 'GravelKing R', { 622: { 28: 80, ...all([30, 35, 40, 45], 60) } }],
            ['panaracer_gk_ss', 'GravelKing SS', { 622: { 28: 80, ...all([30, 35, 40, 45], 60) }, 584: { 38: 60, 43: 60, 48: 50 } }],
            ['panaracer_gk_ss_plus', 'GravelKing SS Plus', { 622: { 28: 80, ...all([30, 35, 40, 45], 60) } }],
            ['panaracer_gk_ss_r', 'GravelKing SS R', { 622: { 28: 80, ...all([30, 35, 40, 45], 60) } }],
            ['panaracer_gk_sk', 'GravelKing SK', { 622: { 26: 80, 28: 80, ...all([30, 35, 40, 45], 60), 50: 50, 54: 50 }, 584: { 43: 60, 48: 50, 54: 55 } }],
            ['panaracer_gk_sk_plus', 'GravelKing SK Plus', { 622: { ...all([30, 35, 40, 45], 60), 50: 50, 54: 50 }, 584: { 48: 50 } }],
            ['panaracer_gk_sk_r', 'GravelKing SK R', { 622: all([30, 35, 40, 45], 60) }],
            ['panaracer_gk_x1', 'GravelKing X1', { 622: { 35: 60, 40: 60, 45: 60, 50: 50 }, 584: { 48: 50 } }],
            ['panaracer_gk_x1_plus', 'GravelKing X1 Plus', { 622: { 35: 60, 40: 60, 45: 60, 50: 50 }, 584: { 48: 50 } }],
            ['panaracer_gk_x1_r', 'GravelKing X1 R', { 622: { 35: 60, 40: 60, 45: 58 } }],
            ['panaracer_gk_zx', 'GravelKing ZX', { 622: { 40: 58, 45: 58, 50: 50, 55: 50 } }],
            ['panaracer_gk_zx_plus', 'GravelKing ZX Plus', { 622: { 35: 58, 40: 58, 45: 58, 50: 50, 55: 50 } }],
            ['panaracer_gk_zx_r', 'GravelKing ZX R', { 622: { 35: 58, 40: 58, 45: 58, 50: 50 } }],
            ['panaracer_gk_ext', 'GravelKing EXT', { 622: { 38: 60, 45: 60 } }],
            ['panaracer_gk_ext_plus', 'GravelKing EXT Plus', { 622: { 38: 60, 45: 60 } }],
            ['panaracer_pari_moto', 'Pari-Moto', { 584: { 38: 60, 42: 60, 48: 50 } }],
            ['panaracer_albit', 'Albit (CX)', { 622: { 33: 60 } }],
            ['panaracer_cg_cx_tlr', 'CG CX TLR', { 622: { 33: 60 } }],
            ['panaracer_cg_cx', 'CG CX (tube)', { 622: { 32: 75 } }]
        ]
    },
    {
        label: 'Continental MTB',
        mtb: true,
        tires: [
            ['conti_kryptotal_f_trail', 'Kryptotal-Fr Trail', 'standard', { 622: { 2.4: [51, 36], 2.6: [44, 29] }, 584: { 2.4: [51, 36] } }],
            ['conti_kryptotal_f_enduro', 'Kryptotal-Fr Enduro', 'reinforced', { 622: { 2.4: [51, 36], 2.6: [44, 29] }, 584: { 2.4: [51, 36] } }],
            ['conti_kryptotal_f_dh', 'Kryptotal-Fr Downhill', 'reinforced', { 622: { 2.4: [51, 36] }, 584: { 2.4: [51, 36] } }],
            ['conti_kryptotal_r_trail', 'Kryptotal-Re Trail', 'standard', { 622: { 2.4: [51, 36], 2.6: [44, 29] }, 584: { 2.4: [51, 36], 2.6: [44, 29] } }],
            ['conti_kryptotal_r_enduro', 'Kryptotal-Re Enduro', 'reinforced', { 622: { 2.4: [51, 36], 2.6: [44, 29] }, 584: { 2.4: [51, 36], 2.6: [44, 29] } }],
            ['conti_kryptotal_r_dh', 'Kryptotal-Re Downhill', 'reinforced', { 622: { 2.4: [51, 36] }, 584: { 2.4: [51, 36], 2.6: [44, 29] } }],
            ['conti_xynotal_trail', 'Xynotal Trail', 'standard', { 622: { 2.4: [51, 36] }, 584: { 2.4: [51, 36], 2.6: [44, 29] } }],
            ['conti_xynotal_enduro', 'Xynotal Enduro', 'reinforced', { 622: { 2.4: [51, 36] }, 584: { 2.4: [51, 36] } }],
            ['conti_xynotal_dh', 'Xynotal Downhill', 'reinforced', { 622: { 2.4: [51, 36] }, 584: { 2.4: [51, 36] } }],
            ['conti_argotal_trail', 'Argotal Trail', 'standard', { 622: { 2.4: [51, 36], 2.6: [44, 29] }, 584: { 2.4: [51, 36], 2.6: [44, 29] } }],
            ['conti_argotal_enduro', 'Argotal Enduro', 'reinforced', { 622: { 2.4: [51, 36], 2.6: [44, 29] }, 584: { 2.4: [51, 36], 2.6: [44, 29] } }],
            ['conti_argotal_dh', 'Argotal Downhill', 'reinforced', { 622: { 2.4: [51, 36] }, 584: { 2.4: [51, 36] } }],
            ['conti_hydrotal_dh', 'Hydrotal Downhill', 'reinforced', { 622: { 2.4: [51, 36] }, 584: { 2.4: [51, 36] } }],
            ['conti_magnotal_trail', 'Magnotal Trail', 'standard', { 622: { 2.4: [51, 36], 2.6: [44, 29] }, 584: { 2.4: [51, 36], 2.6: [44, 29] } }],
            ['conti_dubnital_race', 'Dubnital Race (XC)', 'xc', { 622: { 2: [59, 44], 2.2: [59, 36], 2.4: [51, 36] } }],
            ['conti_dubnital_trail', 'Dubnital Trail', 'standard', { 622: { 2: [59, 44], 2.2: [59, 36], 2.4: [51, 36] }, 584: { 2.2: [59, 36], 2.4: [51, 36] } }],
            ['conti_trinotal_race', 'Trinotal Race (XC)', 'xc', { 622: { 2.2: [59, 36], 2.4: [51, 36] } }],
            ['conti_trinotal_trail', 'Trinotal Trail', 'standard', { 622: { 2.2: [59, 36], 2.4: [51, 36] }, 584: { 2.2: [59, 36], 2.4: [51, 36] } }],
            ['conti_race_king_sw', 'Race King ShieldWall (XC)', 'xc', { 622: { 2: [66, 44], 2.2: [59, 36] }, 584: { 2: [66, 44], 2.2: [59, 36] } }],
            ['conti_race_king', 'Race King (XC, tube)', 'xc', { 622: { 2: 66, 2.2: 59 }, 584: { 2: 66, 2.2: 59 } }],
            ['conti_cross_king_sw', 'Cross King ShieldWall (XC)', 'xc', { 622: { 2: [66, 44], 2.2: [59, 36], 2.3: [54, 36], 2.6: [44, 29] }, 584: { 2: [66, 44], 2.2: [59, 36], 2.3: [54, 36], 2.6: [44, 29] } }],
            ['conti_cross_king', 'Cross King (XC, tube)', 'xc', { 622: { 2: 66, 2.2: 59, 2.3: 54 }, 584: { 2: 66, 2.2: 59, 2.3: 54 } }],
            ['conti_mountain_king_sw', 'Mountain King ShieldWall', 'standard', { 622: { 2.3: [56, 36] }, 584: { 2.3: [56, 36], 2.6: [44, 29] } }],
            ['conti_mountain_king', 'Mountain King (tube)', 'standard', { 622: { 2.3: 56 }, 584: { 2.3: 56 } }],
            ['conti_ruban', 'Ruban (tube)', 'standard', { 622: { 2.1: 59, 2.3: 56, 2.6: 44 }, 584: { 2.1: 59, 2.3: 56, 2.6: 44 } }]
        ]
    },
    {
        label: 'Maxxis MTB',
        mtb: true,
        tires: [
            ['maxxis_dhf_exo', 'Minion DHF EXO', 'standard', { 622: { 2.3: 60, 2.5: 50, 2.6: 40 }, 584: { 2.3: 60, 2.5: 50, 2.6: 40 } }],
            ['maxxis_dhf_tough', 'Minion DHF EXO+ / DD / DH', 'reinforced', { 622: { 2.3: 60, 2.5: 50, 2.6: 40 }, 584: { 2.5: 50, 2.6: 40 } }],
            ['maxxis_dhr2_exo', 'Minion DHR II EXO', 'standard', { 622: { 2.3: 60, 2.4: 50, 2.6: 40 }, 584: { 2.3: 60, 2.4: 50, 2.6: 40 } }],
            ['maxxis_dhr2_tough', 'Minion DHR II EXO+ / DD / DH', 'reinforced', { 622: { 2.3: 60, 2.4: 50, 2.5: 50, 2.6: 40 }, 584: { 2.3: 60, 2.4: 50, 2.5: 50, 2.6: 40 } }],
            ['maxxis_dhx_tough', 'Minion DHX EXO+ / DD / DH', 'reinforced', { 622: { 2.5: 50 }, 584: { 2.5: 50 } }],
            ['maxxis_assegai_exo', 'Assegai EXO', 'standard', { 622: { 2.5: 50, 2.6: 40 }, 584: { 2.5: 50, 2.6: 40 } }],
            ['maxxis_assegai_tough', 'Assegai EXO+ / DD / DH', 'reinforced', { 622: { 2.5: 50, 2.6: 40 }, 584: { 2.5: 50, 2.6: 40 } }],
            ['maxxis_dissector_exo', 'Dissector EXO', 'standard', { 622: { 2.4: 50, 2.6: 40 }, 584: { 2.4: 50 } }],
            ['maxxis_dissector_tough', 'Dissector EXO+ / DD / DH', 'reinforced', { 622: { 2.4: 50, 2.6: 40 } }],
            ['maxxis_hr3_tough', 'High Roller III EXO+ / DD / DH', 'reinforced', { 622: { 2.4: 50 }, 584: { 2.4: 50 } }],
            ['maxxis_hr2_exo', 'High Roller II EXO', 'standard', { 622: { 2.3: 60, 2.5: 50 }, 584: { 2.3: 60, 2.4: 60, 2.5: 50 } }],
            ['maxxis_hr2_dd', 'High Roller II DoubleDown', 'reinforced', { 622: { 2.5: 50 }, 584: { 2.5: 50 } }],
            ['maxxis_aggressor_exo', 'Aggressor EXO', 'standard', { 622: { 2.3: 60, 2.5: 50 }, 584: { 2.3: 60, 2.5: 50 } }],
            ['maxxis_aggressor_dd', 'Aggressor DoubleDown', 'reinforced', { 622: { 2.3: 60, 2.5: 50 }, 584: { 2.5: 50 } }],
            ['maxxis_shorty_exo', 'Shorty EXO', 'standard', { 622: { 2.4: 40 }, 584: { 2.4: 40 } }],
            ['maxxis_shorty_tough', 'Shorty DD / DH', 'reinforced', { 622: { 2.4: 40 }, 584: { 2.4: 40 } }],
            ['maxxis_rekon_exo', 'Rekon EXO', 'standard', { 622: { 2.25: 60, 2.4: 50, 2.6: 40 }, 584: { 2.4: 50, 2.6: 40 } }],
            ['maxxis_rekon_exoplus', 'Rekon EXO+', 'reinforced', { 622: { 2.4: 50, 2.6: 40 }, 584: { 2.6: 40 } }],
            ['maxxis_forekaster_exo', 'Forekaster EXO', 'standard', { 622: { 2.4: 50, 2.6: 40 }, 584: { 2.4: 50 } }],
            ['maxxis_forekaster_exoplus', 'Forekaster EXO+', 'reinforced', { 622: { 2.4: 50, 2.6: 40 }, 584: { 2.4: 50 } }],
            ['maxxis_rekon_race', 'Rekon Race (XC)', 'xc', { 622: { 2.25: 60, 2.35: 60, 2.4: 40 }, 584: { 2.25: 60, 2.35: 60 } }],
            ['maxxis_aspen', 'Aspen (XC)', 'xc', { 622: { 2.25: 50, 2.4: 40 } }],
            ['maxxis_aspen_st', 'Aspen ST (XC)', 'xc', { 622: { 2.25: 50, 2.4: 50 } }],
            // Ikon 29x2.40: maxxis.com says 25 PSI, which looks like a typo, so the size is left out.
            ['maxxis_ikon', 'Ikon (XC)', 'xc', { 622: { 2: 60, 2.2: 60, 2.35: 40, 2.6: 40 }, 584: { 2.2: 60, 2.35: 60 } }],
            ['maxxis_ardent_race', 'Ardent Race (XC)', 'xc', { 622: { 2.2: 60, 2.35: 60 } }],
            ['maxxis_crossmark2', 'Crossmark II (XC)', 'xc', { 622: { 2.25: 60 }, 584: { 2.25: 60 } }],
            ['maxxis_severe', 'Severe (XC)', 'xc', { 622: { 2.25: 40 }, 584: { 2.25: 40 } }],
            ['maxxis_pace', 'Pace (XC)', 'xc', { 622: { 2.1: 60 } }]
        ]
    },
    {
        label: 'Panaracer MTB',
        mtb: true,
        tires: [
            ['panaracer_romero_ho', 'Romero HO', 'standard', { 622: { 2.4: 52, 2.6: 47 }, 584: { 2.4: 52, 2.6: 47 } }],
            ['panaracer_romero_st', 'Romero ST', 'reinforced', { 622: { 2.4: 52, 2.6: 47 }, 584: { 2.4: 52, 2.6: 47 } }],
            ['panaracer_aliso_ho', 'Aliso HO', 'standard', { 622: { 2.4: 52, 2.6: 47 }, 584: { 2.4: 52, 2.6: 47 } }],
            ['panaracer_aliso_st', 'Aliso ST', 'reinforced', { 622: { 2.4: 52, 2.6: 47 }, 584: { 2.4: 52, 2.6: 47 } }],
            ['panaracer_pandura', 'PanDura', 'reinforced', { 584: { 2.4: 60 } }],
            ['panaracer_fire_pro', 'Fire Pro', 'standard', { 622: { 2.35: 65 }, 584: { 2.35: 65 } }],
            ['panaracer_fire_sport', 'Fire Sport', 'standard', { 622: { 2.35: 65 }, 584: { 2.35: 65 } }],
            ['panaracer_neo_moto', 'Neo-Moto', 'standard', { 584: { 2.1: 55, 2.3: 55 } }],
            ['panaracer_quasi_moto', 'Quasi-Moto', 'standard', { 584: { 2: 55 } }],
            // 27.5x2.22 is listed as 2.2.
            ['panaracer_driver_pro', 'Driver Pro (XC)', 'xc', { 622: { 2.2: 55, 2.4: 52, 2.6: 47 }, 584: { 2.2: 55, 2.4: 52, 2.6: 47 } }],
            ['panaracer_driver_pro_pr', 'Driver Pro PR (XC)', 'xc', { 622: { 2.2: 55 } }],
            ['panaracer_cg_xc', 'CG XC', 'xc', { 622: { 2.25: 55 } }]
        ]
    }
];
