# Sinatra's Ocean

A navigable 3D map of 7,124 liked songs on Spotify, drawn as an ocean.

**Live:** https://rlin25.github.io/SinatrasOcean/

## How to read it

- **Seas are genres.** 13 hand-set seas (Hip Hop, Classical, Bass & Dubstep, …). Niche genres sink into pockets below broader ones, up to four layers deep, inferred from which genres travel together in the library.
- **Depth is calm.** Loud, high-energy songs float in the sunlight zone; quiet ones glow in the midnight zone.
- **Color is mood.** Amber is upbeat, seafoam neutral, cyan melancholy.
- **Each waveform is a song.** Its shape is generated from the song's energy, tempo, danceability, acousticness, speechiness and loudness. It is a fingerprint of those measurements, not the literal audio waveform.
- **Hollow bars** mean Spotify listed no genre, so the genre was inferred from the same artist's other songs, the artist's usual genre, or the song's sound.

Below the songs lies a seabed shaped by the data: sand on the flats, dark rock on the trench walls, with rippling light across it. Each sea sits in a trench as deep as its genres nest, its songs spread from just under the surface down toward the floor, and beyond the seas the floor falls away into an abyssal plain.

Above, the sky follows your local time: sunrise, day, dusk and night, with stars and the moon in its real phase. The sun keeps real hours but crosses the part of the sky the home view faces, so you can see it, with a glittering path of light on the water. Weather drifts on its own between clear, fair, cloudy and overcast; the clouds and the waves change together, from glassy swell to rough water with whitecaps. Light shafts fade at night and under heavy cloud.

Inside a sea or genre, its own subgenres are drawn in gold with dashed rings while neighbouring genres turn grey; songs outside the selection dim.

Seas are laid out by how much they share, so switching between distant genres is a longer voyage, passing through the crossover songs that bridge them.

## Controls

Click a sea to dive in · hover a song for details · double-click to travel to it · drag the depth gauge to change depth · click a playlist to light it up across the ocean.

| Keys | Action |
|---|---|
| Scroll or pinch | Zoom toward the pointer; keeps compounding the longer you scroll |
| `Tab`, then `Enter` | Move between seas and genres and open one |
| `W` `A` `S` `D` / arrow keys | Swim (hold `Shift` for faster) |
| `Q` / `E` | Sink / rise |
| `R` or `Backspace` | Rise one level |
| `[` / `]` | Voyage to the previous / next sea |
| `Esc` | Back to the full ocean |
| `/` or `Ctrl`+`K` | Search |
| `P` | Browse playlists |
| `Enter` | Open the hovered song |
| `Space` | Expand / minimize the card |
| `,` / `.` | Scrub the sky back / forward an hour |
| `0` | Sky back to the current time |
| `;` | Weather: clear, fair, cloudy, overcast, then back to drifting |
| `M` | Motion on / off (also stills the waves) |
| `?` | Shortcut list |

Song and playlist cards include Spotify's embedded player (full tracks when logged into Spotify in the browser, 30-second previews otherwise).

## Files

- `index.html` – the whole app (three.js r128 from cdnjs, no build step)
- `ocean.json` – the processed library: positions, genre pockets, audio features, playlists
- `pipeline/` – the Python script that built `ocean.json` from an [Exportify](https://exportify.app) export, plus the English display names and artist-genre fallbacks. Paths in the script are specific to the original machine.

Run locally with any static server, e.g. `python3 -m http.server`, then open http://localhost:8000.
