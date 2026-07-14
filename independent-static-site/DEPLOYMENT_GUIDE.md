# SINDCOM — Deployment Guide

Target: any traditional Apache hosting account with `public_html`-style file
access (Hostinger, GoDaddy, generic cPanel, etc.). No build step, no
database, no server-side language required — this is a pure static site.

---

## 0. What you're deploying

Either:
- **`public_html_ready.zip`** (recommended — upload once, extract on the server), or
- **The contents of `public_html_ready/`** uploaded individually via FTP/File Manager.

Either way, **upload the *contents* of the folder, not the folder itself.**
`index.html` must end up directly inside `public_html/`, not inside a
`public_html/public_html_ready/` subfolder — a wrapper folder is the single
most common static-site deployment mistake and will make every page 404.

---

## 1. Back up current hosting before touching anything

1. In your host's control panel (cPanel/hPanel/GoDaddy dashboard), find the
   File Manager or FTP access for the account.
2. **Download a full copy of the current `public_html/` contents to your own
   computer** before changing anything — even if the current site is the
   old Webflow export or something else entirely. This is your rollback
   copy (see §7).
3. If the host offers one-click backups (most cPanel hosts do, under
   "Backup" or "Backup Wizard"), also trigger a full account backup and
   wait for it to complete before proceeding.
4. If a database exists on the account from a previous site, back it up too
   even though this static site doesn't use one — don't assume it's unused
   by something else on the account.

## 2. Upload the files

**Option A — File Manager + zip (recommended, fewer steps):**
1. Log into cPanel/hPanel → File Manager, navigate to `public_html/`.
2. If `public_html/` isn't empty, clear out anything you don't want replaced
   (after confirming your backup in §1 is good).
3. Upload `public_html_ready.zip` into `public_html/`.
4. Right-click the uploaded zip → **Extract**. Make sure it extracts *into*
   `public_html/` directly (most File Managers do this correctly by
   default when the zip has no top-level wrapper folder, which this one
   doesn't — see §0).
5. Delete the uploaded `.zip` file afterward (optional, just housekeeping).
6. Confirm in the file listing that `public_html/index.html` exists — not
   `public_html/public_html_ready/index.html`.

**Option B — FTP/SFTP:**
1. Connect with an FTP client (FileZilla, Cyberduck, etc.) using the
   credentials from your hosting control panel.
2. Navigate to `public_html/` on the remote side.
3. Upload every file and folder from inside `public_html_ready/` (not the
   `public_html_ready` folder itself) — `index.html`, `404.html`,
   `.htaccess`, `robots.txt`, `sitemap.xml`, and the `css/`, `js/`,
   `images/`, `fonts/` folders, directly into `public_html/`.
4. **`.htaccess` starts with a dot and is hidden by default in most FTP
   clients and OS file browsers** — make sure your client is set to show
   hidden files, or it will silently skip uploading it.
5. Confirm file count/sizes roughly match what's in `public_html_ready/`
   locally (140 files, ~44 MB) once the transfer finishes.

## 3. Where `index.html` must be located

Directly at `public_html/index.html`. If your hosting account serves the
domain from a subdirectory (uncommon, but some resellers/addon-domain setups
do this), `index.html` needs to be at the root of *that* directory instead —
check your host's domain-to-folder mapping if the site doesn't load after
upload.

## 4. Configure the domain

- If `sindcom.com.mx` is already pointed at this hosting account (existing
  DNS A/CNAME records), no DNS change is needed — just uploading the files
  is enough.
- If this is a new host, update the domain's nameservers or DNS records at
  the registrar to point to the new host, per that host's instructions.
  DNS propagation can take up to 24–48 hours.
- `.htaccess` in this project is configured to force both **HTTPS** and the
  **`www` subdomain** as canonical (`https://www.sindcom.com.mx/`), matching
  every internal link, the sitemap, and every page's canonical/OG tags. If
  the domain should actually be non-www, see the comment block in
  `.htaccess` — it explains exactly what to change (one rewrite rule, plus
  a find-and-replace in `robots.txt`/`sitemap.xml`/the HTML `<link
  rel="canonical">` and `og:url` tags).

## 5. Verify SSL

1. Most hosts (Hostinger, GoDaddy, cPanel with AutoSSL) provision a free
   Let's Encrypt certificate automatically once DNS is pointed correctly —
   check your host's SSL/TLS section in the control panel and confirm a
   certificate is **issued and active** for both `sindcom.com.mx` and
   `www.sindcom.com.mx` before relying on the HTTPS redirect.
2. **Important ordering:** `.htaccess` unconditionally redirects HTTP →
   HTTPS. If you enable this before a valid certificate is active, visitors
   will hit a browser security warning instead of the site. If you're
   unsure whether the certificate is ready, temporarily comment out the
   "Force HTTPS" block in `.htaccess` (lines are clearly marked), confirm
   the cert is active, then re-enable it.
3. Once live, verify with a browser: visit `http://sindcom.com.mx/` (no
   `https`, no `www`) and confirm it redirects all the way to
   `https://www.sindcom.com.mx/` with a valid padlock and no warnings.

## 6. Clear hosting cache

- If the host uses a server-side cache or CDN layer (e.g. LiteSpeed Cache,
  Cloudflare, a cPanel "Cache Manager" plugin), clear/purge it after
  uploading — otherwise visitors (and you, testing) may see a stale version
  of a previous site for a while.
- Clear your own browser cache / use a private/incognito window when
  testing, for the same reason.

## 7. Test the site after deployment

Go through this checklist on the live domain:

- [ ] `https://www.sindcom.com.mx/` loads `index.html` with no browser
      console errors (open DevTools → Console on desktop to check)
- [ ] `http://sindcom.com.mx/` (no https, no www) redirects correctly to
      `https://www.sindcom.com.mx/`
- [ ] Every nav link works: Inicio, Nosotros, Catálogo, Contacto
- [ ] Mobile menu opens/closes correctly on an actual phone or a narrow
      browser window
- [ ] Images load on every page (no broken-image icons)
- [ ] The contact page's email and phone links actually open a mail client
      / dialer when tapped on a phone
- [ ] Visiting a nonexistent URL (e.g.
      `https://www.sindcom.com.mx/this-page-does-not-exist`) shows the
      custom 404 page with a **404 HTTP status** (check via browser
      DevTools → Network tab, not just the visual page — some hosts
      misconfigure `ErrorDocument` to return 200)
- [ ] `https://www.sindcom.com.mx/robots.txt` and
      `https://www.sindcom.com.mx/sitemap.xml` both load
- [ ] Favicon shows correctly in the browser tab
- [ ] Test on at least one real mobile device, not just a resized desktop
      browser window

## 8. How to roll back if necessary

1. If something goes wrong after deployment, restore the backup you made in
   §1: re-upload the previous `public_html/` contents (or use your host's
   one-click backup restore feature if you triggered one).
2. If only specific files are wrong (not a full rollback), you can replace
   individual files from `public_html_ready/` again — every file here is
   static and stateless, so re-uploading is always safe and has no
   side effects (no database migrations, no cache warm-up needed beyond
   §6).
3. Keep `independent-static-site/` and `public_html_ready.zip` around
   locally (or in this repository) as the known-good source — don't delete
   them after a successful deploy, in case you need to redeploy later.
