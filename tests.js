import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from './js/model.js';
import fs from 'node:fs';
import vm from 'node:vm';

function baseInput(overrides = {}) {
    return {
        riderWeight: 78,
        bikeWeight: 11,
        gearWeight: 0,
        bottleCount: 0,
        bottleWeight: 0,
        outsideTemp: 20,
        garageTemp: 20,
        tireType: 'conti_gp5000str',
        tireWidth: 28,
        wheel: 'dtc1800',
        rimWidth: 22.4,
        surface: 1,
        preference: 0,
        frontRatio: 0.5,
        ...overrides
    };
}

function assertNear(actual, expected, tolerance, message) {
    const diff = Math.abs(actual - expected);
    assert.ok(
        diff <= tolerance,
        `${message ? message + ': ' : ''}got ${Number(actual).toFixed(2)}, expected ${expected} ±${tolerance} (diff: ${diff.toFixed(4)})`
    );
}

test('Giant hookless calibration reference points', () => {
    const giant = [
        [25, 19.4, 83], [25, 22.4, 79], [28, 19.4, 65], [28, 22.4, 61], [28, 25, 53],
        [30, 22.4, 56], [30, 25, 50], [32, 19.4, 55], [32, 22.4, 51], [32, 25, 47]
    ];
    giant.forEach(([tireWidth, rimWidth, psi]) => {
        const r = M.computePressure(baseInput({ tireWidth, rimWidth }));
        assertNear(r.front.outside, psi, 2.05, `Giant ${tireWidth}c / ${rimWidth} mm`);
    });
});

test('Giant rider weight scaling', () => {
    const riders = [[60, 56], [100, 66], [110, 68]];
    riders.forEach(([rider, psi]) => {
        const r = M.computePressure(baseInput({ riderWeight: rider }));
        assertNear(r.front.outside, psi, 1.5, `Giant 28c / 22.4 mm, ${rider} kg rider`);
    });
});

// Cross-check only: the model is calibrated to Giant, not SRAM. SRAM/Zipp guide
// (axs.sram.com/guides/tire/pressure, queried 2026-11): road, dry, 28c standard
// casing, 23 mm hookless rim, 11 kg bike. Values are the front/rear mean in bar.
test('SRAM cross-check of rider weight scaling', () => {
    const sram = [[50, 3.545], [60, 3.765], [70, 3.985], [78, 4.16], [90, 4.425], [100, 4.645], [110, 4.87], [130, 5.305]];
    sram.forEach(([rider, bar]) => {
        const r = M.computePressure(baseInput({ riderWeight: rider, rimWidth: 23 }));
        assertNear(r.front.outside, bar * M.PSI_PER_BAR, rider <= 110 ? 3.5 : 4.5, `SRAM 28c / 23 mm, ${rider} kg rider`);
    });
});

test('Temperature correction (absolute pressure ideal gas law)', () => {
    const warm = M.computePressure(baseInput({ garageTemp: 24, outsideTemp: 15 }));
    const expectedGarage = (61 + 14.7) * (297.15 / 288.15) - 14.7;
    assertNear(warm.front.garage, expectedGarage, 0.6, 'Garage 24 °C -> outside 15 °C needs more pressure');
    assertNear(warm.front.outside, warm.front.target, 0.01, 'Pumped garage pressure cools to outside target');

    const zero = M.computePressure(baseInput({ garageTemp: 24, outsideTemp: 0 }));
    assert.ok(zero.front.garage > warm.front.garage + 1, '0 °C outside is not treated as missing');

    const same = M.computePressure(baseInput());
    assertNear(same.front.garage, same.front.outside, 0.01, 'Equal temperatures: garage equals outside');
});

test('Weight distribution split', () => {
    const split = M.computePressure(baseInput({ frontRatio: 0.47 }));
    const totalTarget = split.front.target + split.rear.target;
    assertNear(split.front.target / totalTarget, 0.47, 0.001, 'Front ratio 0.47 splits 47/53');
    assert.equal(M.weightDistributionRatios.road_race, 0.48, 'Road Race profile is 48/52');
    assert.equal(M.surfaceAdjustment(1), 0, 'Smooth surface: no correction');
    assert.equal(M.surfaceAdjustment(4), -8, 'Rough surface: -8 PSI');
});

