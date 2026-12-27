# Bachat

**Plan · Track · Save · Grow**

Bachat is an offline-first personal money manager for Android, with INR as its default currency. It supports accounts, independent profiles, spending and income, bank SMS review, budgets, savings goals, lending, recurring payments, reports and widgets.

[![Download APK](https://img.shields.io/badge/Download-Android_APK-2EA44F?style=for-the-badge&logo=android&logoColor=white)](https://github.com/OmkarPathak1/Bachat/releases)

## Build and install

Open this directory in Android Studio. Install Android SDK 35 and use JDK 17 with Gradle 8.9. Sync the project, then choose Build > Build APK(s). Alternatively, with Gradle installed, run `gradle assembleDebug`. The APK is written to `app/build/outputs/apk/debug/`.

For upgrades, export a backup first and use the same signing key. Do not uninstall the existing application. The application ID and storage keys are unchanged.

## Privacy

The application has no Internet permission. SMS access is optional and requires Android permission. Financial data remains on the device unless explicitly exported or shared. Encrypted backups are available. On Android, the live ledger is encrypted using AES-256-GCM with an Android Keystore key. Browser preview storage is not independently encrypted. Existing Android data migrates on startup; export an encrypted backup before upgrading. Plain JSON, CSV and PDF exports remain readable by design. Never commit financial exports, signing keys or real SMS samples.

## Tests

Run `node tests/engine.cjs` with Node.js 22 or later. Browser tests additionally require Playwright and Chromium (set `CHROME` to the executable path). Native Android compilation, permission handling, notification delivery and widgets require device testing.

## Source layout

- `app/src/main/assets/index.html`: interface and ledger engine
- `app/src/main/java/`: Android integration
- `app/src/main/res/`: native resources and widgets
- `tests/`: regression checks using synthetic data
- `SMS_GUIDE.md`: SMS setup and troubleshooting

## Licensing

Nunito is distributed under its included font license. No project-wide open-source license has been selected yet.
