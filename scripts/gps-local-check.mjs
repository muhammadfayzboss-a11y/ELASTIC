import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { locationError } from "../public/geo.js";

const mode = process.argv[2];
if (!["fixed", "moving"].includes(mode)) throw new Error("Usage: node scripts/gps-local-check.mjs fixed|moving");
const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const source = app.slice(app.indexOf("function startGps(storeKey)"), app.indexOf("function gpsPermissionHelp()"));
const start = 1700000000000;
let now = start, receive, finish, opened = false;
const place = { id: 1, store_key: "test", latitude: 41, longitude: 69 };
const gps = { watch: null, timer: null, verified: new Set() };
vm.runInNewContext(source + '\nstartGps("test");', {
  gps, Date: class extends Date { constructor() { super(now); } static now() { return now; } },
  state: { user: {}, group: { group: { id: 1 }, assignment: { id: 1 }, window: { open: true } } },
  routeInfo: () => ({ id: 1, page: "group", tab: "products" }),
  document: { hidden: false }, window: { isSecureContext: true }, navigator: { geolocation: {} },
  approvedPlaces: () => [place], locationError,
  setTimeout(callback, delay) { assert.equal(delay, 30000); finish = callback; return 1; },
  watchFix(callback) { receive = callback; return () => {}; },
  stopGps() { gps.fix = null; }, updateGps() {}, toast() {}, t: key => key,
  priceDialog() { opened = true; }
});
for (let second = 0; second < 30; second++) {
  now = start + second * 1000;
  receive({ latitude: place.latitude + (mode === "moving" && second >= 10 ? 0.00001 : 0),
    longitude: place.longitude, timestamp: now, accuracy: 10 });
  assert.equal(opened, false, "Price dialog opened before 30 seconds");
}
now = start + 30000;
finish();
assert.equal(opened, mode === "moving");
assert.equal(gps.error, opened ? "" : "gpsThirtyFailed");
console.log(mode + ": before 30s = closed; at 30s = " + (opened ? "opened" : "closed (" + gps.error + ")"));
