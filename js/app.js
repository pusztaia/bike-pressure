// UI: reads the form, renders results and the chart.

import {
    bikes,
    wheelsets,
    tireWidths,
    tireWidthsFor,
    wheelDiameters,
    ROAD_WIDTHS,
    weightDistributionRatios,
    HOOKLESS_MAX_PSI,
    PSI_PER_BAR,
    clamp,
    computePressure,
    mtbStyleFactor
} from './model.js';
import { TIRE_GROUPS } from './tires.js';

import { initChart, updateChart } from './chart.js';

// Settings are kept in this browser only (localStorage). `?store=off` turns
// saving off and `?store=<name>` uses a separate slot; tests.html uses both.
const storeParam = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('store') : null;
const SETTINGS_ENABLED = storeParam !== 'off';
const SETTINGS_KEY = 'bike-pressure-settings-v1' + (storeParam && SETTINGS_ENABLED ? ':' + storeParam : '');
const BIKES_KEY = SETTINGS_KEY.replace('settings', 'bikes');

// Restored in this order: a bike sets its wheel, tire and weight defaults,
// a wheel sets its rim width, and a tire limits the widths on offer.
const SAVED_SELECTS = ['bikeSelect', 'wheelSize', 'wheelSelect', 'tireType', 'tireWidth', 'rearTireType', 'rearTireWidth', 'weightDistroProfile'];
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
    if (restoreSelect('wheelSize')) fitTires(calcKind(), CALC_SIZE_FIELDS);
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
        wheelSize: document.getElementById('wheelSize').value,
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

const $g = id => document.getElementById(id);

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
    const current = select.value;
    select.querySelector('optgroup.my-bikes')?.remove();
    const entries = Object.entries(myBikes).sort(([, a], [, b]) => a.name.localeCompare(b.name));
    if (entries.length) {
        const group = document.createElement('optgroup');
        group.label = 'My bikes';
        group.className = 'my-bikes';
        entries.forEach(([id, bike]) => group.append(new Option(bike.name, id)));
        // Own bikes come first, also when switching type (the first bike of the type is picked).
        select.prepend(group);
    }
    if (current in bikes || current in myBikes) select.value = current;
    // The new options must follow the type in use too (the selected bike is always of that type).
    showKind(select, bikeKindOf(select.value), key => bikeKindOf(key) === 'mtb');
    document.getElementById('deleteBikeButton').hidden = !(select.value in myBikes);
}

// A saved bike from form fields, listed in this order: weight, wheel, rim width,
// weight split, front ratio, tire, width, rear tire, rear width. Used by
// "Save as bike" (calculator fields) and the Garage editor (its own fields).
const CALC_BIKE_FIELDS = ['bikeWeight', 'wheelSelect', 'rimWidth', 'weightDistroProfile', 'customFRatio', 'tireType', 'tireWidth', 'rearTireType', 'rearTireWidth', 'wheelSize'];
const GARAGE_BIKE_FIELDS = ['gWeight', 'gWheel', 'gRim', 'gDistro', 'gRatio', 'gTire', 'gTireWidth', 'gRearTire', 'gRearWidth', 'gWheelSize'];

function readBike(name, [weight, wheel, rim, distro, ratio, tire, width, rearTire, rearWidth, size]) {
    const rear = $g(rearTire).value;
    return {
        name,
        weight: readNumber(weight),
        defaultWheel: $g(wheel).value,
        wheelSize: $g(size).value,
        rimWidth: readNumber(rim),
        distroProfile: $g(distro).value,
        customFRatio: readNumber(ratio),
        defaultTire: $g(tire).value,
        defaultTireWidth: parseFloat($g(width).value),
        defaultRearTire: rear,
        defaultRearTireWidth: rear ? parseFloat($g(rearWidth).value) : null,
        frameSize: '',
        tireSetup: 'Tubeless'
    };
}

// Another window (e.g. the installed app and a browser tab) may have changed the bikes since this one loaded.
function storeBike(id, bike) {
    myBikes = loadMyBikes(myBikes);
    myBikes[id] = bike;
    storeMyBikes();
    renderMyBikes();
}

// The random part keeps two saves in the same millisecond apart.
const newBikeId = () => 'my_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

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
    myBikes = loadMyBikes(myBikes);
    const id = Object.keys(myBikes).find(key => myBikes[key].name === name) ?? newBikeId();
    storeBike(id, readBike(name, CALC_BIKE_FIELDS));
    setBikeKind(bikeKindOf(id));
    document.getElementById('bikeSelect').value = id;
    toggleSaveBike(false);
    updateBike();
    saveSettings();
}

