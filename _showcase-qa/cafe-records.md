# Short guided example and supporting records

This document describes the separate, abbreviated `?guide=1` example. The default Sites, FE, emergency lighting, Semi-Annual and System Builder routes now use the reviewed field clients described in [Café operations](./operations.md). The earlier illustration of the FE map is retired. The full routes keep drafts inside the open browser tab.

The short example’s site record uses WorkSpace revision `129f35bdd2259b65387e745c99a9a079077ca36a`, the revision deployed by the December 2 WorkSpace release. The upstream source is [WorkSpace PR 134](https://github.com/Dgull01/WorkSpace/pull/134). The Café is an isolated presentation of selected components. It uses the application's site drawer fragments, contact and system formatters, inspection finding assembler, initial corrective scope assembly, invoice arithmetic, evidence figure renderer and Pipe Builder projections.

The public views use curated controls and a fixed synthetic catalog. The production photo uploader, private evidence library, account lookup, proposal release, authorization, invoicing, work creation, model processing and notification transports are excluded. The source refresh script rejects production transport references in the extracted bundle. The evidence figure accepts only validated data image URLs. The adapter loads one same-origin image whose URL is fixed at build time. Local browser record keys replace database identifiers. The single site stores visitor entries through the demo shell's bounded state interface. The shell owns session storage, expiry, isolation and throttling.

## Seed and evidence

The Café is a one-story fictional site for Ember Table Hospitality at 42 Ember Lane in the invented town of Hearthfield, Illinois. The system, kitchen appliances, extinguishers, light fixtures, contacts, service notes, prior visit, closed repair and upcoming design review all use fictional records. Names belong to the example, contact email uses `example.invalid` and phone numbers use the fictional 555-01xx range. The synthetic field photo was generated for this project. Its SHA-256 starts with `3f576b145679`.

Drawing E-01 is an original synthetic site sketch, revision A, sheet 1. Together with the equipment schedule and visit observation it supports recording a change of position. Manufacturer criteria, jurisdiction, hazard coverage and design approval remain open. The sample has no manual excerpts, technical compliance finding, real customer prices, or operational signatures. The completed light repair is a separate historical example. A visitor's kitchen finding stays open.

The displayed cost comes from the production decimal calculator using illustrative rates. A one-hour equipment-label review is $97. A two-hour survey with updated sketch is $200. A saved visit flows to the reviewer, quote and watermarked documentation without retyping the observation. Editing labor and method recalculates the session estimate. The fixed sample and the current-session PDF have independent download controls. Every generated page carries the required warning above and below the content. The PDF library is lazy-loaded locally and licensed under the MIT license supplied in the vendor folder.

## Source refresh and qualification

Use a reviewed WorkSpace checkout with its normal Puppeteer dependencies installed. Use an absolute upstream revision and a working directory containing the packaged public modules. The site module imports the actual fixture and equipment seeds exported by the inspection and extinguisher modules. Keep those relative paths together.

```text
node refresh-site-components.cjs WORKSPACE_CHECKOUT VERIFIED_COMMIT SITE_VENDOR_DIRECTORY
node capture-workspace.cjs WORKSPACE_CHECKOUT VERIFIED_COMMIT QUALIFICATION_DIRECTORY CAFE_PHOTO
node qualify-site.cjs WORKSPACE_CHECKOUT PUBLIC_MODULES_DIRECTORY QUALIFICATION_DIRECTORY
python verify-pdfs.py PUBLIC_MODULES_DIRECTORY/site/sample-package.pdf QUALIFICATION_DIRECTORY/session-package.pdf QUALIFICATION_DIRECTORY/package-review.png
```

The first command extracts the approved markup and code from Git. The second opens the pinned full WorkSpace, DEEB and Submittal Builder interfaces in Chromium, intercepts network traffic with read-only local synthetic records, and captures the actual screens. WorkSpace requires the multi-window Sites layer. Builder is an example drawing-workspace screen and DEEB is photographed in the native evidence editor. No production login or database is involved. `PUPPETEER_EXECUTABLE_PATH` selects another local Chromium executable.

The third command opens every permitted WorkSpace site tab and exercises saving annotations, a note, an inherited quote and a package. It checks all three pipe projections, then checks the bounds of six routes at 375, 768 and 1440 pixels and writes the seed and edited PDF. It records browser errors and external requests. The final command extracts each page with pypdf, checks the exact warning twice per page, verifies the changed values and renders the fixed PDF with pypdfium2 for visual review. These are browser-emulation and structural checks. A timed human walkthrough or physical device acceptance requires a separate observation.

Inspect the resulting screenshots, native UI revisions, package preview, source citations and fictional prices before each release. A source change alone does not publish another capability.
