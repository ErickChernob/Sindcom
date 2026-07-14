# SINDCOM — Migration Notes

This directory (`independent-static-site/`) is a fully independent, framework-free
copy of the SINDCOM website. It is decoupled from Webflow's hosting, runtime
JS, and CDN, and is ready to be uploaded directly into an Apache `public_html`
directory. The original Webflow export at the repository root was **not**
modified — everything here was built as a separate copy, so the migration is
fully reversible.

No React/Vue/Angular/Next/Astro, no Node.js/npm, no bundler, and no build
step were introduced. The site runs by opening the HTML files directly or by
copying the folder as-is onto any static/Apache host.

---

## 1. Removed Webflow dependencies

| Removed | Why |
|---|---|
| `js/webflow.js` (Webflow's compiled interactions/runtime bundle, ~1.9 MB) | Replaced with two small vanilla-JS/CSS-only mechanisms (see §2). No page depended on any other part of this bundle (no tabs/sliders/dropdowns/accordions are used on the 5 live pages). |
| jQuery 3.5.1 loaded from `https://d3e54v103j8qbb.cloudfront.net/...` (Webflow's own CDN, site-ID-pinned URL) | `webflow.js` was jQuery's only consumer on this site; removing both together meant jQuery didn't need to be replaced with a self-hosted copy at all — one less dependency, zero jQuery anywhere in the final site. |
| Google WebFont Loader (`ajax.googleapis.com/.../webfont.js` + the `WebFont.load(...)` call + the two `fonts.googleapis.com`/`fonts.gstatic.com` `<link rel="preconnect">` tags) | Replaced with a self-hosted `css/fonts.css` (see §5). Raleway no longer requires any runtime network call. |
| `data-wf-page`, `data-wf-site` attributes on `<html>` | Webflow's internal page/site IDs; no runtime use once Webflow hosting/JS are gone. |
| `<meta name="generator" content="Webflow">` | Cosmetic. |
| `<!-- This site was created in Webflow -->` / "Last Published" HTML comments | Cosmetic. |
| `data-animation`, `data-easing`, `data-easing2`, `data-w-id`, `data-duration` on the navbar | These configured `webflow.js`'s nav component specifically; the replacement `js/nav.js` doesn't need them. **`data-collapse="medium"` was kept** — `css/webflow.css`'s `.w-nav[data-collapse='medium']` breakpoint rule still selects on it, and `js/nav.js` also reads it to find navbars, so removing it would have broken the mobile-menu CSS. |
| `action="/.wf_auth"` + `method="post"` on `401.html`'s password form, plus its hidden `WF_FORM_VALUE_*` inputs and onload script | Posted to a Webflow-hosting-only endpoint that does not exist here. The form is now inert (no action/method, submit button disabled) instead of silently failing against a broken URL. See §6 for why this page exists at all. |
| Webflow Ecommerce cart/checkout forms' functional wiring (`data-node-type="commerce-*"` forms on `checkout.html`, `paypal-checkout.html`, `detail_category.html`, `detail_product.html`; the "Place Order" pseudo-buttons) | See §6 — these live on pages that were never part of the real site. |

Nothing was removed from `css/webflow.css`, `css/normalize.css`, or
`css/sindcom.webflow.css` — all three are byte-for-byte copies of the
original. Per the migration brief's instruction to prioritize fidelity over
cleanup at this stage, `webflow.css`'s unused component styles (Ecommerce,
tabs, sliders, dropdowns, lightbox — none of which the 5 live pages use)
were intentionally left in place rather than pruned; see §7.

---

## 2. Replaced interactions

### Mobile navigation (hamburger menu)
- **Before:** `webflow.js` + jQuery toggled the menu via a `data-w-id`-keyed
  interaction.
- **After:** `js/nav.js` — framework-free, ~70 lines. It toggles the exact
  same `data-nav-menu-open` attribute and `.w--open` class that
  `css/webflow.css`'s existing selectors (`[data-nav-menu-open]`,
  `.w-nav-button.w--open`, `.menu-button.w--open`) already expect, so no CSS
  had to change. Added on top: keyboard activation (Enter/Space), closes on
  outside click, closes on `Escape`, closes automatically if the viewport is
  resized past the 991px breakpoint, and proper `role="button"`/
  `aria-expanded`/`aria-controls` attributes (the original had none).
