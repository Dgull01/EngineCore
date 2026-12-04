# Operating EngineCore Café

The marketing page and current product captures are served by the existing EngineCore GitHub Pages site. The public invitation opens a dedicated single-replica Railway project, **EngineCore Café Showcase**, service **enginecore-cafe**. Its build root is `/_cafe`. The container runs Node as an unprivileged user and serves only the small public asset directory and its own session API. It has no database, volume, production credentials, SSO client, notification integration, billing integration or model key. The private Field Lab remains an authenticated qualification environment.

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

The service accepts up to 16 KiB per input and 24 KiB per draft. It caps connections at 128 and non-health requests at 6,000 per minute. Railway limits the replica to 0.25 vCPU and 0.25 GB RAM with idle sleep enabled. Live AI and research budgets are fixed at zero in this release. Enabling live processing requires a separately qualified implementation.

Open service logs for aggregate minute-level `cafe_usage` entries covering starts, saves, resets, expirations, throttling and errors. Railway Metrics, HTTP logs and project Usage provide hosting-level performance, status and actual operating cost. Application logs exclude form values, access tokens and IP addresses. Platform access logs follow Railway's retention settings. No advertising cookies, tracking pixels or automatic contact-interest submissions run inside the Café.

## Updating the product and its imagery

1. Pin the intended upstream product versions. Review source changes before using the refresh tools here. They extract selected renderers and safety-reviewed form controls. The synthetic seed is held in the site, inspection, extinguisher and submittal modules under `_cafe/public/showcase/`.
2. Rebuild and render the sample documents. Check the warning on every page, changed observations in a current-session export, and the legibility of the photographs and sheet preview. The coordinated service and submittal examples have distinct source records.
3. Recapture WorkSpace, the Semi-Annual checklist and its System Builder, DEEB and Submittal Builder from the reviewed interfaces using the isolated synthetic capture scripts. Put only the reviewed WebPs in `showcase/media/`.
4. Run `node --test _cafe/tests/session.test.mjs tests/demo-request.test.cjs`, `node _showcase-qa/verify-landing.cjs` and `node _showcase-qa/product-dyno.mjs PATH_TO_PUPPETEER_CHECKOUT RECEIPT_DIRECTORY`. See `cafe-records.md` for component and PDF qualification. Verify a browser sample of each offered role and the company application link. Preserve the founder-approved wording and commercial terms.
5. Deploy the qualifying revision to Railway and repeat the browser Dyno against the exact public demo origin as its last argument. Then publish the matching landing page through GitHub Pages main. Keep Railway pinned to the reviewed commit. On a regression, repin the last qualified commit or close sessions with DEMO_ENABLED. Roll back linked marketing claims together with the offered feature.

### Semi-Annual System Builder

The inspection form and the interactive builder render the same fictional hood and the same visit’s device positions. The `system-builder` view can also be opened directly. Saving stores up to 16 device records for the visit. Each stores its identity, kind, preset, sketch position and field note. A nozzle can also carry a marking. The visitor can separately assign a straight-down nozzle to either of the two appliances. Reset restores the Café seed.

Run `node _showcase-qa/refresh-system-builder.cjs SEMIANNUAL_CHECKOUT` against the reviewed upstream source. The refresh checks component fingerprints. Run `node _showcase-qa/system-builder-dyno.mjs PUPPETEER_CHECKOUT RECEIPT_DIRECTORY` locally, then repeat with the exact Café origin as the final argument to qualify the hosted release.
