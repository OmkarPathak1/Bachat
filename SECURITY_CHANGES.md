# Security hardening — 1.0.2

Based on Bachat_Final_Android.zip, not a fresh checkout. Existing layout, assets, application ID and financial engine retained.

- CI uses the hosted runner's existing Android SDK command-line tools, installs only explicit SDK 35 packages, selects Gradle 8.9 and JDK 17, and runs lint and debug assembly. Workflow token permissions are read-only. No obsolete `tools` request.
- WebView allows only the exact bundled HTML, logo and font URLs; network, arbitrary file access and navigation remain blocked. Origin unchanged to preserve legacy storage.
- Android ledger encrypted in an atomic private file with AES-256-GCM and a non-exportable Android Keystore key. Existing localStorage data is removed only after successful encrypted persistence. Browser preview remains unchanged. Deletion does not guarantee forensic erasure of historical storage. Key is not tied to user authentication; trusted bundled JS can access ledger during initialization. Other native preferences and reminder metadata are not covered by ledger encryption.
- Sensitive bridge operations now check app-lock state at entry; SMS scans check authorization during processing. User-authorized document picker operations may finish after the app backgrounds. This is not a verified authentication boundary against compromised JavaScript.
- SMS candidate filter excludes OTP/verification patterns and narrows currency tokens. Existing parser still receives full candidate bodies locally. Test real-world bank formats with synthetic fixtures before distribution.
- Internal SMS notification broadcast protected with a signature permission; modern receiver remains non-exported. WebView debugging explicitly disabled.
- Existing encrypted backup functionality retained; readable exports retained to avoid changing features. No automatic conversion of existing export formats. Screenshot policy unchanged to preserve user choice.
- Project license not selected; font license retained. Play policy approval, full dependency/secret scans, pinned action SHAs, wrapper checksum and signed release remain outstanding. This source ZIP does not contain the GitHub-added Gradle wrapper; existing repository wrapper must separately be regenerated with Gradle 8.9 and verified, or removed deliberately. CI uses installed Gradle rather than the wrapper.

## Validation and upgrade

Run `node tests/engine.cjs` and `node tests/storage.cjs`. Android SDK/device testing is required before installing with real data. Export an encrypted backup from the existing version first; keep the same signing key and do not uninstall. Test migration, restart, lock, SMS, exports, restore, widgets and reminders on a disposable test device/profile. If migration fails, do not clear app data. The native Keystore and Android CI changes have not been executed in this environment.
