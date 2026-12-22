# Cashflow Survival Tracker

GitHub Pages version v1.4. Desktop and mobile layout. Empty data. No hard-coded personal data.
All files flat in one folder. No subfolders.

## Files
- index.html   : page shell only
- styles.css   : all UI design, dark mode
- app.js       : main layout, hero, month navigation, bottom nav
- views.js     : Month, Timeline, Trend, Settings screens
- editors.js   : bottom sheet forms for item, income, method
- state.js     : shared state, current month and view
- store.js     : localStorage, empty data, new month carry-forward
- calc.js      : tick calculation. Cash I have, Credit used, Overall
- template.js  : JSON template and AI instruction
- ui.js        : icons, toast, animated numbers, bottom sheet helpers
- version.js   : app release version shown in Settings

## Upload to GitHub
1. Unzip.
2. Upload ALL files inside, same level. index.html at root.
3. Settings > Pages > Deploy from a branch > main > / (root) > Save.
4. Open the Pages link.

## Data
Saves in browser localStorage. Clear browser data can delete it.
Settings > Export everything as backup. Import JSON to restore.
Settings > Download JSON template + Copy AI instruction for AI.

Settings order: Methods / wallets top, Data Management accordion bottom.
- calendar.js  : month selector calendar, quick jump, pending per date
- chart.js     : clean SVG line graph for Analytics

Analytics: Cash/Credit/Overall line graph + variable expense dropdown graph.
Wallet summary: total marked items per method, separate Grab/Ewallet.
