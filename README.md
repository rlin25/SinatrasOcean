# Sinatra's Ocean

A navigable 3D map of 7,124 liked songs on Spotify, drawn as an ocean.

**Live:** https://rlin25.github.io/SinatrasOcean/

## How to read it

- **Seas are genres.** 13 hand-set seas (Hip Hop, Classical, Bass & Dubstep, …). Niche genres sink into pockets below broader ones, up to four layers deep, inferred from which genres travel together in the library.
- **Depth is calm.** Loud, high-energy songs float in the sunlight zone; quiet ones glow in the midnight zone.
- **Color is mood.** Amber is upbeat, seafoam neutral, cyan melancholy.
- **Each waveform is a song.** Its shape is generated from the song's energy, tempo, danceability, acousticness, speechiness and loudness. It is a fingerprint of those measurements, not the literal audio waveform.
- **Hollow bars** mean Spotify listed no genre, so the genre was inferred from the same artist's other songs, the artist's usual genre, or the song's sound.

Seas are laid out by how much they share, so switching between distant genres is a longer voyage, passing through the crossover songs that bridge them.

## Controls

Click a sea to dive in · hover a song for details · double-click to travel to it · **WASD** or **arrow keys** to swim, **Q/E** to sink and rise · **Rise** to come back up · **Search** for songs, artists, genres and playlists · click a playlist to light it up across the ocean.

Song and playlist cards include Spotify's embedded player (full tracks when logged into Spotify in the browser, 30-second previews otherwise).

## Files

- `index.html` – the whole app (three.js r128 from cdnjs, no build step)
- `ocean.json` – the processed library: positions, genre pockets, audio features, playlists
- `pipeline/` – the Python script that built `ocean.json` from an [Exportify](https://exportify.app) export, plus the English display names and artist-genre fallbacks. Paths in the script are specific to the original machine.

Run locally with any static server, e.g. `python3 -m http.server`, then open http://localhost:8000.
