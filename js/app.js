// UI: reads the form, renders results and the chart.

import {
    bikes,
    wheelsets,
    tireWidths,
    ROAD_WIDTHS,
    weightDistributionRatios,
    HOOKLESS_MAX_PSI,
    PSI_PER_BAR,
    clamp,
    computePressure,
    mtbStyleFactor
} from './model.js';

import { initChart, updateChart } from './chart.js';

// Settings are kept in this browser only (localStorage). `?store=off` turns
// saving off and `?store=<name>` uses a separate slot; tests.html uses both.
const storeParam = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('store') : null;
const SETTINGS_ENABLED = storeParam !== 'off';
const SETTINGS_KEY = 'bike-pressure-settings-v1' + (storeParam && SETTINGS_ENABLED ? ':' + storeParam : '');
const BIKES_KEY = SETTINGS_KEY.replace('settings', 'bikes');

// Restored in this order: a bike sets its wheel, tire and weight defaults,
// a wheel sets its rim width, and a tire limits the widths on offer.
const SAVED_SELECTS = ['bikeSelect', 'wheelSelect', 'tireType', 'tireWidth', 'rearTireType', 'rearTireWidth', 'weightDistroProfile'];
const SAVED_INPUTS = ['bikeWeight', 'rimWidth', 'customFRatio', 'riderWeight', 'gearWeight', 'bottleCount', 'bottleWeight', 'surfaceSlider', 'ridePreference', 'ambientTemp', 'inflationTemp'];

// Storage can be unavailable (private mode, blocked site data); the app must work without it.
function readSettings() {
    const settings = {};
    SAVED_SELECTS.concat(SAVED_INPUTS).forEach(id => {
        const el = document.getElementById(id);
        if (el) settings[id] = el.value;
    });
    return settings;
}

export function saveSettings() {
    if (!SETTINGS_ENABLED) return;
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(readSettings()));
    } catch { /* not saved */ }
}

export function clearSettings() {
    try {
        localStorage.removeItem(SETTINGS_KEY);
    } catch { /* nothing to clear */ }
}

function loadSettings() {
    if (!SETTINGS_ENABLED) return null;
    try {
        const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY));
        return settings && typeof settings === 'object' ? settings : null;
    } catch {
        return null;
    }
}

// Applies saved settings on top of the defaults. Returns true if any were found.
export function restoreSettings(settings = loadSettings()) {
    if (!settings) return false;

    // A saved choice that no longer exists (removed bike or tire) keeps the default.
    const restoreSelect = id => {
        const el = document.getElementById(id);
        const option = Array.from(el?.options ?? []).find(o => o.value === settings[id]);
        if (!option || option.disabled) return false;
        el.value = settings[id];
        return true;
    };

    if (settings.bikeSelect in bikes || settings.bikeSelect in myBikes) setBikeKind(bikeKindOf(settings.bikeSelect));
    if (restoreSelect('bikeSelect')) updateBike();
    if (restoreSelect('wheelSelect')) updateWheel();
    if (restoreSelect('tireType')) updateTireWidths();
    restoreSelect('tireWidth');
    if (restoreSelect('rearTireType')) updateRearTire();
    restoreSelect('rearTireWidth');
    restoreSelect('weightDistroProfile');
    SAVED_INPUTS.forEach(id => {
        const el = document.getElementById(id);
        if (el && typeof settings[id] === 'string') el.value = settings[id];
    });
    updateWeightDistro();
    return true;
}

// iOS keyboards in comma-decimal locales (e.g. Hungarian) only offer ",".
// Accept both separators when reading decimal input fields.
export function toFloat(value) {
    return parseFloat(String(value).replace(',', '.'));
}

// Reads a numeric field, clamped to its min/max attributes (type="text"
// ignores them natively). Empty/invalid input falls back to the field's
// HTML default. Out-of-range or invalid values are highlighted.
export function readNumber(id) {
    const el = document.getElementById(id);
    if (!el) return 0;
    const fallback = toFloat(el.defaultValue);
    const raw = toFloat(el.value);
    const min = el.hasAttribute('min') ? Number(el.min) : -Infinity;
    const max = el.hasAttribute('max') ? Number(el.max) : Infinity;
    const valid = Number.isFinite(raw) && raw >= min && raw <= max;
    const invalid = el.value.trim() !== '' && !valid;
    const used = Number.isFinite(raw) ? clamp(raw, min, max) : fallback;
    el.classList.toggle('input-invalid', invalid);
    const reason = !Number.isFinite(raw) ? 'Not a number' : raw > max ? `Max ${max}` : `Min ${min}`;
    setHint(el, invalid ? `${reason} — using ${used}` : '');
    return used;
}

