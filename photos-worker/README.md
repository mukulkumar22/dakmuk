# Guest photo uploads

`/photos/` on the site sends each photo or video to this Cloudflare Worker, which stores it in the Backblaze B2 bucket `dakmuk-guest-photos` (10 GB free, no card: B2 refuses uploads once full, so there's never a bill) under `<event>/<time-taken>_<name>_<id>.<ext>`.

- **Open window:** `OPEN_FROM` / `OPEN_UNTIL` in `wrangler.toml` (19–24 Feb 2027 IST). Outside it, the page says "opens on 19 February".
- **Testing before then:** open `/photos/?test=YOUR_KEY` once on a phone. That phone can upload any time, into `test/…` in the bucket.
- **Limit:** 95 MB per file (the Workers free plan caps request bodies at 100 MB).
- **Live at:** https://dakmuk-photos.muk137kumar.workers.dev

## Try it locally

    node photos-worker/dev-server.mjs
    # → http://localhost:8788/photos/?test=local, files land in photos-worker/.local-uploads/
    FLAKY=0.5 node photos-worker/dev-server.mjs   # half the uploads fail, to watch retries

## Deploy

    cd photos-worker
    npx wrangler secret put B2_KEY_ID      # from Backblaze → Application Keys (bucket-only, read & write)
    npx wrangler secret put B2_APP_KEY
    npx wrangler secret put TEST_KEY       # any word; open /photos/?test=WORD on your phone
    npx wrangler deploy

## Download everything afterwards

Download from the Backblaze web UI, or with rclone (`rclone copy b2:dakmuk-guest-photos ./wedding-photos`).