export function deleteMyBike(id = document.getElementById('bikeSelect').value) {
    const bike = myBikes[id];
    if (!bike || !confirm(`Delete "${bike.name}"?`)) return false;
    myBikes = loadMyBikes(myBikes);
    delete myBikes[id];
    storeMyBikes();
    const select = document.getElementById('bikeSelect');
    const inUse = select.value === id;
    if (inUse) select.value = 'tcr2025';
    renderMyBikes();
    // Deleting another bike must not reload the calculator and lose its unsaved changes.
    if (inUse) {
        setBikeKind(bikeKindOf(select.value));
        updateBike();
        saveSettings();
    }
    return true;
}

// Bike type (Road / MTB): the bike, wheel and tire menus show only that type.
const isMtbTire = tire => tire in mtbStyleFactor;
const bikeKindOf = key => (isMtbTire((bikes[key] ?? myBikes[key])?.defaultTire) ? 'mtb' : 'road');

const isMtbWheel = key => !!wheelsets[key]?.mtb;

// Shows only the options of one bike type that pass `fits` (and the groups that still have some).
function showKind(select, kind, isMtbOption, fits = () => true) {
    Array.from(select.options).forEach(option => {
        const ok = (kind === 'mtb') === isMtbOption(option.value) && fits(option.value);
        option.hidden = !ok;
        option.disabled = !ok;
    });
    select.querySelectorAll('optgroup').forEach(group => {
        group.hidden = !Array.from(group.children).some(o => !o.hidden);
    });
}

// Wheel size fields: size, tire, tire width, rear tire, of the calculator and the Garage editor.
const CALC_SIZE_FIELDS = ['wheelSize', 'tireType', 'tireWidth', 'rearTireType'];
const GARAGE_SIZE_FIELDS = ['gWheelSize', 'gTire', 'gTireWidth', 'gRearTire'];
const SIZE_LABELS = { road: ['700c', '650b', 'Mullet'], mtb: ['29"', '27.5"', 'Mullet'] };
const diametersOf = sizeId => wheelDiameters($g(sizeId).value);
const calcKind = () => (isMtbTire($g('tireType').value) ? 'mtb' : 'road');
// A tire fits a rim diameter if it is made in it; tires without size data fit (see tireWidthsFor).
const tireFits = (key, diameter) => !key || (tireWidthsFor(key, diameter)?.length ?? 1) > 0;

// Names the wheel sizes for the bike type (mullet is MTB only) and offers only the tires made
// in the chosen size; a tire that no longer fits gives way to the first one that does.
function fitTires(kind, [sizeId, tireId, widthId, rearId]) {
    const size = $g(sizeId);
    Array.from(size.options).forEach((option, i) => { option.textContent = SIZE_LABELS[kind][i]; });
    size.options[2].hidden = size.options[2].disabled = kind !== 'mtb';
    if (size.selectedOptions[0]?.disabled) size.value = '622';
    const [front, rear] = diametersOf(sizeId);
    showKind($g(tireId), kind, isMtbTire, key => tireFits(key, front));
    showKind($g(rearId), 'mtb', key => !key || isMtbTire(key), key => tireFits(key, rear));
    [$g(tireId), $g(rearId)].forEach(select => {
        if (select.selectedOptions[0]?.disabled) select.value = Array.from(select.options).find(o => !o.disabled).value;
    });
    updateTireWidths(tireId, widthId, front);
}

