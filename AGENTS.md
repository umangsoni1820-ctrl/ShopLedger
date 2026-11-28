# ShopLedger

## Stack
- Node.js CommonJS application using Express (`^4.17.1`) and `body-parser` (`^1.19.0`), declared in `package.json`.
- Browser UI is static HTML, CSS, and JavaScript under `public/`, served by `server.js`.
- `lib/store.js` synchronously reads and rewrites `data/db.json` as JSON.

## Module map
- `routes/customers.js` — lists Khata customers and settlements; records customer settlements.
- `routes/orders.js` — lists and reads orders; places and cancels orders.
- `routes/products.js` — lists products and active coupons.
- `routes/reports.js` — serves dashboard, GST reconciliation, pricing preview, and keyed export endpoints.
- `lib/coupons.js` — normalizes, looks up, validates, calculates, and lists coupons from config.
- `lib/dates.js` — formats today's date, normalizes date keys, and derives fiscal years.
- `lib/inventory.js` — finds products, checks and adjusts stock, and summarizes inventory.
- `lib/invoice.js` — computes invoice figures and renders printable invoice HTML.
- `lib/ledger.js` — lists customers, charges or reverses Khata orders, and records settlements.
- `lib/orders.js` — adds, finds, lists, and cancels orders.
- `lib/pricing.js` — calculates subtotals, discounts, and checkout totals using tax helpers.
- `lib/reports.js` — builds dashboard summaries and compares invoice figures with saved order totals.
- `lib/store.js` — reads/writes the JSON store and appends audit entries.
- `lib/tax.js` — resolves item GST rates and splits GST into CGST and SGST.

## Commands
- Start the app: `npm start` (runs `node server.js`).
- Run tests: `node --test` (Node's built-in test runner). The current `npm test` script is a placeholder that exits with an error.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests must never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
- Invoice total and GST breakdown do not match what the customer was billed.
- Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