test('Safety limits and clamping', () => {
    const heavy = M.computePressure(baseInput({
        riderWeight: 140,
        wheel: 'slr0',
        tireType: 'cadex_race',
        garageTemp: 24,
        outsideTemp: 5
    }));
    assert.ok(heavy.rear.garage <= M.HOOKLESS_MAX_PSI + 1e-9, `Hookless caps garage pressure at ${M.HOOKLESS_MAX_PSI} PSI`);
    assert.equal(heavy.rear.hitLimit, true, 'Hookless cap is flagged');
    assert.equal(heavy.safeMax, 73, 'Safe max is min(rim, tire)');

    const gravel = M.computePressure(baseInput({ tireType: 'panaracer_gravelking_slick', riderWeight: 140 }));
    assert.equal(gravel.safeMax, 75, 'Safe max respects tire rating 75');
    assert.ok(gravel.rear.garage <= 75, 'Tire rated max caps hooked rim');

    // GP5000 S TR: rated max depends on width and rim type (Continental size table).
    const gpMax = (tireWidth, wheel) => M.computePressure(baseInput({ tireWidth, wheel })).safeMax;
    assert.equal(gpMax(25, 'dtc1800'), 109, 'GP5000 S TR 25c hooked');
    assert.equal(gpMax(28, 'dtc1800'), 95, 'GP5000 S TR 28c hooked');
    assert.equal(gpMax(30, 'dtc1800'), 73, 'GP5000 S TR 30c hooked');
    assert.equal(gpMax(28, 'slr0'), 73, 'GP5000 S TR 28c hookless');
    assert.equal(gpMax(30, 'slr0'), 65, 'GP5000 S TR 30c hookless');
    assert.equal(gpMax(32, 'slr0'), 65, 'GP5000 S TR 32c hookless');

    const asMax = (tireWidth, wheel) => M.computePressure(baseInput({ tireType: 'conti_gp5000astr', tireWidth, wheel })).safeMax;
    assert.equal(asMax(25, 'dtc1800'), 109, 'GP5000 AS TR 25c hooked');
    assert.equal(asMax(28, 'dtc1800'), 95, 'GP5000 AS TR 28c hooked');
    assert.equal(asMax(32, 'dtc1800'), 73, 'GP5000 AS TR 32c hooked');
    assert.equal(asMax(32, 'slr0'), 65, 'GP5000 AS TR 32c hookless');
    assert.deepEqual(M.tireWidths.conti_gp5000astr, [25, 28, 32], 'GP5000 AS TR has no 30c');

    const light = M.computePressure(baseInput({ riderWeight: 40, tireWidth: 32, rimWidth: 30, surface: 4, preference: -1 }));
    assert.ok(light.front.outside >= M.MIN_PRESSURE_PSI, `Pressure never drops below ${M.MIN_PRESSURE_PSI} PSI`);

    assert.equal(M.computePressure(baseInput({ tireType: 'nope' })).safeMax, M.DEFAULT_TIRE_MAX_PSI, 'Unknown tire gets the default max');
});

// SRAM guide, MTB, 29" hookless, standard casing, 14 kg bike (queried 2026-12).
// [style tire, rider kg, width ", rim mm, front bar, rear bar]
test('SRAM MTB calibration', () => {
    const sram = [
        ['mtb_trail', 78, 2.4, 30, 1.58, 1.68], ['mtb_trail', 55, 2.2, 25, 1.57, 1.66],
        ['mtb_trail', 110, 2.6, 35, 1.64, 1.75], ['mtb_xc', 78, 2.4, 30, 1.35, 1.44],
        ['mtb_xc', 110, 2.2, 25, 1.78, 1.89]
    ];
    sram.forEach(([tireType, rider, tireWidth, rimWidth, f, r]) => {
        const res = M.computePressure(baseInput({ tireType, riderWeight: rider, bikeWeight: 14, tireWidth, rimWidth, wheel: 'mtb', frontRatio: 0.485 }));
        assertNear(res.front.outside, f * M.PSI_PER_BAR, 0.5, `SRAM ${tireType} ${rider} kg front`);
        assertNear(res.rear.outside, r * M.PSI_PER_BAR, 0.5, `SRAM ${tireType} ${rider} kg rear`);
    });
});

// SRAM: the same trail setup on a hooked rim (1.70 / 1.81 bar), and Hope's 55 PSI rim limit.
test('MTB hooked rim and rim limit', () => {
    const res = M.computePressure(baseInput({ tireType: 'mtb_trail', riderWeight: 78, bikeWeight: 14, tireWidth: 2.4, rimWidth: 30, wheel: 'hope_fortus30', frontRatio: 0.485 }));
    assertNear(res.front.outside, 1.70 * M.PSI_PER_BAR, 0.5, 'SRAM hooked front');
    assertNear(res.rear.outside, 1.81 * M.PSI_PER_BAR, 0.5, 'SRAM hooked rear');
    assert.equal(res.safeMax, 55, 'Hope Fortus max 55 PSI');
    assert.ok(res.front.outside >= M.MTB_MIN_PSI, 'MTB floor is 15 PSI, not the road 30');
});

