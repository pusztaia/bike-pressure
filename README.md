# Bicycle Tire Pressure Calculator

**How much should I pump the tires in the garage, so that the pressure is right outside at the riding temperature?**

A phone-first web app for road, gravel and mountain bikes. It works offline and can be installed on the iPhone home screen.

<p>
  <img src="docs/calculator.png" width="260" alt="Calculator: bike type switch, bike picker and settings">
  <img src="docs/result.png" width="260" alt="Result: pump value and outside goal for each wheel, with the chart">
  <img src="docs/mtb.png" width="260" alt="MTB: Hope Fortus wheels, 29 inch, Maxxis Minion DHF front tire">
</p>

## How to use

1. Choose the type: **Road**, **Gravel** or **MTB**.
2. Choose the bike under **Select Bike**. It fills in the weight, the wheelset, the rim width and the tires.
3. Check the wheel size, the tire and its width. Only the tires made in that size can be chosen, and only the widths each tire is made in.
4. Enter your weight, your gear, your bottles, the outside temperature and the garage temperature.
5. Pump to the **Pump garage** value. **Outside goal** is the pressure you will have outside.

Results update on every change. Your settings are saved in this browser, and **Reset** brings back the defaults (with **Undo**). On a phone, a bar at the bottom always shows the pump values.

<p>
  <img src="docs/bike-sheet.png" width="260" alt="Bike picker sheet with the bikes of the current type">
  <img src="docs/garage.png" width="260" alt="Garage with every bike as a card">
</p>

## Your own bikes

- **Save as bike** stores the bike fields of the form under a name. The same name overwrites that bike.
- The **Garage** shows every bike as a card. Tap a built-in bike to make your own copy, or tap your bike to edit, rename or delete it.
- Your bikes are listed first in **Select Bike**. Picking one of another type switches the type.
- Everything is stored in this browser only (localStorage). Nothing is sent anywhere.

## How it calculates

The pump shows gauge pressure, but the gas law works with absolute pressure:

```js
garagePSI = (outsidePSI + 14.7) * (garageKelvin / outsideKelvin) - 14.7
```

The outside pressure comes from one of three models, chosen per wheel:

| Tires | Model |
|---|---|
| Road 25–32c on 700c | Fitted to [Giant's calculator](https://www.giant-bicycles.com/global/tire-pressure), within about ±2 PSI |
| Other road and gravel sizes, all 650b | [SRAM's tire pressure formula](https://axs.sram.com/guides/tire/pressure); gravel tires × 0.9 |
| MTB (XC, Trail, Enduro casings) | Fitted to SRAM's MTB guide, within 0.21 PSI; 27.5" and mullet supported |

The models take into account:
- total weight (rider, bike, gear and bottles);
- the front/rear weight split;
- tire width and casing;
- the inner rim width, and whether the rim is hooked or hookless;
- the surface and your comfort/speed preference.

On MTB, the rear tire can differ from the front one.

## Safety limits

Each wheel is held to the lower of the **tire's** and the **rim's** maximum:

| Limit | Value |
|---|---|
| Hookless rims | 73 PSI (5 bar, ETRTO) |
| Tire maximum (Maxxis, Continental, Panaracer) | per wheel size and width, and per hooked or hookless rim where the maker gives both |
| DT Swiss MTB rims | per tire width: 2.2" 41, 2.4" 38, 2.5" 35, 2.6" 32 PSI |
| Lowest result | 30 PSI on road; 15 PSI on gravel, wide road and MTB |

When a limit cuts the value, the wheel turns orange and a note says so.

This is an estimate. Always check the maximum printed on the tire and the rim, and use the lower one. On hookless rims use only tires approved for hookless.

## Bikes and tires

- **Built-in bikes:**
  - Giant TCR Adv 0 Di2 2025, BMC Alpenchallenge 01 THREE, Giant TCR Advanced 2022 (road);
  - a generic gravel bike;
  - Giant Trance X 29", Giant Talon XC 29" and a generic MTB.

  Giant publishes no MTB weights; 14 kg is a placeholder, so enter your own.
- **Tires:** every current Maxxis, Continental and Panaracer road, gravel and MTB tire in 700c / 29" and 650b / 27.5", with the maker's maximum, in [`js/tires.js`](js/tires.js). There are also CADEX, Giant, Schwalbe, Pirelli, Vittoria, Michelin and Goodyear road tires, and three generic MTB tires.
- **Wheels:** Giant/CADEX, DT Swiss, Hope Fortus and generic rims, in [`js/model.js`](js/model.js).

## Install on iPhone

1. Open the app's address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.

It starts full screen with its own icon and works without a connection. The top-left icon reloads the newest version.

<img src="docs/ipad.png" width="800" alt="iPad: settings and result side by side">

## For developers

Plain HTML, CSS and JavaScript modules: no build step, no backend, no third-party JavaScript.

```text
index.html          the page
css/style.css       dark theme (light in the browser on request), phone first
js/model.js         data and the pressure models (no DOM)
js/tires.js         the tire catalog
js/chart.js         the SVG temperature chart
js/app.js           the UI
sw.js               service worker: network first, cache when offline
icons/              app icons, built from icon.svg by tools/build_icons.py
docs/               README screenshots, made by tools/screenshots.py
```

Run it locally:

```powershell
python -m http.server
```

Then open <http://localhost:8000>.

Run all tests (Node, then headless Chrome or Edge):

```powershell
python tools/run_tests.py
```

It prints `unit: PASS 18/18` and `browser: PASS 92/92`. The browser tests use `?store=off` and `?store=test`, so they never touch your saved settings.

A new bike, wheel or hand-listed tire needs its data in `js/model.js` and an `<option>` with the same key in `index.html`. A Maxxis, Continental or Panaracer tire needs one row in `js/tires.js`.
