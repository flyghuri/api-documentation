# FlyGhuri API Documentation

Documentation site for the FlyGhuri flight API, published at <https://documentation.flyghuri.com>. It is a React single-page app built with Vite and TypeScript.

It covers 11 endpoints, from authentication and search to ticketing, voids and refunds. Each endpoint page has parameters, request samples (JSON, cURL, JavaScript, Python, PHP), a sample response, and error responses by status code.

## Run it

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Check types and build to `dist/` |
| `npm run preview` | Serve the build locally |
| `npm run import -- <file>` | Import samples from a Postman export |

## Configure it

Settings are in `.env`, which git ignores. Restart the dev server after changing it, and rebuild before deploying.

| Variable | Purpose |
| --- | --- |
| `VITE_GITHUB_URL`, `VITE_WHATSAPP_URL` | Header icons. Hidden while empty. |
| `VITE_BASE_PATH` | Set when the site is served from a sub-path, for example `/api/` |

The support email, phone number and website are in `src/config.ts`.

### Keep the API addresses private

The Introduction page shows blurred dummy text, and code samples use `https://YOUR_BASE_URL`. A blur can be removed with browser dev tools, so the real addresses must never reach the browser:

- Do not write them anywhere in `src/` or `public/`.
- Do not put them in a `VITE_` variable. Vite can publish those values in the site's JavaScript.

## Update the content

| To change | Edit |
| --- | --- |
| Endpoint descriptions, parameters and errors | `src/data/endpoints.ts` |
| Request and response samples | Import them from Postman, see below |
| Sidebar and page order | `src/nav.ts` |
| Introduction, booking flow, error handling, codes | `src/pages/guides.tsx` |
| Home page | `src/pages/Welcome.tsx` |
| Colors, font sizes and layout | `src/styles.css` |

### Import samples from Postman

```bash
npm run import -- "/path/to/API HUB.postman_collection.json"
```

This overwrites `src/data/examples.json`, so do not edit that file by hand. The script replaces credentials, tokens, passport numbers, ticket numbers, PNRs and booking IDs with placeholders. It stops without writing if a known credential would end up in the output.

**Never commit a raw Postman export.** It contains live credentials. `.gitignore` blocks the default file names.

If the collection has no saved response for Search, the script builds one from the Price response.

### Error responses

Error samples are generated from the `errors` list of each endpoint in `src/data/endpoints.ts`. Each tab shows the first error listed for that status code. A 422 error also needs `fields`, which becomes the `errors` object in the sample. The 401 sample on flight endpoints and all 429 samples are added automatically by `src/lib/errors.ts`.

### Add an endpoint

1. Add the request and a saved response to the Postman collection, then import it.
2. Add an entry to `src/data/endpoints.ts`. Its `id` is the request name in lowercase with dashes, so `PNR Split` becomes `pnr-split`.
3. Add the page to `src/nav.ts`, with `endpoint` set to the key of that entry.

The page, its route, search results and code samples are created from these.

## Deploy it

Every push to `main` deploys to <https://documentation.flyghuri.com> through `.github/workflows/deploy.yml`. GitHub builds the site, uploads it to the server, replaces `/var/www/documentation/dist`, checks the live site and posts the result to Slack. If the build fails, the live site is not touched. To deploy without a push, run the workflow from the **Actions** tab.

The workflow needs these repository secrets, under **Settings → Secrets and variables → Actions**. They are the same names `print-service` uses.

| Secret | Value |
| --- | --- |
| `EC2_HOST` | Server address |
| `EC2_USER` | SSH user, with passwordless `sudo` |
| `EC2_SSH_KEY` | Private SSH key of that user |
| `SLACK_WEBHOOK_URL` | Slack webhook. Optional: without it, the message is skipped. |

The `VITE_` settings for production are in the `env` section of the workflow, not in `.env`.

### Server setup

Needed once. nginx must serve `index.html` for unknown paths, otherwise reloading a page returns a 404:

```nginx
server {
    listen 80;
    server_name documentation.flyghuri.com;

    root /var/www/documentation/dist;
    index index.html;

    location /assets/ {
        try_files $uri =404;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location / {
        try_files $uri /index.html;
        add_header Cache-Control "no-cache";
    }
}
```

Then turn on HTTPS with `certbot --nginx -d documentation.flyghuri.com`.