- **Progressive enhancement:** the nav link list is a plain, always-visible
  `<nav>` element in the HTML; without JavaScript the "hamburger" button
  simply won't respond, but every link is still present and reachable in the
  document (not injected by JS), and at desktop widths the menu is visible
  without any JS at all (pure CSS breakpoint).

### Page-load fade-in animations (hero on `index.html`; header + first
content section on `nosotros.html`/`contacto.html`; first content section on
`catalogo.html`)
- **Before:** Webflow shipped these elements with inline
  `style="opacity:0; transform:translate3d(...)"` and animated them via
  `webflow.js`'s legacy interactions engine once jQuery finished loading.
  The original migration audit (previous phase) flagged this as a
  **high-risk item**, because no `data-w-id` or embedded interaction JSON
  was present anywhere in the exported HTML for these specific elements —
  it looked like the trigger configuration might be missing from the
  export entirely.
- **What actually happens (verified this session):** self-hosting a
  byte-identical copy of the pinned jQuery build (confirmed via matching
  SHA-256 against the original `integrity` attribute) and running the
  original `webflow.js` in a real headless browser showed the elements
  **do** fade in correctly — Webflow's legacy IX engine handles this class
  of animation generically, without needing a `data-w-id`. The earlier
  "broken" read was an artifact of this sandbox's network policy blocking
  the jQuery CDN during that first test, not a real defect in the site.
  This corrects that earlier finding.
- **After:** replaced with pure CSS `@keyframes` (`css/custom.css`:
  `reveal-left`, `reveal-up`, `reveal-scale`, `reveal-fade`, plus
  `reveal-d1`/`d2`/`d3` delay modifiers). Timing (delay/duration) was
  reverse-engineered by sampling the original's live `getComputedStyle()`
  values at 20–25ms intervals in a headless browser, since no exact
  duration/easing config could be read from the export directly:
  - `index.html` hero: heading at 0.3s delay, paragraph at 0.6s, button at
    0.8s (all 0.6s duration, fade + slide from the left, matching the
    original's `translate3d(-25px,...)`); hero image at 0.6s delay / 0.95s
    duration (fade + scale from 0.95, matching the original).
  - `nosotros.html`/`contacto.html` header `<h1>`: 0.3s delay, fade + slide
    up (matching the original's `translate3d(0,25px,...)`).
  - Content-section wrappers (simple `opacity:0`, no transform in the
    original): 0.3s delay, plain fade.
  - These are close approximations, not frame-exact reproductions of
    Webflow's original easing curve — the **resting/final visual state is
    identical** in every case (fully visible, no residual transform), which
    is what matters for fidelity; only the transition itself may look
    very slightly different in timing.
- **Why CSS instead of JS:** this is strictly more robust than the
  original. A pure `@keyframes` animation with `animation-fill-mode: both`
  degrades gracefully — if a browser doesn't support CSS animations at all,
  the affected elements simply render at full opacity immediately (no
  inline `opacity:0` base state exists outside the animation itself), which
  satisfies the progressive-enhancement requirement far better than the
  original's JS-dependent approach ever did (where a JS failure would have
  left content stuck invisible). A `@media (prefers-reduced-motion: reduce)`
  rule also disables the animation for users who've asked for it.

### Everything else (hover states, dropdown/menu highlighting via `w--current`,
responsive layout)
- No change needed — these were already pure CSS in the original export and
  carried over unmodified.
- Tabs, sliders, accordions, lightbox: **not used anywhere on the 5 live
  pages.** `css/webflow.css` ships generic styles for these components (see
  §7) but no live page instantiates them, so nothing needed replacing. One
  exception: `detail_product.html` (an orphan/excluded page, see §6) has a
  Webflow Tabs component with three empty panes; its click-to-switch
  behavior was **not** reimplemented since the page carries no real content
  and isn't part of the live site's navigation.

---

## 3. External dependencies that remain