export function setBikeKind(kind) {
    const bikeSelect = document.getElementById('bikeSelect');
    showKind(bikeSelect, kind, key => bikeKindOf(key) === 'mtb');
    showKind(document.getElementById('wheelSelect'), kind, isMtbWheel);
    fitTires(kind, CALC_SIZE_FIELDS);
    // A separate rear tire is offered on MTB only.
    document.getElementById('rearTireRow').hidden = kind !== 'mtb';
    document.getElementById('tireTypeLabel').textContent = kind === 'mtb' ? 'Front Tire Model' : 'Tire Model';
    document.getElementById('tireWidthLabel').textContent = kind === 'mtb' ? 'Front Tire Width' : 'Tire Width';
    if (kind !== 'mtb') document.getElementById('rearTireType').value = '';
    updateRearTire();

    const label = kind === 'mtb' ? 'MTB' : 'Road';
    document.getElementById('kindLabel').textContent = label;
    // SVG elements have no `hidden` property, only the attribute.
    document.querySelectorAll('#kindButton .kind-icon').forEach(icon => icon.toggleAttribute('hidden', icon.dataset.kind !== kind));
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
    renderBikePicker();
    if (!bikeData) return;
    document.getElementById('bikeWeight').value = bikeData.weight;
    document.getElementById('bikeTitle').textContent = bikeData.name;
    document.getElementById('frameBadge').textContent = 'Size ' + bikeData.frameSize;
    document.getElementById('frameBadge').hidden = !bikeData.frameSize;
    document.getElementById('setupBadge').textContent = bikeData.tireSetup;
    document.getElementById('wheelSelect').value = bikeData.defaultWheel;
    document.getElementById('weightDistroProfile').value = bikeData.distroProfile;
    document.getElementById('wheelSize').value = bikeData.wheelSize ?? '622';
    document.getElementById('tireType').value = bikeData.defaultTire;
    document.getElementById('tireWidth').value = String(bikeData.defaultTireWidth);
    document.getElementById('rearTireType').value = bikeData.defaultRearTire ?? '';
    document.getElementById('rearTireWidth').value = String(bikeData.defaultRearTireWidth ?? '');
    fitTires(bikeKindOf(bikeKey), CALC_SIZE_FIELDS);
    updateRearTire();
    updateWheel();
    // A saved bike keeps its own rim width and front ratio over the wheel's defaults.
    if (bikeData.rimWidth) document.getElementById('rimWidth').value = bikeData.rimWidth;
    if (bikeData.customFRatio) document.getElementById('customFRatio').value = bikeData.customFRatio;
}

// Only offer the widths the selected tire model is made in on this rim diameter.
export function updateTireWidths(tireId = 'tireType', widthId = 'tireWidth', diameter = diametersOf('wheelSize')[0]) {
    const allowed = tireWidthsFor(document.getElementById(tireId).value, diameter) ?? ROAD_WIDTHS;
    const widthSelect = document.getElementById(widthId);
    Array.from(widthSelect.options).forEach(option => {
        const ok = allowed.includes(Number(option.value));
        option.disabled = !ok;
        option.hidden = !ok;
    });
    // Also when nothing is chosen, e.g. the rear width of a bike that had no rear tire.
    if (!widthSelect.selectedOptions[0] || widthSelect.selectedOptions[0].disabled) {
        widthSelect.value = String([28, 2.4].find(w => allowed.includes(w)) ?? allowed[0]);
    }
}

// A few-choice select shown as a row of buttons (radio inputs). The select stays hidden and keeps
// the value, so all code and tests still read and set the select. Option text "28c (Recommended)"
// becomes "28c" with "Recommended" as a small second line.
function segmented(select, wide = false) {
    const group = document.createElement('div');
    group.className = wide ? 'segmented wide' : 'segmented';
    group.setAttribute('role', 'radiogroup');
    const label = document.querySelector(`label[for="${select.id}"]`);
    if (label) {
        label.id ||= select.id + 'Label';
        group.setAttribute('aria-labelledby', label.id);
    }
    const sync = () => group.querySelectorAll('input').forEach(input => { input.checked = input.value === select.value; });
    const render = () => {
        group.replaceChildren(...Array.from(select.options).filter(o => !o.hidden).map(option => {
            const [, main, note] = option.textContent.match(/^(.*?)(?: \((.*)\))?$/);
            const item = document.createElement('label');
            item.append(Object.assign(document.createElement('input'), { type: 'radio', name: select.id + 'Choice', value: option.value, disabled: option.disabled }),
                Object.assign(document.createElement('span'), { textContent: main }));
            if (note) item.append(Object.assign(document.createElement('small'), { textContent: note }));
            return item;
        }));
        sync();
    };
    group.addEventListener('change', event => {
        select.value = event.target.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    // The code hides options and sets .value directly; follow both without rebuilding on every value change.
    new MutationObserver(render).observe(select, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'disabled'] });
    const { get, set } = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(select, 'value', { get() { return get.call(this); }, set(value) { set.call(this, value); sync(); } });
    select.addEventListener('change', sync);
    select.classList.add('segmented-source');
    select.after(group);
    render();
}

