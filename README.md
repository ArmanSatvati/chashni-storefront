# Chashni · چاشنی

**Full-stack Persian RTL storefront for chocolate, coffee, and specialty snacks.**

[Open the live catalog demo](https://armansatvati.github.io/chashni-storefront/) · [Portfolio release](https://github.com/ArmanSatvati/chashni-storefront/releases/latest) · [Persian operations guide](OPERATIONS.fa.md)

[![Storefront checks](https://github.com/ArmanSatvati/chashni-storefront/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ArmanSatvati/chashni-storefront/actions/workflows/ci.yml)

[![Chashni storefront screenshot showing the Persian homepage, navigation, and product photography](docs/assets/chashni-home.png)](https://armansatvati.github.io/chashni-storefront/)

Chashni models an Iranian specialty food shop from product discovery through order fulfillment. It uses Next.js, React, TypeScript, Tailwind CSS, and SQLite.

## What to try

| Preview | What you can do |
| --- | --- |
| [Live catalog](https://armansatvati.github.io/chashni-storefront/) | Browse categories, search in Persian or English, open a product page, and check offers. The demo uses sample products and runs in the browser. |
| Full app on your machine | Save products, add items to a cart, place a guest order, try simulated payment, and follow the order through fulfillment in the admin panel. |

## Engineering highlights

| Area | Implementation |
| --- | --- |
| Discovery | Persian and English search, category and price filters, stock and offer filters, related products, discounts, and a browser-local saved list. |
| Checkout | Address and phone validation, delivery fees and estimates, delivery notes, order review, and a configurable minimum merchandise subtotal. |
| Inventory and pricing | The server recalculates prices and delivery fees. SQLite transactions reserve stock and deduplicate checkout submissions. |
| Payments | Simulated payments, cash on delivery, and a Zarinpal adapter with server-side verification, retry handling, and payment reconciliation. |
| Fulfillment | Order status history, tracking codes, private delivery details, order filters, and CSV export that omits customer contact information. |
| Catalog operations | Product editing, stock and price controls, allergen and expiry fields, and validated image uploads stored as WebP. |

### Where to start in the code

- [Checkout action](src/app/checkout/actions.ts) validates the shipping quote and passes the order to the persistence layer.
- [Commerce database](src/lib/commerce-db.ts) manages stock reservations, orders, status history, and payment state in SQLite.
- [Payment orchestration](src/lib/order-payment.ts) and the [Zarinpal adapter](src/lib/zarinpal.ts) reconcile the gateway response with the stored order.
- [Admin panel](src/app/admin/page.tsx) covers order lookup and inventory, with an [authenticated export route](src/app/admin/orders/export/route.ts).
- [Tests](tests/) cover duplicate submissions, expiry, payment callbacks, stock edits, search, image handling, and order export privacy.

## Run locally

Requires **Node.js 24** and npm.

```sh
git clone https://github.com/ArmanSatvati/chashni-storefront.git
cd chashni-storefront
npm ci
```

Create `.env.local` from `.env.example` with `Copy-Item .env.example .env.local` in PowerShell or `cp .env.example .env.local` on macOS and Linux.

```sh
npm run dev -- --webpack
```

1. Open [localhost:3000](http://localhost:3000) and add a product to your cart.
2. Enter fictional delivery information and place the order. The default `demo` mode uses sample inventory and a separate SQLite database. Try a successful or failed payment on the simulation page.
3. Set `CHASHNI_ADMIN_PASSWORD` in `.env.local` to a private password of at least 16 characters, restart the app, and open [localhost:3000/admin](http://localhost:3000/admin). Find the paid order, move it to packing, and enter a test tracking code. Return to the shopper’s receipt to see the status change.

## Verify and export

```sh
npm test
npm run lint
npm run build -- --webpack
npm run type-check
npm run demo:export
```

[GitHub Actions](https://github.com/ArmanSatvati/chashni-storefront/actions/workflows/ci.yml) runs the same checks for pushes to `main` and pull requests. The exporter generates the standalone [demo file](docs/index.html) from a built storefront and a temporary SQLite database seeded with sample products. GitHub Pages serves it from `main:/docs`.

## Deployment scope

Use the [Persian operations guide](OPERATIONS.fa.md) for runtime configuration, storage, and backups. The full application requires a Node.js host with a persistent writable volume for SQLite. A production rollout also needs verified product and seller data, HTTPS, a configured merchant account, and a real end-to-end payment and delivery test. See the [v4 release notes and design review](RELEASE-v4.md) for project decisions.

## Résumé entry

> Built Chashni, a Persian RTL e-commerce app with guest checkout, transactional stock reservations, server-side payment verification, order tracking, and catalog administration using Next.js, React, TypeScript, and SQLite.

[Live demo](https://armansatvati.github.io/chashni-storefront/) · [Source code](https://github.com/ArmanSatvati/chashni-storefront)