// Says under the field which value is used instead of an invalid entry.
function setHint(el, text) {
    let hint = document.getElementById(el.id + 'Hint');
    if (!text) {
        hint?.remove();
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
        return;
    }
    if (!hint) {
        hint = document.createElement('div');
        hint.id = el.id + 'Hint';
        hint.className = 'input-hint';
        el.after(hint);
    }
    hint.textContent = text;
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', hint.id);
}

export function readFrontRatio() {
    const profile = document.getElementById('weightDistroProfile').value;
    return profile === 'manual' ? readNumber('customFRatio') / 100 : weightDistributionRatios[profile];
}

export function readInputs() {
    return {
        riderWeight: readNumber('riderWeight'),
        bikeWeight: readNumber('bikeWeight'),
        gearWeight: readNumber('gearWeight'),
        bottleCount: readNumber('bottleCount'),
        bottleWeight: readNumber('bottleWeight'),
        outsideTemp: readNumber('ambientTemp'),
        garageTemp: readNumber('inflationTemp'),
        tireType: document.getElementById('tireType').value,
        tireWidth: parseFloat(document.getElementById('tireWidth').value),
        rearTireType: document.getElementById('rearTireType').value,
        rearTireWidth: parseFloat(document.getElementById('rearTireWidth').value),
        wheel: document.getElementById('wheelSelect').value,
        rimWidth: readNumber('rimWidth'),
        surface: parseInt(document.getElementById('surfaceSlider').value),
        preference: parseFloat(document.getElementById('ridePreference').value),
        frontRatio: readFrontRatio()
    };
}

export function updateWeightDistro() {
    const manual = document.getElementById('weightDistroProfile').value === 'manual';
    document.getElementById('customFRatioWrapper').style.display = manual ? 'block' : 'none';
    calculatePressure();
}

// Bikes saved by the user, in the same shape as the built-in `bikes`, plus the
// rim width and manual front ratio. Kept in memory when storage is unavailable.
let myBikes = loadMyBikes();

// The stored list wins, so saves and deletes from other windows count; `fallback`
// is used when storage is off, empty or unreadable.
function loadMyBikes(fallback = {}) {
    if (!SETTINGS_ENABLED) return fallback;
    try {
        const saved = JSON.parse(localStorage.getItem(BIKES_KEY));
        if (saved === null) return fallback;
        // Skip entries that are not bikes (edited or damaged storage).
        return Object.fromEntries(Object.entries(saved).filter(([, bike]) => typeof bike?.name === 'string'));
    } catch {
        return fallback;
    }
}

function storeMyBikes() {
    if (!SETTINGS_ENABLED) return;
    try {
        localStorage.setItem(BIKES_KEY, JSON.stringify(myBikes));
    } catch { /* kept for this visit only */ }
}

// Lists the saved bikes under "My bikes" in the bike menu.
function renderMyBikes() {
    const select = document.getElementById('bikeSelect');
    select.querySelector('optgroup.my-bikes')?.remove();
    const entries = Object.entries(myBikes).sort(([, a], [, b]) => a.name.localeCompare(b.name));
    if (entries.length) {
        const group = document.createElement('optgroup');
        group.label = 'My bikes';
        group.className = 'my-bikes';
        entries.forEach(([id, bike]) => group.append(new Option(bike.name, id)));
        select.append(group);
    }
    document.getElementById('deleteBikeButton').hidden = !(select.value in myBikes);
}

function toggleSaveBike(open = document.getElementById('saveBikeRow').hidden) {
    const row = document.getElementById('saveBikeRow');
    row.hidden = !open;
    document.getElementById('saveBikeButton').setAttribute('aria-expanded', String(open));
    if (open) {
        const current = myBikes[document.getElementById('bikeSelect').value];
        const name = document.getElementById('bikeName');
        name.value = current?.name ?? '';
        name.focus();
    }
}

