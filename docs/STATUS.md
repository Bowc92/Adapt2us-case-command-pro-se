# Release status · December 16, 2026

The hosted site serves an interactive sample and a free personal organizer. A single-file offline build is generated separately. The free tier includes multiple cases, manual and notice-assisted hearings and deadlines, tasks, chronology, research and source review, draft text, evidence fingerprints and optional copies, search, calendar export, print and encrypted backup/restore.

| Plan | Monthly USD | Additional features |
| --- | ---: | --- |
| Free | 0 | Personal workspace |
| Plus | 19.99 | Hearing packet |
| Premium | 49.99 | Plus and an indexed evidence bundle |
| Complete | 99.99 | Premium and an all-case planner |

Paid tools have been exercised with synthetic grants. No checkout, card collection, automatic subscription management or revenue processing is active. The app supports a free personal account regardless of plan.

Local checks cover the original three Python tests, five Node tests, simulated identity, isolated Worker runtime and Chrome workflows with synthetic cases. Live checks covered registration, personal access, lock and reopen, denied paid access, account logout, public pages and deployed asset hashes. The temporary test account was removed. No real case data was migrated.

Remaining verification includes physical mobile devices, cross-browser storage behavior, accessibility review with assistive technology, independent security review, paid provider integration and recovery across devices. No automatic cloud sync, legal advice, case-law lookup or automated filing is provided.

## Free case assistant

Every plan includes a notice reader, source-linked entry suggestions, a working preparation draft, questions over one case and an automatically refreshed overview. The standalone file supports text only for intake. The full reader loads same-origin PDF and English OCR assets on demand. Posting new entries requires a review and confirmation. There is no AI service account, external inference fee or subscription change.

The notice tests create synthetic documents, check matching personal cases and prevent duplicate submissions. The published-assets flag on tests/notice-browser.mjs uses public static assets with an isolated test account. Do not use real court records in tests.

## Tier verification

[Compare the plans](https://ccps.adapt2us.com/#plans). All four hosted plans include the free organizer. The standalone build provides the free tools without an account. Paid formats require a signed-in personal account with a valid server grant.

| Export | Free | Plus | Premium | Complete |
| --- | --- | --- | --- | --- |
| Case summary, draft text, calendar and encrypted backup | Yes | Yes | Yes | Yes |
| Hearing packet for the selected case | No | Yes | Yes | Yes |
| Evidence inventory with optional saved copies | No | No | Yes | Yes |
| Planner with open dates and tasks across cases | No | No | No | Yes |

Run `node tests/browser.mjs` after the build. This creates independent test profiles for the standalone edition and each hosted plan, using synthetic personal accounts and the product's actual authorization module. The browser checks all twelve paid export decisions. It opens exported inventories, retrieves the embedded copy, compares its bytes, verifies that fingerprint-only items have no embedded file and checks the case selection in each printable output. A simulated downgrade must leave the encrypted backup unchanged. Test PDFs and synthetic backups are written to ignored local storage.

`node tests/browser.mjs --live` checks the public interface and signed-out denial. `node tests/browser.mjs --published-assets` runs the tier tests on the deployed website files with the account and grant responses supplied by the isolated test harness. Neither test purchases a subscription or grants a real account paid access.
