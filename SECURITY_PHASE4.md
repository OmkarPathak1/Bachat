# Security and privacy changes

## Protection modes

The default ledger format remains AES-256-GCM using Android Keystore. The Security & privacy screen reports the key security level where Android exposes it. Older Android versions only report whether the key is hardware backed.

Optional StrongBox mode requests a StrongBox AES key and migrates the ledger atomically. Availability depends on the device. If key generation fails the existing ledger remains in place.

Optional authenticated ledger mode requires the Android screen credential to unwrap a random AES ledger key. It enables the app lock and retains the unwrapped key in process memory during the unlocked session. It uses a standard authentication-bound Keystore key. StrongBox and authenticated mode are separate choices in this implementation. Switch through standard Keystore mode to change between them.

Changing modes requires device authentication. Export an encrypted backup before changing protection. Device credential changes or key invalidation can make the local ledger inaccessible. A passphrase-protected export can be restored on another device. Do not uninstall the app to troubleshoot an inaccessible ledger.

## Privacy

Raw SMS review bodies are held in the current session. Bachat does not write them to the ledger or delete messages from the Android SMS provider. Transaction details and duplicate fingerprints are retained. Pending reviews may need another inbox scan after restarting.

Private notification previews are enabled by default. Reminder scheduling strips message details when private previews or app lock are enabled. Existing notification channels and OS settings still control display.

## Backups and outstanding work

Encrypted backups retain the existing version 1 format and remain compatible with earlier exports. ML-KEM device pairing and recipient-based sharing are not implemented. They need an authenticated pairing protocol and a reviewed cryptographic implementation.

An independent security review remains outstanding. Review the native bridge, credential lifecycle, recovery and backup formats, plaintext in memory and other app-private metadata before release.

## Device validation

Use a disposable profile and synthetic data. Test migration in both directions, device credential cancellation, restart, background locking, unavailable StrongBox, credential changes, failed writes and backup restoration. Verify the reported key security level on physical hardware. Check reminder previews and widget privacy after changing settings.
