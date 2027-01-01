# QAKit Website (GitHub Pages)

Multi-page product website, interactive User Guide, changelog, FAQ, and privacy policy for [QAKit](https://github.com/premnepak/qakit) **v2.2.0** — the all-in-one browser toolkit for QA engineers and web developers.

## Live URLs

- **Home:** `https://premnepak.github.io/qakitextension/`
- **Features:** `https://premnepak.github.io/qakitextension/features.html`
- **User Guide (Interactive Help):** `https://premnepak.github.io/qakitextension/help.html`
- **Changelog:** `https://premnepak.github.io/qakitextension/changelog.html`
- **FAQ & Support:** `https://premnepak.github.io/qakitextension/faq.html`
- **Privacy Policy:** `https://premnepak.github.io/qakitextension/privacypolicy.html`

## Files

- `index.html` — Landing page with v2.2.0 interactive preview, privacy-first YouTube promo video (`eJUDBHjoFBo`), What's New highlights, screenshot gallery with lightbox, and install links
- `features.html` — Detailed showcase of QAKit Workspace, all 10 Network Rules, Intercept Log, Inspection, Capture, Analytics, Page Audit, Developer Tools, Session, Utilities, and shortcuts
- `help.html` / `help.css` / `help.js` — Ported interactive User Guide from `premnepak/qakit` with client-side quick-jump search (`/` / `⌘K`), hash-routed sections, Previous/Next pager, Network Rules sub-navigation, and 34 screenshots
- `changelog.html` — Full release history from v2.2.0 back to v1.0.0
- `faq.html` — Categorized FAQ, Chrome/Edge/manual install guides, troubleshooting, and support cards
- `privacypolicy.html` — Standalone v2.2.0 Privacy Policy (including `declarativeNetRequestFeedback` and `IndexedDB` disclosures)
- `styles.css` — Shared responsive design system with cross-document view transitions, `light-dark()` theming, and accessible components
- `script.js` — Theme toggle, adaptive popover navbar, accessible tab switcher, YouTube facade loader, native `<dialog>` screenshot lightbox, and scroll-reveal fallback
- `assets/` — Brand icons, promo artwork, `screenshots/` (6 × 1280×800), and `help/` (34 guide captures)

## GitHub Pages Setup

1. Open the repository on GitHub.
2. Go to **Settings -> Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select the `main` branch and the `/ (root)` folder.
5. Save the settings.
