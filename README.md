# davidaronchick.com

Static personal site for David Aronchick, hosted on GitHub Pages with zero build tools, frameworks, or third-party scripts.

## Structure

- `index.html`: Page content, semantic markup, and all 124 talks.
- `talks.js`: Client-side multi-facet filtering, search highlighting, and combobox autocomplete.
- `style.css`: Responsive layout and typography.
- `assets/headshot.jpg`: Local headshot image.
- `CNAME`: Custom domain configuration (`davidaronchick.com`).

## Preview locally

```sh
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765/`.

## Add a talk

Copy one `<li class="talk-item">` block at the top of `<ol id="talk-list">` in `index.html`, update the date (`YYYY-MM-DD`), title, link, optional co-presenters, and location, and push to `main`.

## DNS records (for Wix or registrar DNS)

Point `davidaronchick.com` to GitHub Pages:

- Apex `@` `A`:
  - `185.199.108.153`
  - `185.199.109.153`
  - `185.199.110.153`
  - `185.199.111.153`
- Apex `@` `AAAA` (optional):
  - `2606:50c0:8000::153`
  - `2606:50c0:8001::153`
  - `2606:50c0:8002::153`
  - `2606:50c0:8003::153`
- `www` `CNAME`: `aronchick.github.io`
- Keep `keybase-site-verification` `TXT` if still using Keybase.
