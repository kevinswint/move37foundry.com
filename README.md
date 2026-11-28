# move37foundry.com

Static site for Move 37 Foundry LLC: home, support and privacy pages. Plain HTML, CSS and one small script (`assets/board.js`, the playable Go board and scroll reveals). No build step, no cookies, analytics or third-party requests: the privacy page promises this, so keep it true.

## Preview locally

```bash
python3 -m http.server 8737 --directory ~/Development/move37-site
```

Then open http://localhost:8737. Pages use root-relative paths (`/assets/...`), so opening the files directly from disk won't load the styles.

## Hosting: GitHub Pages

The repo is served by GitHub Pages from the `main` branch root. `CNAME` holds the custom domain and `.nojekyll` turns off Jekyll processing.

DNS for move37foundry.com is managed in Squarespace (Domains → move37foundry.com → DNS). Remove the Squarespace default A records, then add:

| Host | Type | Data |
|---|---|---|
| @ | A | 185.199.108.153 |
| @ | A | 185.199.109.153 |
| @ | A | 185.199.110.153 |
| @ | A | 185.199.111.153 |
| www | CNAME | kevinswint.github.io |

After DNS resolves, turn on **Enforce HTTPS** in the repo's Settings → Pages.

## Email

The site lists `hello@move37foundry.com`. It only works once email forwarding for that address is set up in Squarespace (Domains → move37foundry.com → Email → Email forwarding), pointing to the inbox that should receive it.

## Before publishing an app

App Store Connect asks for a privacy policy URL and a support URL: use https://move37foundry.com/privacy.html and https://move37foundry.com/support.html. If the app collects any personal data, add a section for it to `privacy.html` and update the "Last updated" date before release.
