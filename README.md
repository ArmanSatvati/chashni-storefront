# Chashni · چاشنی

**A Persian, right-to-left storefront for chocolate, coffee, and specialty snacks.**

Chashni is a full-stack commerce portfolio project built with Next.js, TypeScript, React, and SQLite. A shopper can browse the catalog, save products, check delivery costs, check out as a guest, and track an order. An operator can maintain the catalog and inventory, check payments, and progress orders through fulfillment.

[Browser demo](docs/index.html) · [Persian operations guide](OPERATIONS.fa.md) · [Release and competitor review](RELEASE-v4.md)

![Chashni sample chocolate and coffee editorial photography](public/images/editorial/hero.webp)

## Try it

| Preview | What you can do |
| --- | --- |
| [Standalone browser demo](docs/index.html) | Open the file in a browser to explore the homepage, categories, search, product pages, offers, and help with embedded sample images. |
| Full local application | Run a guest checkout with test data, simulate payment, use the admin panel, and follow an order to shipping. |

### Run the full application

Requires **Node.js 24** and npm.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev -- --webpack
```

Open [http://localhost:3000](http://localhost:3000). Add a product to the cart, enter fictional delivery information, select shipping, and review the total. After placing the order, try the success or failure option on the test payment page. The default `demo` mode uses sample inventory and a separate SQLite database.

Set `CHASHNI_ADMIN_PASSWORD` in `.env.local` to a private password of at least 16 characters, restart the application, and open [http://localhost:3000/admin](http://localhost:3000/admin). Use the admin view to find the test order, move it to packing, and enter a test tracking code. Return to the shopper’s receipt to see the status change.

## Engineering highlights

| Area | Implementation |
| --- | --- |
| Discovery | Persian and English search, category and price filters, stock and offer filters, related products, discounts, and a browser-local saved list. |
| Checkout | Address and phone validation, delivery fees and estimates, optional delivery notes, order review, and a configurable minimum merchandise subtotal. |
| Inventory and pricing | Server-side validation of unit prices, shipping, and totals. SQLite transactions reserve stock and deduplicate checkout submissions. |
| Payments | Simulated payments, cash on delivery, and a Zarinpal integration with server-side verification, retry handling, and payment reconciliation. |
| Fulfillment | Order status history, tracking codes, private delivery details, order filters, and CSV export that omits customer contact information. |
| Catalog operations | Product editing, stock and price controls, allergen and expiry fields, and validated image uploads stored as WebP. |

### Where to start in the code

- [Checkout action](src/app/checkout/actions.ts) validates the shipping quote and passes the order to the persistence layer.
- [Commerce database](src/lib/commerce-db.ts) manages stock, orders, status history, and payment state in SQLite.
- [Payment orchestration](src/lib/order-payment.ts) and the [Zarinpal adapter](src/lib/zarinpal.ts) reconcile the gateway response with the stored order.
- [Admin panel](src/app/admin/page.tsx) covers order lookup and inventory, with an [authenticated export route](src/app/admin/orders/export/route.ts).
- [Tests](tests/) cover checkout integrity, duplicate submissions, expiry, payment callbacks, stock edits, search, image handling, and private order exports.

## Verification

```text
npm test
npm run lint
npm run build -- --webpack
npm run type-check
```

The GitHub Actions workflow runs the same checks for pushes and pull requests. The browser demo is generated from a built storefront and a temporary database seeded with sample products.

```text
npm run demo:export
```

## Portfolio publishing

The standalone catalog demo lives at `docs/index.html`. To publish it on GitHub Pages, push the repository, then set **Settings → Pages → Deploy from a branch → main → /docs**. The resulting URL can go in the repository’s About section and on a résumé. [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

The full application needs a Node.js host with a persistent writable volume for SQLite. A production rollout also needs verified product and seller data, HTTPS, a configured merchant account, and a real end-to-end payment and delivery test. The photos and product listings in this repository are samples. See the [operations guide](OPERATIONS.fa.md) for configuration and backups.

**Résumé entry**

> Built Chashni, a Persian RTL e-commerce application with guest checkout, transactional stock reservations, server-side payment verification, order tracking, and catalog administration. Stack includes Next.js, TypeScript, React, and SQLite.
