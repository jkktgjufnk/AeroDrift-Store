# AeroDrift — interactive product storefront

A responsive sneaker product page with animated product presentation, colour selection, BEFORE/AFTER transition, size guide, wishlist and shopping bag.

## Run locally

Open `index.html` in a modern browser, or run `python -m http.server 8000` from this folder and open `http://localhost:8000`.

## Features

- BEFORE / AFTER transformation state.
- Seven colour treatments from one optimized transparent WebP source image.
- Animated product float, orbit accents and desktop pointer parallax.
- Colour selection, feature details, size guide and size selection.
- Wishlist and shopping bag persist in this browser using local storage.
- Responsive desktop and mobile layouts; reduced-motion support.

## Publish

The repository includes a GitHub Actions workflow that publishes the root folder to GitHub Pages on every push to `main`. After the first run, check **Settings → Pages** and select **GitHub Actions** as the source if GitHub prompts for it.

The bag and wishlist are browser-side features. This is not yet a production checkout: live payments, customer accounts, stock, and server-side order management require a backend and payment-provider setup.


## Stage 3 — secure order backend

The order endpoint is prepared for Supabase. To activate order storage:

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Deploy `supabase/functions/create-order/index.ts` as the `create-order` Edge Function.
4. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as Edge Function secrets.
5. Add the project URL and public anon key to `config.js`.

The browser never receives the service-role key. Product price and available stock are checked in the database, not trusted from browser input. The sample product price and initial stock in the SQL are placeholders and must be changed to real values.

**Payments are not enabled yet.** Add a payment provider and verify its webhook before treating orders as paid. Add rate limiting and bot protection before opening public order submissions.


## Stage 4 — visual showcase

The storefront now includes a branded launch strip, a full-width editorial chapter, animated design typography, feature-detail cards, subtle reveal motion, and reading progress. The layout adapts to mobile and respects reduced-motion preferences.

## First-time GitHub Pages setup

The connected GitHub integration can push source files but cannot create the repository's Pages site. One repository owner action is required:

1. Open **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.

After that one-time setting, every push to `main` will deploy automatically through the included workflow.
