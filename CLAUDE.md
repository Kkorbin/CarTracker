# Car Tracker

Static used-EV tracker (switched from compact SUVs 2026-12-20; no build step), published by GitHub Pages at
https://kkorbin.github.io/CarTracker/ — always give the user that link after changing listings.

- `data/models.json` model guide (models.html): years/trims, battery, charging, warranty, pros/cons — add an entry when a new model joins the list
- `data/listings.json` listings · `data/meta.json` last-check status · `assets/criteria.js` scoring, Arizona tax and fees · `CRITERIA.md` buying criteria and budget
- **Checks:** run `/check-cars`. It works in its own clean subagent, so it never carries this conversation.
- **Python:** `py -3 <script>` runs natively on Windows. Node and Linux-only tools (LibreOffice) are in WSL.
- **Sites:** cars.com works with WebFetch; Carvana, CarMax and Autotrader refuse it but load in the browser.
- **Carvana:** in the browser, `carvana.com/cars/filters?cvnaid=<base64 of {"filters":{"fuelTypes":["Electric"],"price":{"max":25000},"mileage":{"max":60000}},"sortBy":"LowestPrice"}>` (padding stripped); add `&page=N` (24 per page). Each page's `application/ld+json` Vehicle blocks give price, exact miles, VIN and URL. Decode drive/trim from VINs with NHTSA vPIC `DecodeVINValuesBatch`.
- **Publish:** `git push origin main` (SSH deploy key via the `github-cartracker` host alias).
- **Features:** dealer feature lists often omit equipment the car has. Check the manufacturer's spec or the VIN before recording a feature as missing.
- This repo is public: personal and financial details go in `NOTES.local.md` (gitignored), never in committed files.
- **EVs:** record EPA range as `range` (miles) on each listing; it is scored. Any EV except the Nissan Leaf (CHAdeMO), max $25k sticker, max 60k miles.
