# Operating EngineCore Café

The marketing page and current product captures are served by the existing EngineCore GitHub Pages site. The public invitation opens a dedicated single-replica Railway project, **EngineCore Café Showcase**, service **enginecore-cafe**. Its build root is `/_cafe`. The container runs Node as an unprivileged user and serves the public demo shell, its session API and reviewed practice clients. It has no database, volume, production credentials, SSO client, notification integration, billing integration or model key. The private Field Lab remains an authenticated qualification environment.

## Founder controls

Use the Railway project's existing owner permissions. Changes to service variables apply on redeployment. A restart clears every visitor draft. A visitor's Reset demo button clears just that visit. Closing or refreshing the browser discards its in-memory access token. The server also expires and sweeps abandoned drafts. A sleeping service or deployment restart can end visits early.

| Setting | Default | Purpose |
| --- | --- | --- |
| DEMO_ENABLED | true | Set false to close session creation and writes. The landing and existing sample images remain readable. |
| DEMO_GUIDED | true | Show the guided visit if its seven required views are enabled. |
| DEMO_VIEWS | all qualified views | Comma-separated keys from the server's allViews list. Keep site as the entry point. |
| DEMO_SESSION_SECONDS | 1800 | Absolute visit lifetime, configurable from 2 to 7200 seconds. |
| DEMO_MAX_SESSIONS | 256 | Maximum concurrent in-memory visits. |
| DEMO_STARTS_PER_10_MIN | 24 | New visits per source address in ten minutes. IP rate buckets use a process-salted hash and expire. |
| DEMO_WRITES_PER_MIN | 40 | Maximum updates and resets per session per minute. |
| DEMO_READS_PER_MIN | 30 | Maximum full session reads per session per minute. |
| DEMO_STATIC_MIB_PER_HOUR | 128 | Shared budget for delivered static assets and successful session payloads. Health checks, headers and error replies are outside this allowance. |

The short example accepts up to 16 KiB per input and 24 KiB per draft. Full form edits are local to one visit and never submitted to the session service. It caps connections at 128 and non-health requests at 6,000 per minute. Railway limits the replica to 0.25 vCPU and 0.25 GB RAM with idle sleep enabled. Live AI and research budgets are fixed at zero in this release. Enabling live processing requires a separately qualified implementation.

Open service logs for aggregate minute-level `cafe_usage` entries covering starts, saves, resets, expirations, throttling and errors. Railway Metrics, HTTP logs and project Usage provide hosting-level performance, status and actual operating cost. Application logs exclude form values, access tokens and IP addresses. Platform access logs follow Railway's retention settings. No advertising cookies, tracking pixels or automatic contact-interest submissions run inside the Café.

## Field visit

The homepage opens the FE map. Use `?view=extinguishers&tab=form` to open its inventory instead. The `site` route opens WorkSpace Sites. The `inspection` and `system-builder` routes share the Semi-Annual client and one active job. The `lighting` route uses the FE client. The seven-step `?guide=1` exercise uses separate sample records.

The first field release uses the browser views reviewed against FE Inspection 17d67aa, Semi-Annual 4e2ea1c and WorkSpace b5fcf51. The Sites view is limited to the directory, site drawer, associated records and practice launches. Other company windows, linked piping, accounts, unrestricted attachments, AI, real filing, customer communication and signatures are unavailable.

The service loads one prebuilt packet per application from a private release image. The public checkout has the shell and short example only. Never commit generated clients or product repositories to the public site. The release build is maintained in an isolated private release branch, separate from the operational branches. The existing Railway service stays pinned to an exact commit and project root `/_cafe`. Production startup checks that every enabled client is present.

Each packet requires a current visitor token, uses private no-store caching, and counts toward the hourly delivery limit. The service limits a visit to 18 packet reads. Each application runs under its own opaque origin. Its content policy allows one hashed script, embedded images and local style rules. Connections, browser form navigation, child frames, workers, popups, downloads and top navigation from the frames are blocked. The sandbox permits native form events. A local adapter handles those events using memory-only records, including the inspection clients’ temporary draft caches. The parent passes draft summaries and launch choices on dedicated message ports. It never gives a frame a visit token. A refresh creates a new session. Reset and expiry discard every frame and summary.

The **This visit** summary reflects draft changes. The two watermarked PDF links show fixed examples generated from the original inspection layouts and fictional data. The separate guide still exports its own watermarked exercise.

## Checks and recovery

1. Assemble the reviewed clients in a fresh private package with the current shell. Keep the private build helpers outside the service directory.
2. Run `node --test _cafe/tests/*.test.mjs` in the assembled checkout. All tests must run, including the packaged-client test. Check the watermarks and absence of original customer details in each sample.
3. Run `node _showcase-qa/visit-dyno.cjs PLAYWRIGHT_PATH ORIGIN EVIDENCE_DIR chrome 1260x860` from the public checkout, using the assembled loopback origin. Repeat with `webkit 390x844`. Check map and form interaction in tablet portrait and landscape. Use `product-dyno.mjs` for the separate short guided records.
4. Check that there are no current demo visitors before replacing a release. Pin the existing Café service to the reviewed private commit. Confirm the original root, limits, single replica, zero attached credentials and successful health check. Repeat the browser checks using the existing Café origin.
5. Run the public tests and `_showcase-qa/verify-landing.cjs`. Publish the matching site and check the live links. For recovery, repin the last qualified Café commit and restore the matching public page revision. A rollback to a legacy release also requires its original source repository. Never change customer applications as part of Café recovery.