// Saves the bike fields of the form; the same name overwrites that bike.
export function saveMyBike() {
    const name = document.getElementById('bikeName').value.trim();
    if (!name) {
        document.getElementById('bikeName').focus();
        return;
    }
    // Another window (e.g. the installed app and a browser tab) may have changed the bikes since this one loaded.
    myBikes = loadMyBikes(myBikes);
    const value = id => document.getElementById(id).value;
    const id = Object.keys(myBikes).find(key => myBikes[key].name === name) ?? 'my_' + Date.now().toString(36);
    myBikes[id] = {
        name,
        weight: readNumber('bikeWeight'),
        defaultWheel: value('wheelSelect'),
        rimWidth: readNumber('rimWidth'),
        distroProfile: value('weightDistroProfile'),
        customFRatio: readNumber('customFRatio'),
        defaultTire: value('tireType'),
        defaultTireWidth: parseFloat(value('tireWidth')),
        defaultRearTire: value('rearTireType'),
        defaultRearTireWidth: parseFloat(value('rearTireWidth')),
        frameSize: '',
        tireSetup: 'Tubeless'
    };
    storeMyBikes();
    renderMyBikes();
    setBikeKind(bikeKindOf(id));
    document.getElementById('bikeSelect').value = id;
    toggleSaveBike(false);
    updateBike();
    saveSettings();
}

export function deleteMyBike() {
    const select = document.getElementById('bikeSelect');
    const bike = myBikes[select.value];
    if (!bike || !confirm(`Delete "${bike.name}"?`)) return;
    myBikes = loadMyBikes(myBikes);
    delete myBikes[select.value];
    storeMyBikes();
    select.value = 'tcr2025';
    renderMyBikes();
    setBikeKind(bikeKindOf(select.value));
    updateBike();
    saveSettings();
}

// Bike type (Road / MTB): the bike, wheel and tire menus show only that type.
const isMtbTire = tire => tire in mtbStyleFactor;
const bikeKindOf = key => (isMtbTire((bikes[key] ?? myBikes[key])?.defaultTire) ? 'mtb' : 'road');

