# Case Command Pro Se

[Open Case Command Pro Se](https://ccps.adapt2us.com/) to explore a fictional case. Select **Open my cases**, sign in or register for a Case Command account, then return and select **Check access**. Set a separate workspace passphrase. Keep that passphrase and an encrypted backup somewhere safe.

The personal workspace is free. Paid export tiers are listed for preview. There is no checkout. See [status](docs/STATUS.md), [architecture](docs/ARCHITECTURE.md) and [development rules](AGENTS.md).

## Case assistant

Choose **Try a notice** for a fictional example. In an unlocked personal workspace choose **Read a notice**, or **Fill from a notice** in the new case dialog. Choose an English PDF, photo or text file, or paste text. Compare every suggestion with the original, edit or uncheck individual entries, confirm the destination and save once. The standalone edition reads pasted text and TXT files.

**Ask my case** finds saved records for questions about upcoming hearings, open deadlines, tasks, evidence, drafts, events and research. Answers link to the records. The overview refreshes when displayed. There is no background monitoring. See [architecture and reader limits](docs/ARCHITECTURE.md).

## Run locally

Use Node 24 or newer. The build uses Node and tar. The first build downloads four browser distributions from the npm registry, verifies their SHA-512 hashes, and extracts only selected files under local/. No package installation scripts run. Keep the ignored archive cache for subsequent offline builds.

```sh
node tools/build.mjs
node --test tests/*.test.mjs
python -m unittest discover -s tests -v
```

Open `local/Case Command Pro Se.html` in a current desktop browser to work offline. Keep the file at a stable path. Local file storage depends on the browser. Clear browser storage only after exporting the workspace and verifying the backup. A second computer or browser needs a manual restore. The passphrase cannot be recovered.

`local/site` contains the hosted build. The account adapter is separate. Use only synthetic fixtures in development. Browser tests use Playwright Core 1.56.1 (Apache-2.0) with locally installed Chrome. Set `CCPS_PLAYWRIGHT` to a module specifier if Playwright Core is installed externally.

```sh
node tests/browser.mjs
node tests/notice-browser.mjs
node tests/notice-browser.mjs --offline
node tests/browser.mjs --live
node tools/check-live.mjs
```

The public build uses a text logo unless authorized artwork is available at `local/wordmark.webp`. The build verifies the approved digest. The live file comparison expects that artwork and curl. No confidential records or private deployment credentials belong in this repository.

Python 3.10+ is sufficient for the original standalone SQLite core and its tests. The browser workspace does not automatically import SQLite records. Public repository visibility does not grant an open-source license.