// ---------- Garage: build, edit, copy and delete own bikes ----------
let garageEditId = null;

export function openGarage(open = true) {
    $g('garageView').hidden = !open;
    document.querySelector('.main-grid').hidden = open;
    $g('bikePickerRow').hidden = open;
    // The calculator's bike title and badges would name another bike than the one edited.
    $g('bikeTitle').hidden = open;
    document.querySelector('.badge-container').hidden = open;
    $g('safetyBox').hidden = open;
    $g('garageButton').setAttribute('aria-pressed', String(open));
    if (open) showGarageList();
}

// One line about a bike: weight and tires, e.g. "14 kg · Minion DHF EXO 2.5" / Dissector EXO 2.4"".
const optionText = (selectId, key) => Array.from($g(selectId).options).find(o => o.value === key)?.textContent ?? key;
// Some tire names already carry the width, e.g. "Gravelking Slick TLC (32c)".
// 28 -> "28c", 2 -> "2.0\"", 2.25 -> "2.25\"".
const widthText = w => (w < 10 ? `${Number.isInteger(w) ? w.toFixed(1) : w}"` : `${w}c`);

function tireLabel(key, w) {
    const name = optionText('tireType', key);
    const size = widthText(w);
    return name.includes(size) ? name : `${name} ${size}`;
}

function bikeSummary(bike) {
    const rear = bike.defaultRearTire ? ` / ${tireLabel(bike.defaultRearTire, bike.defaultRearTireWidth)}` : '';
    return `${bike.weight} kg · ${tireLabel(bike.defaultTire, bike.defaultTireWidth)}${rear}`;
}

// The setup of a saved bike as label/value rows for its Garage card.
function bikeDetails(bike) {
    const split = bike.distroProfile === 'manual'
        ? `Manual (${bike.customFRatio || 47.5}% front)`
        : optionText('weightDistroProfile', bike.distroProfile);
    return [
        ['Weight', `${bike.weight} kg`],
        ['Wheelset', optionText('wheelSelect', bike.defaultWheel)],
        ['Wheel size', SIZE_LABELS[isMtbTire(bike.defaultTire) ? 'mtb' : 'road'][['622', '584', 'mullet'].indexOf(bike.wheelSize ?? '622')]],
        ['Rim width', `${bike.rimWidth || wheelsets[bike.defaultWheel]?.w} mm`],
        [bike.defaultRearTire ? 'Front tire' : 'Tire', tireLabel(bike.defaultTire, bike.defaultTireWidth)],
        ...(bike.defaultRearTire ? [['Rear tire', tireLabel(bike.defaultRearTire, bike.defaultRearTireWidth)]] : []),
        ['Weight split', split]
    ];
}

// ---------- Bike picker: the bike menu as a sheet of cards ----------
function renderBikePicker() {
    const select = $g('bikeSelect');
    const bike = bikes[select.value] ?? myBikes[select.value];
    $g('bikePickerName').textContent = select.selectedOptions[0]?.textContent ?? '';
    $g('bikePickerInfo').textContent = bike ? bikeSummary(bike) : '';
}

function openBikeSheet() {
    const select = $g('bikeSelect');
    const list = $g('bikeSheetList');
    list.replaceChildren();
    // All own bikes are offered, also those of the other type (picking one switches the type);
    // built-in bikes only of the type in use.
    const mine = group => group.classList.contains('my-bikes');
    const groups = Array.from(select.querySelectorAll('optgroup')).filter(g => !g.hidden || mine(g));
    groups.forEach(group => {
        if (groups.length > 1) {
            const heading = document.createElement('div');
            heading.className = 'sheet-group';
            heading.textContent = group.label;
            list.append(heading);
        }
        Array.from(group.children).filter(o => !o.disabled || mine(group)).forEach(option => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'sheet-option';
            button.dataset.id = option.value;
            const selected = option.value === select.value;
            button.setAttribute('aria-current', String(selected));
            const name = document.createElement('span');
            name.textContent = option.textContent;
            const info = document.createElement('small');
            const bike = bikes[option.value] ?? myBikes[option.value];
            const otherKind = option.disabled ? (bikeKindOf(option.value) === 'mtb' ? 'MTB · ' : 'Road · ') : '';
            info.textContent = bike ? otherKind + bikeSummary(bike) : '';
            button.append(name, info);
            if (selected) button.insertAdjacentHTML('beforeend', '<span class="sheet-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>');
            list.append(button);
        });
    });
    $g('bikeSheet').showModal();
    list.querySelector('[aria-current="true"]')?.focus();
}

