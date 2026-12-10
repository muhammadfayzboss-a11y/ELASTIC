import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { locationError } from "../public/geo.js";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const source = app.slice(app.indexOf("function startGps(storeKey)"), app.indexOf("function gpsPermissionHelp()"));
const start = 1700000000000;
const now = start;
let receive, opened = false;
const place = { id: 1, store_key: "test", latitude: 41, longitude: 69 };
const gps = { watch: null, verified: new Set() };
vm.runInNewContext(source + '\nstartGps("test");', {
  gps, Date: class extends Date { constructor() { super(now); } static now() { return now; } },
  state: { user: {}, group: { group: { id: 1 }, assignment: { id: 1 }, window: { open: true } } },
  routeInfo: () => ({ id: 1, page: "group", tab: "products" }),
  document: { hidden: false }, dialog: { open: false, querySelector: () => ({}) },
  window: { isSecureContext: true }, navigator: { geolocation: {} },
  approvedPlaces: () => [place], locationError,
  setTimeout() { assert.fail("GPS should not start a countdown"); },
  watchFix(callback) { receive = callback; return () => {}; },
  stopGps() { gps.fix = null; }, updateGps() {}, toast() {}, t: key => key,
  priceDialog() { opened = true; }
});
receive({ latitude: 42, longitude: 69, timestamp: now, accuracy: 10 });
assert.equal(opened, false, "Outside the store radius");
receive({ latitude: 41, longitude: 69, timestamp: now, accuracy: 60 });
assert.equal(opened, false, "GPS reading is inaccurate");
receive({ latitude: 41, longitude: 69, timestamp: now, accuracy: 10 });
assert.equal(opened, true, "The first valid reading opens the price form");
console.log("GPS direct check passed");