**None required at runtime.** After this migration:
- Fonts: fully self-hosted (`fonts/Inter-*.woff` — already local in the
  original export — plus two newly self-hosted `fonts/Raleway-*.woff2`
  files, see §5).
- JavaScript: fully self-hosted (`js/nav.js` only; no jQuery, no CDN).
- CSS: fully self-hosted.
- Images: fully local (the original export never referenced Webflow's
  asset CDN either).
- No analytics, tracking pixels, Meta Pixel, embedded maps, video embeds,
  or third-party widgets exist anywhere in the source project — the audit
  in the previous phase confirmed this, and nothing has changed. There was
  nothing here to preserve or remove under rule 6.
- No WhatsApp integration exists in the source project (confirmed again
  this session) — `contacto.html`'s email/phone block was migrated as-is,
  per your explicit answer in this phase not to add new WhatsApp
  functionality that wasn't already there.

---

## 4. Files that must be reviewed manually

- **`independent-static-site/css/webflow.css`, `normalize.css`,
  `sindcom.webflow.css`** — copied verbatim, unreviewed for line-level
  content beyond what the previous audit already covered. Per the "don't
  aggressively optimize yet" instruction, no rules were removed even where
  they're demonstrably unused (Ecommerce/tabs/sliders/dropdowns/lightbox
  component CSS). A follow-up cleanup pass should re-confirm usage across
  every page/breakpoint before trimming anything.
- **The 7 orphan pages** (`401.html`, `checkout.html`, `paypal-checkout.html`,
  `order-confirmation.html`, `detail_category.html`, `detail_product.html`,
  `detail_sku.html`) — kept per your explicit instruction as *inert* static
  pages rather than excluded outright. Broken form actions, empty
  Webflow-CMS-bound product/list cards, and irrelevant leftover template
  content (a "we're open for takeaway & delivery" banner and a `YumYum.png`
  food-delivery mascot graphic from the original Webflow Ecommerce starter
  template — unrelated to SINDCOM) were removed from `detail_category.html`
  and `detail_product.html`; everything else on these 7 pages was left
  as close to the original as possible. They are `noindex, nofollow` via
  both a `<meta name="robots">` tag and `robots.txt`, and are not linked
  from any live page's navigation — recommend a final decision on whether
  to keep them in production at all, or to delete them outright in a later
  cleanup pass. **`detail_product.html`'s Webflow Tabs component** (three
  empty "Description / Additional Information / Reviews" panes) is present
  but non-interactive — flagged above in §2.
- **`.htaccess`** — the HTTPS/www canonicalization rules assume
  `https://www.sindcom.com.mx/` as the canonical URL, taken directly from
  the URL you provided this session. The commented-out extension-less URL
  fallback block (for `/nosotros` → `nosotros.html`) needs a decision: it
  could not be verified against the live Webflow site's actual public URL
  format from this environment (this sandbox's network policy blocks
  `sindcom.com.mx` outright). If the live site currently serves clean,
  extension-less URLs and they're indexed/linked externally, uncomment that
  block before going live so those URLs keep working; if the live site
  already uses `.html` extensions (matching this project's own internal
  links), leave it as-is.
- **Two pre-existing `<h1>` elements on `index.html`** (`.hero-h1` and
  `.cta-heading`) — present in the original Webflow export too, not
  introduced by this migration. Left unchanged since fixing heading
  hierarchy would be a content/structure decision, not a Webflow-decoupling
  one, but flagged here per good practice.
- **Brand-logo strip on `catalogo.html`** (`images/m1.png`–`m17.png`) — all
  17 images still have empty `alt=""` (unchanged from the original). Left
  empty rather than guessing brand names; recommend the client supply the
  actual brand names so real `alt` text can be added.

---

## 5. Deployment requirements

1. Copy the entire contents of `independent-static-site/` (not the folder
   itself) into the host's `public_html/` (or equivalent) directory.
2. No build step, no `npm install`, no server-side language required —
   pure static files. PHP is not used or required.