function pickBike(id) {
    const select = $g('bikeSelect');
    $g('bikeSheet').close();
    $g('bikePicker').focus();
    if (id === select.value) return;
    // A bike of the other type switches the calculator to that type first.
    if (select.querySelector(`option[value="${CSS.escape(id)}"]`)?.disabled) setBikeKind(bikeKindOf(id));
    select.value = id;
    // The same event as picking from the old menu: loads the bike and saves the choice.
    select.dispatchEvent(new Event('change', { bubbles: true }));
}

function showGarageList() {
    // Another window may have saved or deleted bikes since this one loaded.
    myBikes = loadMyBikes(myBikes);
    $g('garageEditor').hidden = true;
    $g('garageList').hidden = false;
    const byName = list => Object.entries(list).sort(([, a], [, b]) => a.name.localeCompare(b.name));
    // Own bikes open the editor; built-in bikes start a new own copy.
    $g('garageBikes').replaceChildren(...byName(myBikes).map(([id, bike]) => garageCard(bike, { id })));
    $g('garageBuiltIn').replaceChildren(...byName(bikes).map(([key, bike]) => garageCard(bike, { template: key })));
    $g('garageEmpty').hidden = $g('garageBikes').children.length > 0;
    $g('garageTitle').focus();
}

// A bike card: name and type on top, then the setup; the whole card is one button.
function garageCard(bike, data) {
    const button = document.createElement('button');
    button.type = 'button';
    Object.assign(button.dataset, data);
    const head = document.createElement('span');
    head.className = 'garage-card-head';
    head.append(Object.assign(document.createElement('span'), { className: 'garage-card-name', textContent: bike.name }),
        Object.assign(document.createElement('span'), { className: 'garage-card-kind', textContent: isMtbTire(bike.defaultTire) ? 'MTB' : 'Road' }));
    const details = document.createElement('span');
    details.className = 'garage-card-details';
    bikeDetails(bike).forEach(([label, value]) => details.append(
        Object.assign(document.createElement('span'), { className: 'garage-card-label', textContent: label }),
        Object.assign(document.createElement('span'), { textContent: value })));
    button.append(head, details);
    const item = document.createElement('li');
    item.append(button);
    return item;
}

// Opens the editor for a saved bike, or for a new one copied from a bike.
export function editGarageBike(id, templateKey) {
    myBikes = loadMyBikes(myBikes);
    const source = id ? myBikes[id] : (bikes[templateKey] ?? myBikes[templateKey]);
    // Deleted in another window: editing it would bring it back.
    if (!source) return showGarageList();
    garageEditId = id;
    const kind = isMtbTire(source.defaultTire) ? 'mtb' : 'road';
    $g('gName').value = id ? source.name : `My ${source.name}`;
    setHint($g('gName'), '');
    $g('gKind').value = kind;
    $g('gWeight').value = source.weight;
    $g('gWheel').value = source.defaultWheel;
    $g('gWheelSize').value = source.wheelSize ?? '622';
    $g('gRim').value = source.rimWidth || wheelsets[source.defaultWheel]?.w;
    $g('gTire').value = source.defaultTire;
    $g('gTireWidth').value = String(source.defaultTireWidth);
    $g('gRearTire').value = source.defaultRearTire ?? '';
    $g('gRearWidth').value = String(source.defaultRearTireWidth ?? '');
    $g('gDistro').value = source.distroProfile;
    $g('gRatio').value = source.customFRatio || 47.5;
    setGarageKind(kind);
    $g('gDelete').hidden = !id;
    $g('garageList').hidden = true;
    $g('garageEditor').hidden = false;
    $g('gName').focus();
}

