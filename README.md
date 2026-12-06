# sgdev.es

A dark, one-page site for **sgdev.es**: the SGDev YouTube channel and three projects (Frond, Arbor, VPSAgent).

It is plain HTML, CSS and JavaScript with no build step, so it loads fast and is easy to host on an Ubuntu VPS.

## What is where

- `site/index.html`: every word on the page, the links, and the order of the sections.
- `site/styles.css`: the look (colours at the top: `--bg`, `--blue`, the three fonts).
- `site/main.js`: the moving parts: the ASCII `>_` in the hero (it follows the mouse), the stacking project cards, the about text that lights up as you scroll, and the terminal you open with `/`.
- `site/img/`: the project screenshots (`frond-site.jpg`, `arbor-app.jpg`, `vpsagent-site.jpg`, 1440x900) and the video thumbnails (`yt-<id>.jpg`, shorts as `short-<id>.jpg`).
- `site/favicon.svg`: the `>_` logo. `site/share.jpg`: the picture shown when someone shares the link.

## How to update the site

Ask your coding agent in plain words, for example "add my newest video to the channel section" or "replace the Arbor screenshot with this file". The parts it will touch:

- **Videos:** the `#channel` section in `site/index.html` (and the `videos` command in `site/main.js`). A thumbnail comes from `https://i.ytimg.com/vi/<video id>/maxresdefault.jpg`, a short's from `.../oar2.jpg`.
- **Projects:** the three cards in the `#work` section.
- **The numbers in the hero** (projects, videos, lessons): `hero__stats` in `site/index.html`.

Save, refresh the browser, and check it on a phone-sized window too.

## How to preview locally

You can simply open `site/index.html` in your browser, or run a tiny local server from this folder:

```bash
python3 -m http.server 8080 --directory site
```

Then visit `http://localhost:8080`.

## How to deploy on your Ubuntu VPS (behind Caddy / VPSAgent)

You have two easy options—pick whichever fits your VPS setup best:

### Option A: Serve the static files directly with Caddy (simplest)

Copy the `site/` folder onto your VPS (for example `/var/www/sgdev.es`) and add this to your VPS's Caddyfile:

```caddyfile
sgdev.es, www.sgdev.es {
    root * /var/www/sgdev.es
    encode zstd gzip
    file_server
}
```

### Option B: Run in Docker behind Caddy / VPSAgent

1. On your VPS, run:
   ```bash
   docker compose up -d --build
   ```
   This starts the site on port `8080` (you can change the port by running `PORT=3000 docker compose up -d`).

2. Point Caddy / VPSAgent for `sgdev.es` and `www.sgdev.es` to `localhost:8080`:
   ```caddyfile
   sgdev.es, www.sgdev.es {
       reverse_proxy localhost:8080
   }
   ```
