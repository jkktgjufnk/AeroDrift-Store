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
