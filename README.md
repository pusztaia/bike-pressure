# Bicycle Tire Pressure Calculator

A mobile-first bicycle tire pressure calculator designed for iPhone use. The calculator answers one practical question:

**How much should I pump the tires in the garage so that the pressure is correct outside at the riding temperature?**

## Main Purpose

A floor pump shows gauge pressure: the pressure relative to atmospheric pressure. The tire, however, may be pumped in a warmer or colder garage and then ridden outside at a different temperature.

For that reason, the calculator first estimates the desired **outside goal** pressure, then converts that target into the required **pump garage** pressure.

Temperature correction is calculated using absolute pressure:

```js
garagePSI = (outsideTargetPSI + 14.7) * (garageKelvin / outsideKelvin) - 14.7
```

This matters because the ideal gas law relates absolute pressure and absolute temperature, while a bicycle pump displays gauge pressure. The `14.7 PSI` offset approximates atmospheric pressure at sea level.

## How to Use

1. Open `index.html` in Safari or another modern browser.
2. Select the bike profile. This fills in the bike weight, wheelset, inner rim width, tire, tire width, and weight distribution.
3. Check the wheel size (700c / 650b on the road, 29" / 27.5" / mullet on MTB), the tire model and the tire width. Only the tires made in that wheel size, and the widths the selected tire is made in, can be chosen.
4. Enter:
   - **Rider (kg)**, **Gear (kg)**: rider and gear weight.
   - **Bottles (count)** and **kg / bottle**: number of water bottles carried and the weight of each (default 0.65 kg per bottle), added to total weight.
   - **Outside °C**: expected outdoor riding temperature.
   - **Garage °C**: temperature where you inflate the tires.
5. Read the **Pressure Result** section:
   - **Pump garage**: set your pump to this pressure indoors.
   - **Outside goal**: expected/desired pressure outside.

Results update automatically on every change. **Reset** restores all fields to their defaults and selects the default bike. Your settings are saved in the browser on every change and come back the next time you open the app, on that device only; **Reset** also forgets them.

### Input Ranges

Values outside these ranges are highlighted and clamped to the nearest limit. An empty field uses the default.

| Field | Default | Range |
|---|---:|---:|
| Bike weight (kg) | per bike | 5–15 |
| Rider (kg) | 77.5 | 40–150 |
| Gear (kg) | 2.6 | 0–20 |
| Bottles (count) | 1 | 0–10 |
| kg / bottle | 0.65 | 0–2 |
| Rim inner width (mm) | per wheelset | 15–35 |
| Custom front ratio (%) | 47.5 | 30–70 |
| Outside °C, Garage °C | 15, 24 | −20–45 |

## Default Bike Profiles

