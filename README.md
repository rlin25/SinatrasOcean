# Sinatra's Ocean

A navigable 3D ocean of 6,560 liked songs, organized by genre, mood and energy. Make one from your own Spotify Liked Songs, share it, and explore other listeners' oceans.

**Live:** https://rlin25.github.io/SinatrasOcean/

The home page is Sinatra's own ocean, with his 250 playlists and their koans. Anyone can make their own from the menu under the title.

## Making your own ocean

1. Open [exportify.net](https://exportify.net) and sign in with Spotify.
2. Find **Liked Songs** (the first row) and press **Export**. It downloads one CSV file.
3. On the site, choose **Make Your Own** from the menu under the title and drop that file in.

Your ocean is built in your browser in a few seconds and saved there. Nothing is uploaded until you choose **Share**.

Why Exportify rather than a "Connect with Spotify" button: since February 2026, Spotify limits new apps to 5 named users unless the developer is a business with 250,000 monthly users, and no longer gives new apps the energy and mood measurements the ocean uses for depth and color. Exportify still exports both.

## How an ocean is charted

- **Seas are genres.** Spotify's genre names are mapped onto 13 shared seas (Hip Hop, Classical, Bass & Dubstep, …), so oceans are comparable. A sea holding more than 40% of a library splits into its biggest subgenres; tiny seas merge into "Other shores".
- **Niche genres sink** into pockets below broader ones, inferred from which genres travel together in the library.
- **Depth is calm** (energy), **color is mood** (valence), and **each waveform is a song**, drawn from its audio features.
- **Songs without a genre** take their artist's other songs' genre, then a known artist genre, then the genre of the songs that sound most like them. They're drawn with hollow bars.
- The same library always produces the same ocean.

## Sharing and the gallery

**Share** uploads the built ocean (no Spotify account details) and gives you a link. Ticking "Show it on the gallery wall" adds it to the public gallery. There are no accounts: your browser keeps an edit key, and you get a one-time recovery link for other devices.

Sharing needs the gallery server in `worker/`, a Cloudflare Worker with R2 storage and a D1 database. See [DEPLOY.md](DEPLOY.md). Until it's deployed, the site works for building and exploring your own ocean.

The claude.ai preview of this page can build oceans but can't reach the gallery, so it links to the full site for sharing.

## Controls

| Keys | Action |
|---|---|
| Scroll or pinch | Zoom toward the pointer |
| `Tab`, then `Enter` | Move between seas and genres and open one |
| `W` `A` `S` `D` / arrow keys | Swim (hold `Shift` for faster) |
| `Q` / `E` | Sink / rise |
| `R` or `Backspace` | Rise one level |
| `[` / `]` | Voyage to the previous / next sea |
| `Esc` | Back to the full ocean, or close a panel |
| `/` or `Ctrl`+`K` | Search |
| `,` / `.` | Scrub the sky back / forward an hour |
| `0` | Sky back to the current time |
| `;` | Weather: clear, fair, cloudy, overcast, then drifting |
| `M` | Motion on / off |
| `C` | Clean view: hide the fish, gulls, kelp, coral, drifting specks and light shafts |
| `?` | Shortcut list |

## Files

- `index.html` – the app (three.js r128, no build step to run it)
- `generator.js` – builds an ocean from an Exportify CSV; runs in a Web Worker (and under Node for testing)
- `oceans.js` – saved oceans (IndexedDB), file reading, gallery calls, links
- `config.js` – the gallery server's address
- `ocean.json` – Sinatra's own ocean, built by `pipeline/` from his library
- `worker/` – the gallery server (Cloudflare Worker, R2, D1)
- `src/` and `build.py` – sources; `python3 build.py` regenerates `generator.js` and `index.html`

Run locally with any static server, e.g. `python3 -m http.server 8123`, then open http://localhost:8123. For the gallery locally: `cd worker && npm install && npx wrangler d1 execute sinatras-ocean --local --file schema.sql && npm run dev`, and set `config.js` to `http://localhost:8787`.
