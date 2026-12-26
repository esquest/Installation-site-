# Bonsai almanac

A care companion for one dwarf Japanese garden juniper. Plain HTML, CSS and JavaScript, no build step.

- `js/engine.js` the care rules: soil moisture estimate, watering advice, weather alerts, trip planner. Pure functions.
- `js/weather.js` Open-Meteo first, MET Norway as backup. No keys needed.
- `js/almanac.js`, `js/guide.js` the written content.
- `js/tree3d.js` the procedural 3D tree, sculpted from photos.
- `js/store.js` diary on the device (localStorage and IndexedDB). `sw.js` makes it work offline: raise the number in `CACHE` when files are added or removed.
- `vendor/three.module.min.js` three.js 0.186.1 (MIT), reduced to the parts `tree3d.js` uses.
- `widget/` an iPhone Home Screen widget for the Claude app: `widget.js` is the whole widget, `widget.json` describes it. It keeps its own log, apart from the app's diary, and follows the same care rules (`tests/widget.test.js`).

Run the tests with `npm test`. Try it with `python3 -m http.server` and open `/bonsai/`.

Needs to be served over HTTPS to install on a phone, use its location and work offline.
Fonts: Kaisei Tokumin and Zen Kaku Gothic New (SIL Open Font License), cut down to the characters used.
