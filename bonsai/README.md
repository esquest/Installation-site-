# Bonsai almanac

A care companion for one dwarf Japanese garden juniper. One screen answers one question, what does my tree need today, and picture cards show how. Plain HTML, CSS and JavaScript, no build step.

- `js/engine.js` the care rules: soil moisture estimate, watering amount, weather alerts. Pure functions.
- `js/weather.js` Open-Meteo first, MET Norway as backup. No keys needed.
- `js/today.js` picks the one thing for today: a chopstick in the soil, dry soil, serious weather, the next first step, then a job for the month. Pure functions.
- `js/steps.js` the picture cards: soil check, first steps, weather, and what looks wrong. `js/pictures.js` draws them.
- `js/almanac.js`, `js/guide.js` the monthly notes and the longer reading.
- `js/tree3d.js` the procedural 3D tree, sculpted from photos.
- `js/store.js` photos and notes on the device (localStorage and IndexedDB). `sw.js` makes it work offline: raise the number in `CACHE` when files are added or removed.
- `vendor/three.module.min.js` three.js 0.186.1 (MIT), reduced to the parts `tree3d.js` uses.
- `widget/` an iPhone Home Screen widget for the Claude app: `widget.js` is the whole widget, `widget.json` describes it. It keeps the record of soil checks and watering. The app only guides, and remembers a check until the end of the day. It follows the same care rules (`tests/widget.test.js`).

Run the tests with `npm test`. Try it with `python3 -m http.server` and open `/bonsai/`.

Needs to be served over HTTPS to install on a phone, use its location and work offline.
Font: Zen Kaku Gothic New (SIL Open Font License), cut down to the characters used.