export function setBikeKind(kind) {
    const show = (option, isMtb) => {
        const ok = (kind === 'mtb') === isMtb;
        option.hidden = !ok;
        option.disabled = !ok;
    };
    const bikeSelect = document.getElementById('bikeSelect');
    Array.from(bikeSelect.options).forEach(o => show(o, bikeKindOf(o.value) === 'mtb'));
    Array.from(document.getElementById('wheelSelect').options).forEach(o => show(o, !!wheelsets[o.value]?.mtb));
    Array.from(document.getElementById('tireType').options).forEach(o => show(o, isMtbTire(o.value)));
    document.querySelectorAll('#bikeSelect optgroup, #wheelSelect optgroup, #tireType optgroup').forEach(group => {
        group.hidden = !Array.from(group.children).some(o => !o.hidden);
    });
    // A separate rear tire is offered on MTB only.
    document.getElementById('rearTireRow').hidden = kind !== 'mtb';
    document.getElementById('tireTypeLabel').textContent = kind === 'mtb' ? 'Front Tire Model' : 'Tire Model';
    if (kind !== 'mtb') document.getElementById('rearTireType').value = '';
    updateRearTire();

    const label = kind === 'mtb' ? 'MTB' : 'Road';
    document.getElementById('kindLabel').textContent = label;
    document.getElementById('kindButton').setAttribute('aria-label', 'Bike type: ' + label);
    document.querySelectorAll('#kindMenu [data-kind]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));

    // The selected bike is of the other type: switch to the first bike of this type.
    if (bikeSelect.selectedOptions[0]?.disabled) {
        bikeSelect.value = Array.from(bikeSelect.options).find(o => !o.disabled).value;
        updateBike();
    }
}

function toggleKindMenu(open = document.getElementById('kindMenu').hidden) {
    document.getElementById('kindMenu').hidden = !open;
    document.getElementById('kindButton').setAttribute('aria-expanded', String(open));
}

export function updateBike() {
    const bikeKey = document.getElementById('bikeSelect').value;
    const bikeData = bikes[bikeKey] ?? myBikes[bikeKey];
    document.getElementById('deleteBikeButton').hidden = !(bikeKey in myBikes);
    if (!bikeData) return;
    document.getElementById('bikeWeight').value = bikeData.weight;
    document.getElementById('bikeTitle').textContent = bikeData.name;
    document.getElementById('frameBadge').textContent = 'Size ' + bikeData.frameSize;
    document.getElementById('frameBadge').hidden = !bikeData.frameSize;
    document.getElementById('setupBadge').textContent = bikeData.tireSetup;
    document.getElementById('wheelSelect').value = bikeData.defaultWheel;
    document.getElementById('weightDistroProfile').value = bikeData.distroProfile;
    document.getElementById('tireType').value = bikeData.defaultTire;
    document.getElementById('tireWidth').value = String(bikeData.defaultTireWidth);
    updateTireWidths();
    document.getElementById('rearTireType').value = bikeData.defaultRearTire ?? '';
    document.getElementById('rearTireWidth').value = String(bikeData.defaultRearTireWidth ?? '');
    updateRearTire();
    updateWheel();
    // A saved bike keeps its own rim width and front ratio over the wheel's defaults.
    if (bikeData.rimWidth) document.getElementById('rimWidth').value = bikeData.rimWidth;
    if (bikeData.customFRatio) document.getElementById('customFRatio').value = bikeData.customFRatio;
}

// Only offer the widths the selected tire model is made in.
export function updateTireWidths(tireId = 'tireType', widthId = 'tireWidth') {
    const allowed = tireWidths[document.getElementById(tireId).value] ?? ROAD_WIDTHS;
    const widthSelect = document.getElementById(widthId);
    Array.from(widthSelect.options).forEach(option => {
        const ok = allowed.includes(Number(option.value));
        option.disabled = !ok;
        option.hidden = !ok;
    });
    if (widthSelect.selectedOptions[0]?.disabled) {
        widthSelect.value = String([28, 2.4].find(w => allowed.includes(w)) ?? allowed[0]);
    }
}

// The rear width is asked only when the rear tire is not "Same as front".
function updateRearTire() {
    const separate = document.getElementById('rearTireType').value !== '';
    document.getElementById('rearWidthRow').hidden = !separate;
    if (separate) updateTireWidths('rearTireType', 'rearTireWidth');
}

export function updateWheel() {
    const wheelKey = document.getElementById('wheelSelect').value;
    const wData = wheelsets[wheelKey];
    if (!wData) return;
    const badge = document.getElementById('rimBadge');
    const box = document.getElementById('safetyBox');
    const header = document.getElementById('warningHeader');
    const list = document.getElementById('warningList');

    document.getElementById('rimWidth').value = wData.w;

    if (wData.mtb) {
        badge.textContent = { hookless: 'MTB Hookless', hooked: 'MTB Hooked' }[wData.type] ?? 'MTB Rim';
        badge.className = 'badge safe-tech';
        document.getElementById('safetyLabelVal').style.color = "var(--ok)";
        box.className = "warning-box safe-mode";
        header.textContent = 'MTB Tubeless Protocols';
        const rimMax = wData.limitByWidth
            ? `${Object.entries(wData.limitByWidth).map(([w, psi]) => `${w}": ${psi}`).join(', ')} PSI by tire width (tubeless)`
            : `${wData.limit} PSI (${(wData.limit / PSI_PER_BAR).toFixed(1)} bar)`;
        list.innerHTML = `<li><strong>Rim max:</strong> ${rimMax}. Also check the maximum printed on the tire.</li><li><strong>Inserts:</strong> not modelled; start from this value and adjust.</li>`;
    } else if (wData.type === 'hookless') {
        badge.textContent = 'Hookless';
        badge.className = 'badge danger-tech';
        document.getElementById('safetyLabelVal').style.color = "var(--danger)";
        box.className = "warning-box";
        header.textContent = 'Safety Protocols (Strict)';
        list.innerHTML = `<li><strong>ETRTO:</strong> Never exceed ${wData.limit} PSI (${(wData.limit / PSI_PER_BAR).toFixed(1)} bar) on hookless rims.</li><li><strong>Check:</strong> Ensure tire is "Hookless Certified".</li>`;
    } else {
        badge.textContent = 'Hooked Rim';
        badge.className = 'badge safe-tech';
        document.getElementById('safetyLabelVal').style.color = "var(--ok)";
        box.className = "warning-box safe-mode";
        header.textContent = 'Tubeless Protocols';
        list.innerHTML = `<li><strong>Hooked Rim:</strong> ${HOOKLESS_MAX_PSI} PSI hookless limit does NOT apply here.</li><li><strong>Tubeless:</strong> Lower pressure is still recommended.</li>`;
    }
    updateWeightDistro();
}

let calcFrame = null;
export function calculatePressure() {
    if (calcFrame) cancelAnimationFrame(calcFrame);
    calcFrame = requestAnimationFrame(runPressureCalculation);
}

export function runPressureCalculation() {
    const input = readInputs();
    const result = computePressure(input);
    const round1 = value => Math.round(value * 10) / 10;
    const formatSigned = value => (value > 0 ? '+' : '') + value.toFixed(1);
    const deltas = {};

    [['Front', result.front], ['Rear', result.rear]].forEach(([side, wheel]) => {
        const outside = round1(wheel.outside);
        const garage = round1(wheel.garage);
        const outsideElem = document.getElementById(side.toLowerCase() + 'PSI');
        outsideElem.textContent = outside.toFixed(1);
        outsideElem.classList.toggle('limit-warning', wheel.hitLimit);
        document.getElementById(side.toLowerCase() + 'Bar').textContent = 'PSI / ' + (outside / PSI_PER_BAR).toFixed(2) + ' bar';
        document.getElementById('inflation' + side + 'PSI').textContent = garage.toFixed(1);
        document.getElementById('inflation' + side + 'Bar').textContent = 'PSI / ' + (garage / PSI_PER_BAR).toFixed(2) + ' bar';
        document.getElementById('sticky' + side).textContent = garage.toFixed(1);
        deltas[side] = garage - outside;
    });

    document.getElementById('temperatureDeltaNote').innerHTML = '<strong>Garage</strong>: this is what the pump should show. <strong>Outside goal</strong>: this is the expected outdoor pressure. Temperature correction: front ' + formatSigned(deltas.Front) + ' PSI, rear ' + formatSigned(deltas.Rear) + ' PSI.';
    // Some tires are rated below the rim's hookless limit (e.g. GP5000 S TR 30c: 65 PSI).
    // On hooked rims the tire's own rating is normally the effective ceiling.
    const wheelData = wheelsets[input.wheel];
    if (wheelData) {
        const limitName = result.safeMax < result.rimMax
            ? 'Tire Max Limit'
            : wheelData.type === 'hookless' && !wheelData.mtb ? 'Hookless Limit' : 'Rim Max Limit';
        document.getElementById('safetyLabelVal').textContent = `MAX ${result.safeMax} PSI`;
        document.getElementById('safetyLabelName').textContent = limitName;

        const note = document.getElementById('limitNote');
        const capped = result.front.hitLimit || result.rear.hitLimit;
        const text = capped ? `Capped at the ${limitName} (${result.safeMax} PSI): this setup calls for more. Pump no higher than shown; a wider tire needs less pressure.` : '';
        note.hidden = !capped;
        // Rewriting the same text would make screen readers announce it again.
        if (note.textContent !== text) note.textContent = text;
    }
    document.getElementById('totalWeight').textContent = result.totalWeight.toFixed(1) + ' kg';
    const util = Math.round((Math.max(result.front.outside, result.rear.outside) / result.safeMax) * 100);
    document.getElementById('utilization').textContent = util + '%';
    document.getElementById('utilizationLimit').textContent = `${result.safeMax} PSI limit`;
    const meter = document.querySelector('.meter-fill');
    if (meter) {
        meter.style.setProperty('--util', util);
        meter.classList.toggle('high', util >= 85 && util < 100);
        meter.classList.toggle('over', util >= 100);
    }

    updateChart(result.front.garage, result.rear.garage, input.garageTemp, input.outsideTemp, result.safeMax);
}

let undoSettings = null;
let undoTimer = null;

function hideUndo() {
    clearTimeout(undoTimer);
    undoSettings = null;
    const note = document.getElementById('resetNote');
    if (note) note.hidden = true;
}

// Brings back the values from before the last reset.
export function undoReset() {
    if (!undoSettings) return;
    restoreSettings(undoSettings);
    saveSettings();
    hideUndo();
}

// Restores every field to its HTML default, then reapplies the default bike.
// The previous values can be brought back with Undo for a few seconds.
export function resetForm() {
    const previous = readSettings();
    document.querySelectorAll('.container input').forEach(el => {
        el.value = el.defaultValue;
        el.classList.remove('input-invalid');
    });
    document.getElementById('bikeSelect').value = 'tcr2025';
    setBikeKind('road');
    updateBike();
    clearSettings();

    const note = document.getElementById('resetNote');
    if (note) {
        hideUndo();
        undoSettings = previous;
        note.hidden = false;
        undoTimer = setTimeout(hideUndo, 8000);
    }
}

export function initApp() {
    document.getElementById('tireType')?.addEventListener('change', () => updateTireWidths(), { passive: true });
    document.getElementById('rearTireType')?.addEventListener('change', updateRearTire, { passive: true });

    const inputs = ['riderWeight', 'bikeWeight', 'gearWeight', 'bottleCount', 'bottleWeight', 'surfaceSlider', 'ridePreference', 'ambientTemp', 'inflationTemp', 'tireType', 'tireWidth', 'rearTireType', 'rearTireWidth', 'rimWidth', 'customFRatio'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', calculatePressure, { passive: true });
            el.addEventListener('change', calculatePressure, { passive: true });
        }
    });

    document.getElementById('bikeSelect')?.addEventListener('change', updateBike);
    document.getElementById('wheelSelect')?.addEventListener('change', updateWheel);
    document.getElementById('weightDistroProfile')?.addEventListener('change', updateWeightDistro);
    // The top-left icon reloads the app. Settings are already saved; the service
    // worker is asked for a fresh copy first, and offline the cached app loads.
    document.getElementById('reloadButton')?.addEventListener('click', async () => {
        try {
            await (await navigator.serviceWorker?.getRegistration())?.update();
        } catch { /* offline: reload from the cache */ }
        location.reload();
    });
    document.getElementById('resetButton')?.addEventListener('click', resetForm);
    document.getElementById('saveBikeButton')?.addEventListener('click', () => toggleSaveBike());
    document.getElementById('saveBikeConfirm')?.addEventListener('click', saveMyBike);
    document.getElementById('bikeName')?.addEventListener('keydown', event => {
        if (event.key === 'Enter') saveMyBike();
        if (event.key === 'Escape') toggleSaveBike(false);
    });
    document.getElementById('deleteBikeButton')?.addEventListener('click', deleteMyBike);
    document.getElementById('kindButton')?.addEventListener('click', () => toggleKindMenu());
    document.querySelectorAll('#kindMenu [data-kind]').forEach(button => button.addEventListener('click', () => {
        setBikeKind(button.dataset.kind);
        toggleKindMenu(false);
        saveSettings();
        document.getElementById('kindButton').focus();
    }));
    // Close the menu on a tap outside it or on Escape.
    document.addEventListener('click', event => {
        if (!event.target.closest('.kind-picker')) toggleKindMenu(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !document.getElementById('kindMenu').hidden) {
            toggleKindMenu(false);
            document.getElementById('kindButton').focus();
        }
    });
    document.getElementById('undoReset')?.addEventListener('click', undoReset);

    // Normalize "," to "." in the field itself once the user leaves it.
    document.querySelectorAll('input[inputmode="decimal"]').forEach(el => {
        el.addEventListener('blur', () => {
            if (el.value.includes(',')) el.value = el.value.replace(',', '.');
        });
    });

    // Show the pump summary bar only while the main result is scrolled out of view.
    const summary = document.getElementById('stickySummary');
    const mainResult = document.querySelector('.simple-pressure-result');
    if (summary && mainResult && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => { summary.hidden = entry.isIntersecting; }).observe(mainResult);
    }

    // The rear tire menus offer the MTB tires and widths of the front menus.
    const rearTire = document.getElementById('rearTireType');
    document.querySelectorAll('#tireType optgroup').forEach(group => {
        if (Array.from(group.children).every(o => isMtbTire(o.value))) rearTire.append(group.cloneNode(true));
    });
    document.querySelectorAll('#tireWidth option').forEach(o => {
        if (Number(o.value) < 10) document.getElementById('rearTireWidth').append(o.cloneNode(true));
    });

    renderMyBikes();
    initChart();
    updateBike();
    setBikeKind('road');
    restoreSettings();

    // Save after every user change; listeners above have already updated dependent fields.
    document.addEventListener('input', saveSettings, { passive: true });
    document.addEventListener('change', saveSettings, { passive: true });
    // Undo would overwrite edits made after the reset, so offer it only until the next edit.
    document.addEventListener('input', hideUndo, { passive: true });

    // Register service worker for offline use
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
}

// Expose on window for tests / backwards compatibility
if (typeof window !== 'undefined') {
    window.runPressureCalculation = runPressureCalculation;
    window.calculatePressure = calculatePressure;
    window.updateBike = updateBike;
    window.updateWheel = updateWheel;
    window.resetForm = resetForm;
    window.restoreSettings = restoreSettings;
}

// Auto-run if loaded in document
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp);
    } else {
        initApp();
    }
}
