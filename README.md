# sgdev.es

Diego’s one-page site at **sgdev.es**: four main projects (Frond, Zoomies, LessPhone, VPSAgent), two smaller ones (Arbor, Night Photos), the marketing films and posts made for them, and the SGDev YouTube channel.

It is plain HTML, CSS and a little JavaScript with no build step. The 3D scenes are pictures and films rendered beforehand in Blender, so visitors need no 3D support.

## What is where

- `site/index.html`: every word on the page, the links, and the order of the sections.
- `site/styles.css`: the look. Each project's chapter has its own background, name size and picture position at `.chapter--<name>`.
- `site/main.js`: plays a scene as you scroll, and starts the opening film. Without it, or with reduced motion, every scene shows its last picture.
- `site/img/scene/`: `hero.mp4` and `herotall.mp4` (the opening film, wide and upright, with a `.webp` still each) and a folder of 48 pictures (`00.webp` to `47.webp`) per scene: `frond`, `zoomies`, `lessphone`, `vpsagent`, and `bye` (the dog at the end).
- `site/img/promo/`: the marketing. For each film: `<name>.mp4` (whole, with sound), `<name>-loop.mp4` (the short silent loop on the page) and `<name>.webp` (its first picture). `sketch-*` are rough LessPhone films, `post-*` are Frond posts.
- `site/img/`: `yt-<id>.jpg` (video thumbnails) and `icon-*` (the two side projects).
- `site/favicon.svg`, `site/assets/touch-icon.png`: the icon. `site/share.jpg`: the picture shown when someone shares the link.

The Blender source of the scenes is not in this public repository. It is kept in `~/sgdev-studio` on Diego’s server.

## How to update the site

Ask your coding agent in plain words, for example "add my newest video". The parts it will touch:

- **Videos:** the `#videos` section in `site/index.html`, newest first. The newest is the big one (`latest`), the others are rows in `list`. A thumbnail comes from `https://i.ytimg.com/vi/<video id>/maxresdefault.jpg`.
- **Promos:** the `#promos` section, and the same section again in `site/promos/index.html` (sgdev.es/promos). Change both. Before adding a Frond post, check its `status` in Frond’s `assets.json`: some may only be shown once Frond is open.
- **Main projects:** a `chapter` in `#projects`, its scene, and its tag in the opening film.
- **Smaller projects:** the `side` section.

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
