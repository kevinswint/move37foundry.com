# move37foundry.com

Static site for Move 37 Foundry LLC: home, support and privacy pages. Plain HTML, CSS and one small script (`assets/m37.js`: the Go board, the answer timer and the scroll fades). No build step, no cookies, analytics or third-party requests: the privacy page promises this, so keep it true.

## The idea

The home page is deliberately quiet. A hairline Go board draws itself, a single black stone lands on the fifth line (AlphaGo's move 37 against Lee Sedol, 2016), and the visitor is invited to answer. Hovering or tapping the stone shows `p ≈ 1/10,000`, the odds AlphaGo gave of a human playing it. Answering shows how long the visitor took next to Lee Sedol's roughly fifteen minutes. Below, seven short notes are numbered 31 to 37. The legal name, Support and Privacy links stay in the footer because Apple's organization enrollment and App Store listings need them.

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

## Bank logins for our app

- `.well-known/apple-app-site-association` lets `https://move37foundry.com/plaid/oauth` open our iPhone app. Banks send people there after a login. Apple caches the file, so a change can take a day to reach phones. Removing it breaks bank logins.
- `plaid/oauth.html` is what shows if that link opens in a browser instead. Keep it free of scripts: the address can carry a one-time login reference.

## Before publishing an app

App Store Connect asks for a privacy policy URL and a support URL: use https://move37foundry.com/privacy.html and https://move37foundry.com/support.html. If the app collects any personal data, add a section for it to `privacy.html` and update the "Last updated" date before release.
