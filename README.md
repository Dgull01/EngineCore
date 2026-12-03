# EngineCore

> Building justified trust through evidence, transparent reasoning, and accountable governance.

EngineCore is an evidence-governed reasoning architecture designed to help individuals and organizations transform information into justified knowledge.

Rather than asking users to trust an answer because it came from an AI model, EngineCore seeks to earn trust by making every conclusion transparent, reviewable, challengeable, and honest about its limits.

EngineCore is model-agnostic. Its purpose is not to replace human judgment, but to govern how intelligent systems and verified evidence are used to support better decisions.

---

## Mission

Build justified trust by preserving verified experience and ensuring every conclusion is transparent, evidence-based, independently reviewable, and honest about its limits.

---

## Vision

Technology should strengthen human judgment—not replace it.

EngineCore exists to help organizations build cultures where knowledge improves through evidence, qualified challenge, and continuous learning rather than authority alone.

---

## Core Principles

- Evidence Before Assertion
- Justified Confidence
- Verified Experience
- Transparent Reasoning
- Independent Review
- Continuous Improvement

---

## What Makes EngineCore Different

EngineCore is designed around governance rather than answer generation.

Every conclusion is intended to:

- Identify the governing evidence.
- Expose the reasoning used.
- Clearly distinguish knowns from unknowns.
- Identify assumptions and evidence boundaries.
- Encourage verification before certification.
- Support qualified challenge and independent review.
- Improve through documented experience without compromising its governing principles.

---

## Current Development

EngineCore is currently under active development.

Current work includes:

- Evidence-governed reasoning
- Confidence evaluation
- Decision transparency
- Governance architecture
- Technical field validation
- Repository-based evidence retrieval

---

## Project Structure

```
README.md
FOUNDING_CHARTER.md
LICENSE

/docs
/modules
```

---

## Documentation

Additional project documentation is being organized within the `/docs` directory, including:

- Founding Charter
- Governance
- Architecture
- Doctrine
- Stress Tests
- Development Roadmap

---

## Project Philosophy

EngineCore does not seek to become the source of truth.

Its purpose is to make the path to justified conclusions transparent, reviewable, and continuously improvable.

Trust is not assumed.

Trust is earned—one justified conclusion at a time.

---

## Governance Commitment

EngineCore's governing principles apply equally to its own evolution.

Architectural changes are expected to be supported by evidence, documented reasoning, and qualified review before becoming part of the governing system.

The architecture is not preserved through authority. It is preserved through the continuous application of its governing principles.

Every significant architectural decision is intended to be documented, reviewable, and subject to justified challenge.

Trust is earned not only by EngineCore's conclusions, but also by the way EngineCore itself evolves.

**The Standard: Higher than yesterday.**

---

Copyright © 2026 David Gull. All rights reserved.

See [COPYRIGHT.md](COPYRIGHT.md) for permitted use.

## Public website

The [commercial founding principles](COMMERCIAL_PRINCIPLES.md) guide company onboarding, pricing, product development and marketing.

The public site remains a static GitHub Pages website at `enginecore.org`, using the existing `CNAME`. The service, pricing, review intake, and founding material remain in their existing pages. `tools-and-forms.html` introduces the six tools and links to their authenticated workspaces; `portal.css` supplies the shared navigation and catalogue styles.

The free-demo form uses the separate public demo-interest endpoint on the EngineCore workspace. It does not create an account, collect payment, or submit a paid technical-review request. Publishing the form requires the workspace endpoint to accept the public site's origin and all six tool interest values.

Local checks:

```sh
node --check demo-request.js
node --check commercial-review.js
node --test tests/demo-request.test.cjs
python -m http.server 4319 --bind 127.0.0.1
```

Open `http://127.0.0.1:4319/` or `/tools-and-forms.html` for local layout checks. Do not submit personal details to a production endpoint during preview testing. GitHub Pages publication still follows the repository's normal release process.
