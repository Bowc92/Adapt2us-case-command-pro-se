# Personal workspace

Case Command Pro Se serves people managing their own cases. The Professional edition has separate data and permissions. The free tier is an owner-approved exception to the standard paid product model. No firm role confers access.

## Access

The public app shows a fictional case. The account-origin adapter uses an identity service binding named `IDENTITY`. It accepts only the dedicated Case Command session cookie, checks the signed-in personal owner through the account service and returns a product-scoped digest. The browser sends no case contents, file bytes, passphrases or account identifiers to this endpoint. It rechecks access before opening and saving a hosted vault. Account sign-out and locking the local workspace are distinct actions.

The account service currently provides a product session. Shared OIDC, enterprise launch and payment processing are not implemented here. The server checks optional administrator-managed `PLAN_GRANTS` against the product and personal scope for each paid format request. Grants require an active flag, explicit basis, plan and validity interval in Unix milliseconds. No browser-supplied purchase state is accepted. Free users retain case access and backup/export when grants expire. Paid tools request formats from the server and assemble documents locally. These checks protect access to the hosted formats and do not provide copy protection for client code.

## Storage and portability

`web/vault.js` encrypts the complete versioned snapshot using Web Crypto, AES-256-GCM, a fresh 96-bit nonce per save and PBKDF2-HMAC-SHA256 with a random 128-bit salt and 600,000 iterations. A transaction compares the previous nonce before writing to IndexedDB. A conflict requires reopening. A lock drops references and replaces the rendered case with the sample. Locking is not a secure memory wipe. An unlocked browser, downloaded files and a compromised device are outside this protection.

Export a `.ccps` backup before moving devices or clearing storage. Restore validates the passphrase, schema, dates, IDs and file hashes. It replaces all cases in this workspace after confirmation. Backup restores are manual. An existing vault must be unlocked before replacement. Retain unmodified originals and copies of backups separately. Encrypted workspace snapshots are limited to 36 MiB before encryption, including encoded files. A file can be fingerprinted up to 64 MiB and saved as a copy up to 8 MiB. Storage quotas vary.

Dates and times are entered by the user. Calendar exports use floating local times. No deadline computation, reminders, automatic citation verification, filing, AI transmission or court integration is performed. Research checkmarks mean the individual confirmed reviewing the source.

The legacy Python module remains an independent local SQLite tool. Its workspace strings are selectors only. Neither authenticated web access nor access to another product can be inferred from them.