| Bike | Weight | Wheelset | Rim | Tire | Size | Weight distribution |
|---|---:|---|---|---|---:|---|
| Giant TCR Adv 0 Di2 2025 (default) | 7.6 kg | Giant/CADEX SLR 0 | Hookless, 22.4 mm | CADEX Race GC | 28c | Road Race, 48/52 |
| BMC Alpenchallenge 01 THREE | 9.6 kg | DT SWISS C 1800 SPLINE 23 DB | Hooked, 22 mm | Panaracer Gravelking Slick TLC | 32c | Fitness, 46/54 |
| TCR Advanced 2022 | 8.4 kg | DT Swiss PR 1600 32 | Hooked, 18 mm | Giant Gavia Course | 28c | Road Race, 48/52 |
| Giant Trance X 29" | 14 kg* | Hope Fortus 30 SC | Hooked, 30 mm | Front: Maxxis Minion DHF EXO+ (reinforced); rear: Dissector EXO | 2.5" / 2.4" | Mountain Bike, 48.5/51.5 |
| Giant Talon XC 29" | 14 kg* | DT Swiss E 1900 | Hooked, 30 mm | Maxxis Rekon Race | 2.4" | Mountain Bike, 48.5/51.5 |
| Gravel Bike (generic 700c) | 9.5 kg | Gravel rim (generic) | Hookless, 25 mm | Continental Terra Speed ProTection | 40 mm | Fitness, 46/54 |
| Mountain Bike (generic 29") | 14 kg | Generic MTB rim | 30 mm, 35 PSI cap | Trail tire (standard casing) | 2.4" | Mountain Bike, 48.5/51.5 |

### Choosing a bike

The **Road | Gravel | MTB** switch above *Select Bike* picks the bike type: one tap, and the bike, wheel and tire menus show only that type. The type follows the tire: MTB tires, the gravel groups of the tire menu (Continental Terra, Maxxis and Panaracer gravel) and road for the rest; gravel bikes use the road wheels. *Select Bike* sits at the top of the page, above the result. Tapping it opens a sheet with all your own bikes and the built-in bikes of the current type (Road or MTB), each with its weight and tires; your own bikes come first and the current one is marked. An own bike of another type is marked "Road", "Gravel" or "MTB", and picking it switches the type.

### My bikes

Anyone can save their own bikes. Set the bike fields in the form (bike weight, weight split, wheelset, rim inner width, wheel size, tire, width), press **Save as bike**, enter a name and press **Save**. The bike appears under **My bikes**, at the top of *Select Bike*; saving again with the same name overwrites it, and **Delete bike** removes it. The built-in bikes stay as starting points and cannot be changed. Saved bikes live only in this browser (localStorage key `bike-pressure-bikes-v1`); rider, gear, bottles, surface and temperatures are not part of a bike.

### Garage

The **Garage** button in the header opens a separate view for setting up bikes without touching the calculator:

- **New bike:** the Garage shows your own bikes and, below them, every built-in bike as a card with its setup. Tap a built-in card; the editor starts as a copy of it (name, type, weight, wheelset, rim width, wheel size, front and rear tire and width, weight split). Change anything and press **Save bike**.
- **Edit / rename:** tap a bike in the list, change any field including the name, and save. If that bike is in use, the calculator switches to the new setup.
- **Type:** Road, Gravel or MTB; the wheel and tire menus offer only that type, and the rear tire and the mullet wheel size are MTB only.
- **Delete:** open the bike and press **Delete bike** (asks first).

**Back to calculator** returns to the calculator. Garage bikes are the same saved bikes as under **My bikes**.

\* Giant publishes no weights; 14 kg is a placeholder, so enter the real weight (and save it with **Save as bike**). The Trance X runs Hope Fortus 30 SC wheels with a Minion DHF 2.5" WT 3C MaxxTerra EXO+ TR front and a Dissector 2.4" WT 3C MaxxTerra EXO TR rear. The Talon has the stock Rekon Race front and rear on DT Swiss E 1900 wheels.

## What the Calculator Considers

- Rider weight
- Bike weight
- Gear weight
- Water bottle count and weight per bottle
- Front/rear weight distribution
- Tire width
- Tire model maximum pressure
- Rim type: hooked or hookless
- Inner rim width
- Surface type
- Comfort/speed preference
- Garage temperature
- Outside temperature

## Pressure Model

The base pressure is an average front/rear value calibrated against [Giant's hookless tire pressure calculator](https://www.giant-bicycles.com/global/tire-pressure) (queried October 2026). It matches Giant's results within about ±2 PSI (Giant rounds to whole PSI) for 25–32c tires on 19.4–25 mm inner rims; `tests.html` checks this.

- Reference: 28c tire, 22.4 mm inner rim, ~89 kg system weight (78 kg rider) → 61 PSI
- Weight: +0.25 PSI per kg of system weight
- Rim width: −1.33 PSI/mm below 22.4 mm, −2.3 PSI/mm above
- Tire width: 25c +18, 30c −5, 32c −10 PSI relative to 28c
- Surface: smooth 0, mixed −2, wet −3, rough −8 PSI
- Ride preference: comfort down to −4 PSI, speed up to +2 PSI

The average is then split by the weight distribution profile: `front = 2 × avg × ratio`, `rear = 2 × avg × (1 − ratio)`. Giant gives one value for both wheels; the profiles here put the front at roughly 85–92% of the rear.

### Cross-check against SRAM

The weight scaling was compared with [SRAM/Zipp's tire pressure guide](https://axs.sram.com/guides/tire/pressure) (queried November 2026; road, dry, 28c standard casing, 23 mm hookless rim, 11 kg bike). Both are linear in weight: Giant about 0.25 PSI/kg, SRAM about 0.32 PSI/kg. Front/rear mean, in PSI:

| Rider | This model | SRAM | Difference |
|---:|---:|---:|---:|
| 50 kg | 52.6 | 51.4 | +1.2 |
| 60 kg | 55.1 | 54.6 | +0.5 |
| 78 kg | 59.6 | 60.3 | −0.7 |
| 100 kg | 65.1 | 67.4 | −2.3 |
| 110 kg | 67.6 | 70.6 | −3.0 |
| 130 kg | 72.6 | 76.9 | −4.3 |

The model stays calibrated to Giant; riders above about 100 kg get 2–4 PSI less than SRAM would suggest. SRAM puts the front at about 94% of the rear (48.4/51.6), a slightly smaller gap than the Road Race profile here (92%), which was moved from 47/53 to 48/52 after this comparison. `npm test` checks these points.

### Cross-check against SILCA

[SILCA's calculator](https://silca.cc/pages/pro-tire-pressure-calculator) (queried November 2026; high-performance tubeless casing, moderate group ride, 48/52 road split) takes system weight and *measured* tire width, and aims at the fastest pressure rather than a hookless-safe one. It runs clearly higher than Giant and SRAM. Front/rear mean, in PSI:

| System weight | 30 mm measured, worn pavement |
|---:|---:|
| 61 kg | 66.3 |
| 89 kg | 70.0 |
| 111 kg | 73.0 |
| 141 kg | 77.0 |

At 89 kg: 28 mm 78.0, 30 mm 70.0, 32 mm 63.3, 34 mm 57.3; new pavement 74.0, worn 70.0, poor pavement / chipseal 64.3. For comparison this model gives 61 PSI for the same rider on a 28c tire on a 22.4 mm rim (about 30 mm measured). SILCA's weight slope (about 0.13 PSI/kg) is flatter than Giant's, its surface steps are −4 and −10 PSI, and its front is about 97% of the rear. The rough-surface step here was raised from −4 to −8 PSI after this comparison (SILCA's −10 scaled to this model's lower pressure level); nothing else is fitted to these values.

Rims narrower than 19.4 mm (e.g. the 18 mm DT Swiss PR 1600) are extrapolated beyond Giant's data.

### Gravel, wide road and 650b tires

Giant's calculator covers 25–32c on 700c only. Every other road or gravel size (26c, 29c, 33–55 mm, and all 650b) uses the formula of [SRAM's tire pressure guide](https://axs.sram.com/guides/tire/pressure), read from the page's script on 2026-12-26 (`sramRearPressure()`):

```text
s   = tire width (mm) + 0.4 × (inner rim − SRAM's compatible rim for that width)
psi = 10^8.6847 × (4π² × (D/2 + s/2) × s/2)^−1.3046 × (1 + (2.2 × system kg − 180) × 0.0025) × rim
```

`D` is the bead seat diameter (622 for 700c / 29", 584 for 650b / 27.5"); rim is 1.03 hooked, 0.955 hookless. This is SRAM's rear value for tubeless, standard casing; the average used here is 0.97 of it (SRAM's front is 0.94 of the rear). Tires from the gravel groups of the menu get SRAM's gravel ride style (×0.9); road tires keep the road style (×1). Surface and preference are applied as factors, as in the MTB model, and the floor is 15 PSI instead of 30.

At 89 kg on a 23 mm hookless rim SRAM gives a 60.3 PSI average for 28c (Giant: 61) and 52.5 for 32c (this model: 49.6), so the two agree within about 6% where they meet. `npm test` checks this.

The model lives in `averagePressure()` and `computePressure()` in [`js/model.js`](js/model.js).

## Mountain Bike Model

Choosing an MTB tire (XC, Trail or Enduro) switches to a separate model fitted to [SRAM's tire pressure guide](https://axs.sram.com/guides/tire/pressure) (queried December 2026; MTB Trail and Cross Country ride styles, 29", standard casing, hookless). 54 points (55/78/110 kg rider, 14 kg bike, 2.2/2.4/2.6", 25/30/35 mm rim, two styles) fit within 0.21 PSI:

```text
avg = 23.78 × (system kg / 92)^0.4815 × e^(−0.3484 × (width" − 2.4)) × e^(−0.00937 × (rim mm − 30)) × style × rim × surface
```

| Factor | Value | Source |
|---|---|---|
| XC / Trail / Enduro | 0.857 / 1 / 0.948 | SRAM: XC ride style; Enduro = Trail with reinforced casing |
| Hooked rim | 1.077 | SRAM: same setup on a hooked rim |
| Smooth / mixed / wet / rough | 1 / 0.97 / 0.90 / 0.87 | Wet from SRAM; mixed and rough are the road steps scaled to MTB pressure |
| Ride preference | road offset ÷ 61 PSI, as a share | Scaled from the road model |

The front/rear split is 48.5/51.5 (SRAM gives 48.3–48.6% front). The MTB floor is 15 PSI instead of the road 30 PSI. 27.5" wheels take SRAM's own ratio of the 27.5" to the 29" pressure from the formula above (about +8%); a **mullet** runs 29" front and 27.5" rear. Not modelled: tire inserts and Downhill.

### MTB rims

| Rim | Inner width | Type | Max pressure | Source |
|---|---:|---|---:|---|
| Generic MTB rim | 30 mm | not set | 35 PSI (conservative cap) | — |
| Hope Fortus 23 | 23 mm | Hooked* | 55 PSI‡ | [Fortus 23 data sheet](https://www.hopetech.com/_repository/1/documents/FORTUS_23_PRO54.pdf) |
| Hope Fortus 26 | 26 mm | Hooked* | 55 PSI‡ | [Fortus 26 data sheet](https://www.hopetech.com/_repository/1/documents/FORTUS_26_PRO54.pdf) |
| Hope Fortus 30 / 30 SC | 30 mm | Hooked* | 55 PSI‡ | [Fortus 30 data sheet](https://www.hopetech.com/_repository/1/documents/FORTUS_30_PRO55.pdf) |
| Hope Fortus 35 | 35 mm | Hooked* | 55 PSI‡ | [Fortus 35 data sheet](https://www.hopetech.com/_repository/1/documents/FORTUS_35_PRO54.pdf) |
| DT Swiss E 1900 / EX 1700 (wheels) | 30 mm | Hooked | by tire width† | [Enduro wheels](https://www.dtswiss.com/en/wheels/wheels-mtb/enduro) |
| DT Swiss EXC 1200 / EXC 1500 (wheels), EXC 330 (rim) | 30 mm | Hookless | by tire width† | [Enduro wheels](https://www.dtswiss.com/en/wheels/wheels-mtb/enduro) |
| DT Swiss EX 511 / E 532 / EX 441 / E 593 (rims) | 30 mm | Hooked | by tire width† | [Enduro rims](https://www.dtswiss.com/en/components/rims-mtb/enduro) |
| DT Swiss E 512 / EX 471 (rims) | 25 mm | Hooked | by tire width† | [Enduro rims](https://www.dtswiss.com/en/components/rims-mtb/enduro) |
| DT Swiss 533D (rim) | 22 mm | Hooked | by tire width† | [Enduro rims](https://www.dtswiss.com/en/components/rims-mtb/enduro) |

\* Hope does not state the rim type in text; hooked is read from the bead profile in the data sheet drawing.

‡ Hope's sheets say "55 PSI / 4.1 Bar", which do not match (55 PSI is 3.8 bar, 4.1 bar is 59 PSI); the lower value, 55 PSI, is used.

† DT Swiss tubeless maximum, the same for hooked and hookless: 2.2" 41 PSI (2.8 bar), 2.4" 38 PSI (2.6 bar), 2.5" 35 PSI (2.4 bar), 2.6" 32 PSI (2.2 bar). 2.3" is not listed and uses the 2.4" value. These come from the DT Swiss wheels manual V2024.05; the current manual (V2026.07) gives no figures and says to follow the tire maker's maximum, so always check the tire sidewall too.

### Front and rear tires (MTB)

MTB riders often run a different tire at the back, so in MTB mode a **Rear Tire Model** (and its width) can be set; the default, *Same as front*, uses the front tire. Each wheel is then calculated with its own tire: its SRAM casing factor, its width, and its limit (the lower of the tire's rating and the rim's limit for that width). The limit shown on the card and the chart is the lower of the two wheels'. Road bikes use one tire for both wheels. Saved bikes and settings keep the rear tire.

### Maxxis, Continental and Panaracer tires

All current Maxxis, Continental and Panaracer road, gravel and MTB tires (700c / 29" and 650b / 27.5") are in [`js/tires.js`](js/tires.js), with the maker's maximum pressure for each diameter and width:

- **Maxxis:** [maxxis.com](https://www.maxxis.com/us/) spec tables (29" MTB read 2026-12-13; 27.5" MTB, road and gravel 2026-12-26).
- **Continental:** [continental-tires.com](https://www.continental-tires.com/products/bicycle/) product range tables (2026-12-26). Continental rates hooked (TC / C) and hookless (TSS / SS) rims separately; both are stored, and a rim of unknown type gets the lower one.
- **Panaracer:** [panaracer.com](https://www.panaracer.com/en/) spec tables (2026-12-26). Where Panaracer gives a range (e.g. 30–55 PSI), its top is the maximum.

Where SKUs of one width differ (casing, colour, tubed or tubeless), the lowest maximum is used. The menu offers only the tires made in the chosen wheel size, and the width buttons only the widths made in that size. MTB casings pick the SRAM factor: Maxxis EXO and Continental Trail = standard (×1); EXO+ / DoubleDown / DH, Continental Enduro / Downhill and Panaracer ST = reinforced (×0.948); XC race models (Maxxis XC, Continental Race and XC models, Panaracer Driver Pro and CG XC) use SRAM's XC ride style (×0.857).

Left out:
- 26", 24", 20" and fat sizes, 2.8" and wider, tubulars, road 650c (571 mm) sizes, and city and trekking tires.
- Models whose spec table could not be read or is empty: Maxxis Minion SS, Velocita and Speed Terrane (Ardent Race keeps its 2026-12-13 values), Continental Speed King RaceSport, Panaracer AGXERO Duro.
- Single sizes: Maxxis Ikon 29x2.40 (its page says 25 PSI, which looks like a typo) and Pursuer 30c (130 PSI on an ETRTO 28-622 row that does not fit the other sizes).

The older Panaracer GravelKing Slick TLC 32c of the BMC (75 PSI) stays in the menu; today's GravelKing TLR is made in 30–45 mm at 60 PSI. The effective limit is always the lower of the tire's and the rim's, so a 2.6" tire on a DT Swiss rim is held at DT's 32 PSI.

## Safety Limits

The calculator always applies a safety ceiling:

```js
safeMax = Math.min(rimLimit, tireRatedMax)
```

- **Hookless rims:** 73 PSI (5 bar, ETRTO), set once as `HOOKLESS_MAX_PSI`.
- **Hooked rims:** the wheelset's own `limit` (110 PSI in the current data), so in practice the tire's rated maximum applies.
- **Tire maximum:** from `tireMaxPressure`; a tire missing from that table falls back to 95 PSI (`DEFAULT_TIRE_MAX_PSI`).
- **Width-dependent tire maximum:** the tires in `js/tires.js` (Maxxis, Continental, Panaracer) have their own maximum per diameter and width, which overrides the flat value; for example Continental GP5000 S TR (hooked / hookless): 25c 109 / 73, 28c 95 / 73, 30c and 32c 73 / 65 PSI.
- **Minimum:** no road result goes below 30 PSI; gravel, wide road and MTB results stop at 15 PSI.

If the garage pressure has to be capped, the **Outside goal** shows the pressure that is actually reachable, and the value turns orange on the affected wheel.

Always obey the lower limit between the tire and rim manufacturer specifications.

## Pressure Result Display

The result section is intentionally simple:

- **Front** and **Rear** are shown separately.
- Each wheel shows two main values:
  - **Pump garage**: pressure to set on the pump indoors.
  - **Outside goal**: target/expected pressure outside.
- PSI is shown as the primary value.
- Bar is shown as a smaller secondary value.
- A short temperature-correction note explains the adjustment.
- A value that hit the safety limit is highlighted on that wheel only.
- **Total load**: rider + bike + gear + bottles.
- **Capacity**: the higher of the two outside pressures as a share of the safety limit.

## Chart

A small inline SVG chart (no library) shows how the expected outside pressure changes across outdoor temperatures from −10 to 40 °C, starting from the same garage inflation pressure. A dashed line marks the current outside temperature; touch or hover shows the front/rear values at that temperature.

## iPhone Optimization

The page is optimized for both iPhone 16 Pro Max and iPhone 13 mini:

- `viewport-fit=cover`
- Safe area inset handling for Dynamic Island, notch, and home indicator
- Input font size of 16 px or larger to avoid automatic iOS zoom
- Decimal inputs accept both `,` and `.` (needed for locales like Hungarian, where the iOS numeric keypad only shows a comma)
- Larger touch targets
- Simplified mobile pressure result layout
- Phones: a floating bar shows the front and rear pump values while you change settings (tap it to jump to the result); it hides while the result is on screen
- iPad portrait and wider: settings and result side by side
- Fewer chart ticks on narrow screens
- Chart redraws on resize and orientation changes
- Pinch zoom stays enabled for accessibility

## Technology

- HTML
- CSS
- JavaScript
- Inline SVG chart, no third-party JavaScript
- No build step
- No backend
- No installation required

## Project Structure

This is a modular client-side web application using standard ES Modules. There is no build pipeline or bundler required.

```text
bike-pressure/
├── index.html        # App entry point and semantic UI markup
├── manifest.json     # PWA manifest for iOS/Android standalone installation
├── sw.js             # Service Worker: network-first, cached copy when offline
├── icons/            # App icons; the PNGs are built from icon.svg by tools/build_icons.py
│   ├── icon.svg              # source, rounded corners
│   ├── favicon-32.png        # browser tab, rounded
│   ├── icon-192.png          # "any", rounded on transparent
│   ├── icon-512.png
│   ├── icon-maskable-192.png # "maskable", full square
│   ├── icon-maskable-512.png
│   └── apple-touch-icon.png  # iOS home screen, 180 px full square
├── tools/
│   ├── build_icons.py  # Renders the PNG icons with headless Chrome/Edge (needs Pillow)
│   └── run_tests.py    # Runs all tests and prints only a summary and the failures
├── css/
│   └── style.css     # Mobile-first interface: dark, light in the browser on request, iOS safe areas
├── js/
│   ├── model.js      # Pure pressure model data and calculation logic
│   ├── tires.js      # Maxxis, Continental and Panaracer tires: max PSI by diameter and width
│   ├── chart.js      # Interactive SVG temperature/pressure chart
│   └── app.js        # Form parsing, UI synchronization, and event handlers
├── tests.js          # CLI test suite (Node test runner)
├── tests.html        # In-browser test runner for model and UI integration
├── package.json      # NPM scripts and project metadata
└── README.md         # Project documentation and customization notes
```

### Changing the icon

Edit `icons/icon.svg`, then run `python tools/build_icons.py`. Afterwards raise the `?v=` number on the icon links in `index.html` and `manifest.json`, or Safari keeps showing the old icon.

## iPhone App Installation (PWA)

The calculator can be installed directly as a standalone iPhone app without the App Store:

1. Host the project (e.g. via GitHub Pages, Vercel, Netlify, or local Wi-Fi server).
2. Open the URL in **Safari** on your iPhone.
3. Tap the **Share** button (the square with an arrow pointing up).
4. Scroll down and tap **Add to Home Screen** (*Főképernyőhöz adás*).
5. Tap **Add**.

The app will appear on your home screen with its own icon, launches full screen without Safari navigation bars, and works **100% offline** (even in a garage with no mobile signal).

## Tests

Run everything at once (unit tests, then the browser tests in headless Chrome or Edge over a local server). It prints one line per suite plus any failed checks, and exits with 1 on a failure:

```sh
python tools/run_tests.py
# unit: PASS 18/18
# browser: PASS 92/92
```

### CLI Tests (Node.js)

Run the fast zero-dependency test suite directly:

```sh
npm test
# or
node --test tests.js
```

### Browser Tests

`tests.html` runs checks against the model calculations and verifies the main UI flows (defaults, tire widths, validation, manual ratio, reset, saved settings, and SVG chart). It loads the app with `?store=off` (saving disabled) and `?store=test` (a separate slot), so running it never touches your own saved settings.

Serve the folder locally:

```sh
python -m http.server
# open http://localhost:8000/tests.html
```

`python tools/run_tests.py` runs the same page headless.

## Customization

Bike, wheelset, tire, and pressure-limit data can be edited in [`js/model.js`](js/model.js).

The dropdowns are plain HTML, so a new bike, wheelset, or tire also needs an `<option>` with the same key in the matching `<select>` (`bikeSelect`, `wheelSelect`, `tireType`) in [`index.html`](index.html). Run `npm test` after changing the data.

### Bikes

```js
const bikes = {
  'bmc_ac01': {
    name: 'BMC Alpenchallenge 01 THREE',
    weight: 9.6,
    defaultWheel: 'dtc1800',
    distroProfile: 'fitness',
    defaultTire: 'panaracer_gravelking_slick',
    defaultTireWidth: 32,
    frameSize: 'L',        // shown in the header badge
    tireSetup: 'Tubeless'  // shown in the header badge
  }
};
```

### Wheelsets

```js
const wheelsets = {
  'dtc1800': { type: 'hooked', limit: 110, name: 'Hooked Rim', w: 22 },
  'slr0': { type: 'hookless', limit: HOOKLESS_MAX_PSI, name: 'Hookless', w: 22.4 }
};
```

`w` is the inner rim width in mm, filled into the form when the wheelset is selected.

### Weight Distribution

The front share of front + rear pressure; `0.5` means equal. **Manual Input** in the form overrides it.

```js
const weightDistributionRatios = {
  'road_race': 0.48,
  'fitness': 0.46
};
```

### Tire Maximum Pressures

Tires not in `js/tires.js` have one maximum in `tireMaxPressure`:

```js
const tireMaxPressure = {
  cadex_race: 95,
  giant_gavia_course: 105
};
```

A tire in `js/tires.js` is one row of a brand group: key, name, (for MTB) casing, and its maximum PSI by diameter and width; `[hooked, hookless]` where the maker rates them apart:

```js
['conti_terra_speed', 'Terra Speed ProTection', { 622: { 35: [73, 58], 40: [73, 51], 45: [66, 44] }, 584: { 35: [73, 58], 40: [73, 51] } }]
```

### Tire Widths

Other tire models made only in certain widths are listed in `tireWidths`; the width buttons then offer only those. Road models not listed allow 25–32c, on 700c only. The tires in `js/tires.js` offer the widths of their table.

```js
const tireWidths = {
  cadex_race: [28, 30],
  cadex_classics: [28, 30]
};
```

## Known Limitations

- The model is calibrated on Giant's calculator, which covers hookless road wheels only. Hooked rims use the same curve.
- Giant also gives a hookless **minimum** pressure (50 PSI for 28c, 70 PSI for 23/25c). The calculator does not enforce it yet; it only applies the general 30 PSI floor.
- Width- and rim-specific tire maximums are stored for Maxxis, Continental and Panaracer; other models use a single per-model maximum.
- The generic MTB tires have no stored maximum; the rim limit applies. Inserts and Downhill are not modelled.
- Gravel and wide road sizes follow SRAM's formula, not a fit to its tables; Giant's 25–32c model and SRAM differ by up to about 6% where they meet.

## Important Note

This calculator provides an estimate. It does not replace official safety instructions from tire and rim manufacturers.

Always check the official maximum pressure for both the tire and the rim. Use the lower of the two. For hookless systems, also confirm that the tire is approved for hookless use.

## Background / References

- WebKit: `viewport-fit=cover` and safe area inset handling for modern iPhone displays.
- Apple Safari Web Content Guide: viewport configuration for iOS Safari.
- OpenStax College Physics: ideal gas law and pressure-temperature relationship examples.
- Arden tire pressure calculator explanation: gauge pressure to absolute pressure conversion using an atmospheric pressure offset.
- [Giant tire pressure calculator](https://www.giant-bicycles.com/global/tire-pressure): calibration data for the pressure model and hookless minimum/maximum guidance.
- [CADEX Race GC tire](https://www.cadex-cycling.com/hu/cadex-race-gc-tire): 700×28, 95 PSI / 6.6 bar maximum.
- SRAM/Zipp tire pressure guidance: common inputs for modern bicycle tire pressure calculators, including rider/bike/gear weight, tire width, rim type, and inner rim width.