// DT Swiss: the rim limit follows the tire width (manual V2024.05, tubeless).
test('DT Swiss MTB limit by tire width', () => {
    const max = (tireWidth, wheel) => M.computePressure(baseInput({ tireType: 'mtb_enduro', tireWidth, rimWidth: 30, wheel })).safeMax;
    assert.equal(max(2.2, 'dt_e1900'), 41);
    assert.equal(max(2.3, 'dt_e1900'), 38, '2.3" takes the safer 2.4" value');
    assert.equal(max(2.6, 'dt_exc'), 32);
});

test('Rim limit for widths the rim table does not list', () => {
    const dt = M.wheelsets.dt_e1900;
    assert.equal(M.rimLimitFor(dt, 2.35), 38, '2.35" takes the 2.4" row');
    assert.equal(M.rimLimitFor(dt, 2.25), 38, '2.25" takes the 2.4" row');
    assert.equal(M.rimLimitFor(dt, 2.8), 32, 'wider than the table takes the widest row');
    assert.equal(M.rimLimitFor(M.wheelsets.hope_fortus30, 2.35), 55, 'no table: the rim limit');
});

test('Maxxis MTB tires', () => {
    assert.deepEqual(M.tireWidths.maxxis_assegai_exo, [2.5, 2.6], 'Assegai 29" comes in 2.5 and 2.6');
    assert.ok(!M.tireWidths.maxxis_ikon.includes(2.4), 'Ikon 2.40 is left out');
    const run = (tireType, tireWidth, wheel) => M.computePressure(baseInput({ tireType, tireWidth, rimWidth: 30, wheel, riderWeight: 78, bikeWeight: 14, frontRatio: 0.485 }));
    assert.equal(run('maxxis_dhf_tough', 2.5, 'hope_fortus30').safeMax, 50, 'DHF 2.5 max 50 PSI under the 55 PSI Hope rim');
    assert.equal(run('maxxis_dhr2_exo', 2.6, 'dt_e1900').safeMax, 32, 'DT 2.6" limit 32 PSI under the 40 PSI tire');
    // Casing and style factors match the generic MTB tires.
    const avg = r => (r.front.outside + r.rear.outside) / 2;
    assertNear(avg(run('maxxis_dissector_exo', 2.4, 'mtb')), avg(run('mtb_trail', 2.4, 'mtb')), 0.01, 'EXO = standard casing');
    assertNear(avg(run('maxxis_dissector_tough', 2.4, 'mtb')), avg(run('mtb_enduro', 2.4, 'mtb')), 0.01, 'EXO+ / DD / DH = reinforced');
    assertNear(avg(run('maxxis_aspen', 2.4, 'mtb')), avg(run('mtb_xc', 2.4, 'mtb')), 0.01, 'XC race tires = XC style');
});

test('MTB rear tire can differ from the front', () => {
    const input = { tireType: 'maxxis_dhf_tough', tireWidth: 2.5, rimWidth: 30, wheel: 'hope_fortus30', riderWeight: 78, bikeWeight: 14, frontRatio: 0.485 };
    const same = M.computePressure(baseInput(input));
    const mixed = M.computePressure(baseInput({ ...input, rearTireType: 'maxxis_dissector_exo', rearTireWidth: 2.4 }));
    const rearOnly = M.computePressure(baseInput({ ...input, tireType: 'maxxis_dissector_exo', tireWidth: 2.4 }));
    assert.equal(mixed.front.outside, same.front.outside, 'Front keeps the front tire');
    assertNear(mixed.rear.outside, rearOnly.rear.outside, 1e-9, 'Rear uses the rear tire');
    assert.ok(mixed.rear.outside > same.rear.outside, 'Narrower standard-casing rear needs more pressure');
    // A rear tire with a lower rating caps only the rear, and the shown limit is the lower one.
    const lowRear = M.computePressure(baseInput({ ...input, riderWeight: 200, rearTireType: 'maxxis_shorty_exo', rearTireWidth: 2.4 }));
    assert.equal(lowRear.rear.safeMax, 40, 'Shorty rear max 40 PSI');
    assert.equal(lowRear.front.safeMax, 50, 'DHF front max 50 PSI');
    assert.equal(lowRear.safeMax, 40, 'Shown limit is the lower one');
    assert.ok(lowRear.rear.hitLimit && lowRear.rear.outside <= 40, 'Rear capped at 40');
});