// Same type rules as the calculator: only this type's wheels and tires.
function setGarageKind(kind) {
    const pick = select => {
        if (!select.value || select.selectedOptions[0]?.disabled) select.value = Array.from(select.options).find(o => !o.disabled).value;
    };
    showKind($g('gWheel'), kind, isMtbWheel);
    fitTires(kind, GARAGE_SIZE_FIELDS);
    if ($g('gWheel').selectedOptions[0]?.disabled || !$g('gWheel').value) {
        pick($g('gWheel'));
        $g('gRim').value = wheelsets[$g('gWheel').value].w;
    }
    $g('gTireLabel').textContent = kind === 'mtb' ? 'Front Tire Model' : 'Tire Model';
    $g('gTireWidthLabel').textContent = kind === 'mtb' ? 'Front Tire Width' : 'Tire Width';
    $g('gRearRow').hidden = kind !== 'mtb';
    if (kind !== 'mtb') $g('gRearTire').value = '';
    updateGarageTires();
}

function updateGarageTires() {
    const [front, rear] = diametersOf('gWheelSize');
    updateTireWidths('gTire', 'gTireWidth', front);
    const separate = $g('gRearTire').value !== '';
    $g('gRearWidthRow').hidden = !separate;
    if (separate) updateTireWidths('gRearTire', 'gRearWidth', rear);
    $g('gRatioRow').hidden = $g('gDistro').value !== 'manual';
}

export function saveGarageBike() {
    const name = $g('gName').value.trim();
    if (!name) {
        $g('gName').focus();
        return;
    }
    // Names pick the bike in "Save as bike", so two bikes must not share one.
    myBikes = loadMyBikes(myBikes);
    // Deleted in another window while open here: saving must not bring it back.
    if (garageEditId && !(garageEditId in myBikes)) return showGarageList();
    if (Object.entries(myBikes).some(([key, bike]) => key !== garageEditId && bike.name === name)) {
        setHint($g('gName'), 'Name already used by another bike');
        $g('gName').focus();
        return;
    }
    setHint($g('gName'), '');
    const id = garageEditId ?? newBikeId();
    storeBike(id, readBike(name, GARAGE_BIKE_FIELDS));
    // The bike in use was changed: show the new setup in the calculator.
    if ($g('bikeSelect').value === id) {
        setBikeKind(bikeKindOf(id));
        $g('bikeSelect').value = id;
        updateBike();
        saveSettings();
    }
    showGarageList();
}

// The rear width is asked only when the rear tire is not "Same as front".
function updateRearTire() {
    const separate = document.getElementById('rearTireType').value !== '';
    document.getElementById('rearWidthRow').hidden = !separate;
    if (separate) updateTireWidths('rearTireType', 'rearTireWidth', diametersOf('wheelSize')[1]);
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
        box.className = "warning-box safe-mode";
        header.textContent = 'MTB tubeless protocols';
        const rimMax = wData.limitByWidth
            ? `${Object.entries(wData.limitByWidth).map(([w, psi]) => `${w}": ${psi}`).join(', ')} PSI by tire width (tubeless)`
            : `${wData.limit} PSI (${(wData.limit / PSI_PER_BAR).toFixed(1)} bar)`;
        list.innerHTML = `<li><strong>Rim max:</strong> ${rimMax}. Also check the maximum printed on the tire.</li><li><strong>Inserts:</strong> not modelled; start from this value and adjust.</li>`;
    } else if (wData.type === 'hookless') {
        badge.textContent = 'Hookless';
        badge.className = 'badge danger-tech';
        box.className = "warning-box";
        header.textContent = 'Safety protocols (strict)';
        list.innerHTML = `<li><strong>ETRTO:</strong> Never exceed ${wData.limit} PSI (${(wData.limit / PSI_PER_BAR).toFixed(1)} bar) on hookless rims.</li><li><strong>Check:</strong> Ensure tire is "Hookless Certified".</li>`;
    } else {
        badge.textContent = 'Hooked Rim';
        badge.className = 'badge safe-tech';
        box.className = "warning-box safe-mode";
        header.textContent = 'Tubeless protocols';
        list.innerHTML = `<li><strong>Hooked Rim:</strong> ${HOOKLESS_MAX_PSI} PSI hookless limit does NOT apply here.</li><li><strong>Tubeless:</strong> Lower pressure is still recommended.</li>`;
    }
    updateWeightDistro();
}