3. Apache with `mod_rewrite` and `mod_negotiation`/`mod_autoindex` available
   is assumed for `.htaccess` to take effect; if `mod_rewrite` isn't
   enabled, the HTTPS/www redirects in `.htaccess` simply won't run (the
   `<IfModule>` guard prevents a server error either way) — confirm with
   the hosting provider (Hostinger/GoDaddy shared hosting both support
   `mod_rewrite` by default).
4. Confirm the canonical domain: `.htaccess`, `robots.txt`, `sitemap.xml`,
   and every page's `<link rel="canonical">`/`og:url` tag currently assume
   `https://www.sindcom.com.mx/` (taken from the URL provided this
   session). If the real canonical host differs, these all need a
   find-and-replace before go-live.
5. `ErrorDocument 404 /404.html` is configured in `.htaccess` — verify
   Apache actually serves it with a real `404` HTTP status (not `200`) after
   deployment; some hosts silently rewrite `ErrorDocument` behavior.
6. TLS/HTTPS certificate must be active on the host before the forced
   HTTPS redirect in `.htaccess` is enabled, or visitors will hit a
   certificate error instead of the site.

---

## 6. Known limitations

- **Fade-in animation timing is an approximation**, not a byte-for-byte
  reproduction of Webflow's original easing curve (see §2). The resting
  visual state is identical; the transition itself may differ by a small,
  likely-imperceptible amount.
- **The 7 orphan Webflow Ecommerce/CMS template pages carry no real
  content** and were never fully functional even on the original Webflow
  export (empty CMS bindings, no connected backend). They've been made
  inert rather than deleted per your instruction, but they don't represent
  real SINDCOM functionality — anyone landing on `checkout.html` still sees
  an empty, non-submittable checkout form, for example. This is
  intentional, not a bug introduced by this migration.
- **No WhatsApp, analytics, or third-party integrations exist** because
  none existed in the source project — this migration did not add or
  invent any, per your instruction to leave contact info as-is.
- **`css/webflow.css` still ships a large amount of unused component CSS**
  (Ecommerce, tabs, sliders, dropdowns, lightbox) intentionally left
  in place this phase per the "don't aggressively optimize yet" instruction.
  A later cleanup pass should re-verify usage across every live page and
  breakpoint before trimming it.
- **65 MB of images are included**, roughly a third of which (121 of 236
  files, ~22 MB) are not referenced by any page — again left in place this
  phase per the same "don't optimize yet" instruction; flagged for a later
  cleanup/optimization pass.
- **The extension-less clean-URL fallback in `.htaccess` is disabled by
  default** pending confirmation of the live site's actual URL format (see
  §4).

---

## 7. Pages and breakpoints tested

All testing was done with a headless Chromium browser (Playwright) serving
both the original export and the new `independent-static-site/` locally
side-by-side, plus static review of every remaining page.

**Live pages, verified at desktop (1440px), tablet (810px), and mobile
(390px) viewports, screenshotted against the original for comparison:**
- `index.html`
- `nosotros.html`
- `catalogo.html`
- `contacto.html`

**Functionality verified in-browser:**
- Mobile nav hamburger toggle (open/close, matches original's visual
  open/closed states)
- Page-load fade-in animations fire and settle at full opacity/no-transform
  (see §2 for the methodology used to confirm the original's real
  behavior, since it could not simply be assumed from the exported HTML
  alone)
- No JavaScript console/page errors on any of the 4 live pages plus
  `404.html`

**Reviewed statically only (not screenshotted at every breakpoint):**
- `404.html` — content and link fixes verified by inspection.
- The 7 orphan pages — reviewed for absence of broken form submissions/dead
  `href="#"` links; not pixel-compared against the original since they
  carry no real content and aren't part of the live site.

**Not verified in this session (recommend before/at go-live):**
- Real cross-browser testing (Safari/Firefox/older Android) beyond
  Chromium.
- A real physical mobile device (touch-specific behavior, iOS Safari
  quirks).
- The live production domain/HTTPS/`.htaccess` behavior on the actual
  Hostinger/GoDaddy host — `.htaccess` rules were written correctly per
  Apache documentation but not exercised against a real Apache instance in
  this sandboxed environment.