// Service worker: a page's files must come from where the page came from, so an
// old cached page never runs newer code on a slow connection (and the reverse).
test('Service worker keeps a page and its files from the same source', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const flush = () => new Promise(resolve => setImmediate(resolve));
    const store = new Map();
    const response = body => ({ ok: true, body, clone() { return this; } });
    const listeners = {};
    const pending = {};
    const offline = new Set();
    const context = {
        self: { addEventListener: (type, fn) => { listeners[type] = fn; }, location: { origin: 'http://app' } },
        caches: { open: async () => ({
            match: async (key, options) => {
                const url = new URL(typeof key === 'string' ? key : key.url);
                if (options?.ignoreSearch) url.search = '';
                return store.get(url.href);
            },
            put: async (url, res) => store.set(url, res)
        }) },
        // Each fetch waits until the test answers it; URLs in `offline` fail at once.
        fetch: url => (offline.has(url) ? Promise.reject(new TypeError('offline')) : new Promise(resolve => { pending[url] = resolve; })),
        setTimeout: (...args) => setTimeout(...args),
        URL
    };
    vm.runInNewContext(fs.readFileSync(new URL('./sw.js', import.meta.url), 'utf8'), context);
    const request = (url, extra = {}) => {
        let result;
        listeners.fetch({ request: { url, method: 'GET', mode: 'no-cors' }, respondWith: p => { result = p; }, waitUntil() {}, ...extra });
        return result;
    };
    const PAGE = 'http://app/index.html';
    const CODE = 'http://app/js/app.js';
    store.set(PAGE, response('old page'));
    store.set(CODE, response('old code'));

    // Slow page: after the timeout the cached page is shown; its code must be the cached one too.
    const page = request(PAGE, { request: { url: PAGE, method: 'GET', mode: 'navigate' }, resultingClientId: 'a' });
    await flush();
    t.mock.timers.tick(3000);
    assert.equal((await page).body, 'old page');
    const code = request(CODE, { clientId: 'a' });
    await flush();
    pending[CODE]?.(response('new code'));
    assert.equal((await code).body, 'old code', 'cached page gets cached code');

    // Fast page: new from the network; its code waits past 3 s for the network.
    pending[PAGE](response('new page'));
    const page2 = request(PAGE, { request: { url: PAGE, method: 'GET', mode: 'navigate' }, resultingClientId: 'b' });
    await flush();
    pending[PAGE](response('newer page'));
    assert.equal((await page2).body, 'newer page');
    const code2 = request(CODE, { clientId: 'b' });
    await flush();
    t.mock.timers.tick(3000);
    await flush();
    pending[CODE](response('newer code'));
    assert.equal((await code2).body, 'newer code', 'network page gets network code');

    // Offline, a versioned icon link (`?v=3`) finds the stored plain file.
    store.set('http://app/icons/icon.svg', response('icon'));
    offline.add('http://app/icons/icon.svg?v=3');
    const icon = request('http://app/icons/icon.svg?v=3');
    assert.equal((await icon).body, 'icon', 'versioned URL served from the cache');
});

// Icons and offline list: every icon the page and manifest name exists, every file the
// service worker stores exists, icons are stored for offline use,
// and the maskable icons are their own files (CLAUDE.md rule), not the "any" ones.
test('Icons are complete, cached offline and maskable ones are separate', () => {
    const read = file => fs.readFileSync(new URL(file, import.meta.url));
    const manifest = JSON.parse(read('./manifest.json'));
    const html = read('./index.html').toString();
    const sw = read('./sw.js').toString();
    const linked = [...html.matchAll(/<link rel="[^"]*icon" [^>]*href="([^"?]+)/g)].map(m => m[1]);
    const listed = manifest.icons.map(icon => icon.src.split('?')[0]);
    for (const file of new Set([...linked, ...listed])) {
        assert.ok(fs.existsSync(new URL('./' + file, import.meta.url)), file + ' exists');
        assert.ok(sw.includes(`'./${file}'`), file + ' is in the service worker list');
    }
    assert.ok(linked.includes('icons/favicon-32.png') && linked.includes('icons/apple-touch-icon.png'));
    // The service worker stores its list all at once: one missing file fails the whole offline install.
    const assets = [...sw.match(/STATIC_ASSETS = \[([^\]]*)\]/)[1].matchAll(/'\.\/([^']*)'/g)].map(m => m[1]);
    assert.ok(assets.length > 5, 'STATIC_ASSETS found');
    for (const file of assets.filter(Boolean)) assert.ok(fs.existsSync(new URL('./' + file, import.meta.url)), file + ' in STATIC_ASSETS exists');
    const purposes = manifest.icons.map(icon => icon.purpose ?? 'any');
    assert.ok(purposes.every(p => p === 'any' || p === 'maskable'), 'no "any maskable"');
    for (const size of [192, 512]) {
        const any = manifest.icons.find(i => i.sizes === `${size}x${size}` && i.purpose === 'any');
        const mask = manifest.icons.find(i => i.sizes === `${size}x${size}` && i.purpose === 'maskable');
        assert.ok(any && mask, size + ': any and maskable');
        assert.notDeepEqual(read('./' + any.src.split('?')[0]), read('./' + mask.src.split('?')[0]), size + ': different files');
    }
});

test('The version in the header matches package.json', () => {
    const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const shown = fs.readFileSync('index.html', 'utf8').match(/class="brand-version">v([^<]*)</)?.[1];
    assert.equal(shown, version, 'raise the header version in index.html with each release');
});