let calcFrame = null;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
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
        document.getElementById('bar' + side).textContent = garage.toFixed(1);
        const pump = document.getElementById('inflation' + side + 'PSI');
        if (pump.textContent !== garage.toFixed(1)) {
            pump.textContent = garage.toFixed(1);
            if (!reduceMotion.matches) pump.animate?.([{ opacity: 0.35, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
        }
        document.getElementById('inflation' + side + 'Bar').textContent = 'PSI / ' + (garage / PSI_PER_BAR).toFixed(2) + ' bar';
        deltas[side] = garage - outside;
    });

    document.getElementById('temperatureDeltaNote').innerHTML = '<strong>Garage</strong>: this is what the pump should show. <strong>Outside goal</strong>: this is the expected outdoor pressure. Temperature correction: front ' + formatSigned(deltas.Front) + ' PSI, rear ' + formatSigned(deltas.Rear) + ' PSI.';
    // Some tires are rated below the rim's hookless limit (e.g. GP5000 S TR 30c: 65 PSI).
    // On hooked rims the tire's own rating is normally the effective ceiling.
    // A different MTB rear tire can give each wheel its own limit; then both are shown.
    const { front, rear } = result;
    const split = front.safeMax !== rear.safeMax;
    const wheelData = wheelsets[input.wheel];
    if (wheelData) {
        const limitName = split ? 'front / rear limit'
            : result.safeMax < result.rimMax ? 'tire max limit'
            : wheelData.type === 'hookless' && !wheelData.mtb ? 'hookless limit' : 'rim max limit';
        // The limit's name and value, shown under "Of max pressure".
        document.getElementById('utilizationLimit').textContent = split
            ? `Front ${front.safeMax} / rear ${rear.safeMax} PSI limits`
            : `${limitName[0].toUpperCase() + limitName.slice(1)}: ${result.safeMax} PSI`;

        const note = document.getElementById('limitNote');
        const capped = front.hitLimit || rear.hitLimit;
        const cappedAt = split ? `${front.hitLimit ? 'front' : 'rear'} limit (${(front.hitLimit ? front : rear).safeMax} PSI)` : `${limitName} (${result.safeMax} PSI)`;
        const text = capped ? `Capped at the ${cappedAt}: this setup calls for more. Pump no higher than shown; a wider tire needs less pressure.` : '';
        note.hidden = !capped;
        // Rewriting the same text would make screen readers announce it again.
        if (note.textContent !== text) note.textContent = text;
    }
    document.getElementById('totalWeight').textContent = result.totalWeight.toFixed(1) + ' kg';
    // Each wheel against its own limit.
    const util = Math.round(Math.max(front.outside / front.safeMax, rear.outside / rear.safeMax) * 100);
    document.getElementById('utilization').textContent = util + '%';
    const meter = document.querySelector('.meter-fill');
    if (meter) {
        meter.style.setProperty('--util', util);
        meter.classList.toggle('high', util >= 85 && util < 100);
        meter.classList.toggle('over', util >= 100);
    }

    updateChart(front.garage, rear.garage, input.garageTemp, input.outsideTemp, front.safeMax, rear.safeMax);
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

// Tire menu: the Maxxis, Continental and Panaracer groups of tires.js, road and gravel ones
// before the generic MTB tires, MTB ones last. Width menu: every width of every tire.
const WIDTH_NOTES = { 25: 'Min for Hookless', 28: 'Recommended', 32: 'Comfort' };
function buildTireMenus() {
    const tireSelect = $g('tireType');
    const mtbGeneric = tireSelect.querySelector('option[value="mtb_trail"]').parentElement;
    const widths = new Set([...ROAD_WIDTHS, ...Object.values(tireWidths).flat()]);
    TIRE_GROUPS.forEach(group => {
        const optgroup = Object.assign(document.createElement('optgroup'), { label: group.label });
        group.tires.forEach(([value, name]) => {
            // The brand stays in the name, since the closed menu and the cards show no group label.
            optgroup.append(new Option(`${group.label.split(' ')[0]} ${name}`, value));
            [...tireWidthsFor(value, 622), ...tireWidthsFor(value, 584)].forEach(w => widths.add(w));
        });
        tireSelect.insertBefore(optgroup, group.mtb ? null : mtbGeneric);
    });
    $g('tireWidth').append(...[...widths].sort((a, b) => a - b)
        .map(w => new Option(widthText(w) + (WIDTH_NOTES[w] ? ` (${WIDTH_NOTES[w]})` : ''), String(w))));
    $g('tireWidth').value = '28';
}

export function initApp() {
    buildTireMenus();
    document.getElementById('tireType')?.addEventListener('change', () => updateTireWidths(), { passive: true });
    $g('wheelSize').addEventListener('change', () => {
        fitTires(calcKind(), CALC_SIZE_FIELDS);
        updateRearTire();
    });
    document.getElementById('rearTireType')?.addEventListener('change', updateRearTire, { passive: true });

    const inputs = ['riderWeight', 'bikeWeight', 'gearWeight', 'bottleCount', 'bottleWeight', 'surfaceSlider', 'ridePreference', 'ambientTemp', 'inflationTemp', 'wheelSize', 'tireType', 'tireWidth', 'rearTireType', 'rearTireWidth', 'rimWidth', 'customFRatio'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', calculatePressure, { passive: true });
            el.addEventListener('change', calculatePressure, { passive: true });
        }
    });

    document.getElementById('bikeSelect')?.addEventListener('change', updateBike);
    $g('bikePicker').addEventListener('click', openBikeSheet);
    $g('bikeSheetClose').addEventListener('click', () => {
        $g('bikeSheet').close();
        $g('bikePicker').focus();
    });
    $g('bikeSheetList').addEventListener('click', event => {
        const id = event.target.closest('.sheet-option')?.dataset.id;
        if (id) pickBike(id);
    });
    // A tap on the dimmed backdrop (outside the sheet's box) closes it.
    $g('bikeSheet').addEventListener('click', event => {
        const box = $g('bikeSheet').getBoundingClientRect();
        const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        if (event.target === $g('bikeSheet') && outside) $g('bikeSheet').close();
    });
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
    document.getElementById('deleteBikeButton')?.addEventListener('click', () => deleteMyBike());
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

    // The rear tire menus offer the MTB tires and widths of the front menus.
    const rearTire = document.getElementById('rearTireType');
    document.querySelectorAll('#tireType optgroup').forEach(group => {
        if (Array.from(group.children).every(o => isMtbTire(o.value))) rearTire.append(group.cloneNode(true));
    });
    document.querySelectorAll('#tireWidth option').forEach(o => {
        if (Number(o.value) < 10) document.getElementById('rearTireWidth').append(o.cloneNode(true));
    });

    // The garage editor offers the same wheels, tires and splits as the calculator.
    [['gWheel', 'wheelSelect'], ['gWheelSize', 'wheelSize'], ['gTire', 'tireType'], ['gTireWidth', 'tireWidth'], ['gRearTire', 'rearTireType'],
        ['gRearWidth', 'rearTireWidth'], ['gDistro', 'weightDistroProfile']].forEach(([to, from]) => {
        $g(to).innerHTML = $g(from).innerHTML;
    });
    ['wheelSize', 'gWheelSize', 'tireWidth', 'rearTireWidth', 'gTireWidth', 'gRearWidth'].forEach(id => segmented($g(id)));
    ['weightDistroProfile', 'gDistro'].forEach(id => segmented($g(id), true));
    segmented($g('gKind'));
    // The result bar hides while the result itself is on screen.
    new IntersectionObserver(([entry]) => $g('resultBar').classList.toggle('off', entry.isIntersecting)).observe($g('results'));
    $g('garageButton').addEventListener('click', () => openGarage($g('garageView').hidden));
    $g('garageDone').addEventListener('click', () => {
        openGarage(false);
        $g('garageButton').focus();
    });
    $g('garageList').addEventListener('click', event => {
        const { id, template } = event.target.closest('.garage-bikes button')?.dataset ?? {};
        if (id) editGarageBike(id);
        else if (template) editGarageBike(null, template);
    });
    $g('gKind').addEventListener('change', () => setGarageKind($g('gKind').value));
    $g('gWheelSize').addEventListener('change', () => {
        fitTires($g('gKind').value, GARAGE_SIZE_FIELDS);
        updateGarageTires();
    });
    $g('gWheel').addEventListener('change', () => { $g('gRim').value = wheelsets[$g('gWheel').value].w; });
    ['gTire', 'gRearTire', 'gDistro'].forEach(id => $g(id).addEventListener('change', updateGarageTires));
    $g('gSave').addEventListener('click', saveGarageBike);
    $g('gCancel').addEventListener('click', showGarageList);
    $g('gDelete').addEventListener('click', () => {
        if (deleteMyBike(garageEditId)) showGarageList();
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

// tests.html runs the pending recalculation directly (see settle there).
if (typeof window !== 'undefined') {
    window.runPressureCalculation = runPressureCalculation;
}

// Auto-run if loaded in document
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initApp);
    } else {
        initApp();
    }
}
