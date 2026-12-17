# Personal workspace

Case Command Pro Se serves people managing their own cases. The Professional edition has separate data and permissions. The free tier is an owner-approved exception to the standard paid product model. No firm role confers access.

## Access

The public app shows a fictional case. The account-origin adapter uses an identity service binding named `IDENTITY`. It accepts only the dedicated Case Command session cookie, checks the signed-in personal owner through the account service and returns a product-scoped digest. The browser sends no case contents, file bytes, passphrases or account identifiers to this endpoint. It rechecks access before opening and saving a hosted vault. Account sign-out and locking the local workspace are distinct actions.

The account service currently provides a product session. Shared OIDC, enterprise launch and payment processing are not implemented here. The server checks optional administrator-managed `PLAN_GRANTS` against the product and personal scope for each paid format request. Grants require an active flag, explicit basis, plan and validity interval in Unix milliseconds. No browser-supplied purchase state is accepted. Free users retain case access and backup/export when grants expire. Paid tools request formats from the server and assemble documents locally. These checks protect access to the hosted formats and do not provide copy protection for client code.

## Storage and portability

`web/vault.js` encrypts the complete versioned snapshot using Web Crypto, AES-256-GCM, a fresh 96-bit nonce per save and PBKDF2-HMAC-SHA256 with a random 128-bit salt and 600,000 iterations. A transaction compares the previous nonce before writing to IndexedDB. A conflict requires reopening. A lock drops references and replaces the rendered case with the sample. Locking is not a secure memory wipe. An unlocked browser, downloaded files and a compromised device are outside this protection.

Export a `.ccps` backup before moving devices or clearing storage. Restore validates the passphrase, schema, dates, IDs and file hashes. It replaces all cases in this workspace after confirmation. Backup restores are manual. An existing vault must be unlocked before replacement. Retain unmodified originals and copies of backups separately. Encrypted workspace snapshots are limited to 36 MiB before encryption, including encoded files. A file can be fingerprinted up to 64 MiB and saved as a copy up to 8 MiB. Storage quotas vary.

Dates and times are entered manually or reviewed by the user after local extraction. Calendar exports use floating local times. No deadline computation, reminders, automatic citation verification, filing, AI transmission or court integration is performed. Research checkmarks mean the individual confirmed reviewing the source.

The legacy Python module remains an independent local SQLite tool. Its workspace strings are selectors only. Neither authenticated web access nor access to another product can be inferred from them.

## Local notice intake and questions

The browser processes English PDF documents, images and plain text in memory. The hosted build dynamically imports [Mozilla PDF.js](https://mozilla.github.io/pdf.js/examples/) for text extraction. When a page has fewer than 24 non-space characters it renders the page for recognition. [Tesseract.js](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md) runs its English LSTM model in a local worker. The browser fetches reader assets from CCPS. OCR and PDF workers have no case API credentials. Case text is never placed in asset URLs or sent for external inference. The portable single-file edition skips the network and accepts plain text.

The build pins pdfjs-dist 5.6.205, tesseract.js 6.0.1, tesseract.js-core 6.1.2 and @tesseract.js-data/eng 1.0.0 by SHA-512. License notices accompany the self-hosted files in the reader directory. No paid services or external model keys are used. First use requires a reader download on the hosted site.

Intake accepts one file up to 8 MiB, 55,000 characters, 25 PDF pages and six OCR pages. Use shorter extracts for larger files. Some PDFs have mixed text and scanned content, illegible writing or unusual layout. OCR may miss or misread material. The parser suggests up to 24 entries, uses explicit date patterns and highlights relative, ambiguous or changed wording it recognizes. It does not compute a deadline from a rule. Undated tasks start on the personal checklist for today. A local multinomial naive Bayes classifier trained on synthetic examples helps flag uncertain date passages and match questions to categories. It does not generate legal analysis. The preparation draft is assembled from the selected records and review flags.

Only the authenticated personal workspace can commit a hosted import. A matching case number can select a case. A different recognized number blocks a save to an already numbered case. The user selects entries and confirms the original before a single encrypted save. Stored entries retain the relevant passage and a source identifier. Saving the Evidence item also retains the extracted text and any selected file with its full fingerprint. The first 16 hexadecimal characters of the digest in other entries identify the source, and do not independently authenticate the file. Duplicate checks are local to the destination case. Reformatting or renaming an entry can change matching results.

A signed-out user can explore a fictional notice only. Questions select saved records from the active case and return source links. There is no court or statute search. As an example of the importance of personal review see the [Northern District of California guidance for self-represented individuals](https://cand.uscourts.gov/representing-yourself/using-ai-tools-your-case). Users should check their own court's requirements.
