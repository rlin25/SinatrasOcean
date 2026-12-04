# Switching on the gallery

The site works without this: anyone can build their own ocean, and it's saved in their browser. These steps switch on **sharing and the gallery wall**, which need a small server. It runs on Cloudflare's free plan and takes about 10 minutes.

You need: a free [Cloudflare account](https://dash.cloudflare.com/sign-up) and Node.js 20 or newer.

## 1. Sign in and create storage

From the `worker` folder of this repo:

```sh
cd worker
npm install
npx wrangler login                          # opens a browser to sign in to Cloudflare
npx wrangler r2 bucket create sinatras-ocean
npx wrangler d1 create sinatras-ocean
```

The last command prints a `database_id`. Paste it into `worker/wrangler.toml`, replacing `REPLACE_WITH_YOUR_D1_ID`.

R2 may ask you to enable it in the Cloudflare dashboard first (R2 → Enable). The free tier needs a card on file but charges nothing within 10 GB, which is roughly 20,000 shared oceans.

## 2. Create the tables and secrets

```sh
npx wrangler d1 execute sinatras-ocean --remote --file schema.sql
npx wrangler secret put ADMIN_TOKEN         # paste a long random password: this unlocks the admin page
npx wrangler secret put SALT                # any random text: used to anonymise rate limits
```

## 3. Deploy

```sh
npx wrangler deploy
```

It prints the server's address, something like `https://sinatras-ocean.<your-subdomain>.workers.dev`.

## 4. Point the site at it

Put that address in `config.js` at the root of the repo:

```js
window.OCEAN_API = 'https://sinatras-ocean.<your-subdomain>.workers.dev';
```

Commit and push. GitHub Pages picks it up within a minute.

## Moderation

Open `https://sinatras-ocean.<your-subdomain>.workers.dev/admin` and sign in with your ADMIN_TOKEN to see every shared ocean, reported ones first, with Hide, Show and Delete buttons. An ocean reported by 3 different people hides itself until you show it again; each person's reports count once.

## Limits built into the server

- 20,000 songs and 6 MB (compressed) per ocean
- 5 shares per hour from one connection
- Titles up to 60 characters, names up to 40

If the site moves to another address, add it to `ALLOWED_ORIGINS` in `worker/wrangler.toml` and deploy again.
