<div align="center">

<img src="docs/images/banner.png" alt="Bachat — plan, track, save and grow. Offline personal money management for Android." width="100%">

<br>

[![Download for Android](https://img.shields.io/badge/DOWNLOAD-ANDROID_APK-23633D?style=for-the-badge&logo=android&logoColor=FFD43B&labelColor=171713)](https://github.com/OmkarPathak1/Bachat/releases)

[![Android 8.0+](https://img.shields.io/badge/Android-8.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white)](#getting-started)
[![Offline first](https://img.shields.io/badge/Offline-first-171713?style=flat-square)](#security-and-privacy)
[![Currency](https://img.shields.io/badge/Currencies-20-FFD43B?style=flat-square&logoColor=black)](#features)
[![Releases](https://img.shields.io/badge/Android-Releases-FFD43B?style=flat-square)](https://github.com/OmkarPathak1/Bachat/releases)
[![GitHub stars](https://img.shields.io/github/stars/OmkarPathak1/Bachat?style=flat-square&color=FFD43B)](https://github.com/OmkarPathak1/Bachat/stargazers)

**Your money. Your device. Your rules.**

An offline-first personal money manager for Android with 20 currencies and optional Smart SMS support for Indian bank alerts.

[Features](#features) · [App preview](#app-preview) · [Install](#getting-started) · [Security](#security-and-privacy) · [Build from source](#build-from-source) · [Release](#publishing-a-release)

</div>

---

## Meet Bachat

Knowing where your money goes shouldn't require a subscription, a cloud account or access to your bank credentials. Bachat brings everyday money tracking, planning and reminders together in one place — with the ledger kept on your Android phone.

Start with your real bank balances, add the cash in your wallet, and build a picture of your finances as you spend and receive money. Track the things you're saving for, the bills coming up and the money you've lent. Use optional bank SMS imports to reduce manual entry while keeping control over what enters the ledger.

Bachat is a personal passion project built for individuals and families, not a banking, tax or business accounting application.

## App preview

<div align="center">

<table>
<tr>
<td align="center"><img src="docs/images/home.png" width="245" alt="Bachat home overview with available balance and quick actions"><br><b>Home</b><br>Know where you stand.</td>
<td align="center"><img src="docs/images/activity.png" width="245" alt="Bachat transaction activity and categories"><br><b>Activity</b><br>Track what you spend.</td>
<td align="center"><img src="docs/images/accounts.png" width="245" alt="Bachat bank and cash accounts"><br><b>Accounts</b><br>See all your balances.</td>
</tr>
<tr>
<td align="center"><img src="docs/images/reports.png" width="245" alt="Bachat spending and income reports"><br><b>Reports</b><br>Understand your habits.</td>
<td align="center"><img src="docs/images/calendar.png" width="245" alt="Bachat payment reminder calendar"><br><b>Calendar</b><br>Stay ahead of payments.</td>
<td align="center"><img src="docs/images/goals.png" width="245" alt="Bachat budget and savings goal overview"><br><b>Budgets & goals</b><br>Make progress visible.</td>
</tr>
</table>

<table>
<tr>
<td align="center"><img src="docs/images/smart-sms.png" width="245" alt="Bachat Smart SMS inbox and import settings"><br><b>Smart SMS</b></td>
<td align="center"><img src="docs/images/dark-mode.png" width="245" alt="Bachat home in dark theme"><br><b>Dark mode</b></td>
<td align="center"><img src="docs/images/profiles.png" width="245" alt="Bachat independent profile overview"><br><b>Profiles</b></td>
</tr>
</table>

<sub>Screenshots are from the offline app preview using fictional sample finances, not a real person's bank data. Native Android system bars and device-specific behaviour may differ.</sub>

</div>

## Appearance in v1.3.0

Open **More → Preferences → Appearance** to choose an accent, enter a hex colour or follow the Android system palette on Android 12 and newer. Pick a background, adjust its intensity, schedule dark mode and arrange the four navigation tabs. Swipe the Home balance card to see individual accounts. Tap the amount to hide figures.

For a quieter layout, choose **Pure minimal** and enable **Reduce motion**. The app also respects the device’s reduced motion preference.

## What’s new in the v1.2.0 code

- **Plan ahead.** See salary, bills, card repayments and projected balances on the financial calendar. Use Spend Simulator to see how a planned purchase could affect upcoming payments.
- **Understand spending.** Spot unusual expenses, review recurring price increases in Money Leaks, and explore quarterly and April–March financial-year reports.
- **Keep records accurate.** Track expected and partial refunds, review possible duplicates and broken links, and use Balance Confidence to see which accounts need a check.
- **Set up faster.** Enter accounts manually or use Smart SMS to suggest accounts and starting balances for you to verify. Navigation, forms, profiles and widgets have also been refreshed.

## Features

| | What you can do |
| --- | --- |
| **Accounts & wallets** | Track bank accounts, cash and digital wallets, including Digital Rupee. Set opening balances and personalise account colours, icons and images. |
| **Transactions** | Record expenses, income and internal transfers. Categorise, search, filter and review your spending. |
| **Smart SMS** | Review transaction alerts, discover masked accounts, detect potential duplicates, propose internal transfers and compare reported balances. |
| **Budgets & goals** | Set spending limits and savings targets, monitor progress and plan for everyday expenses. |
| **Calendar & recurring payments** | Track subscriptions, EMIs and other recurring bills with payment schedules, due dates and advance reminders. |
| **Lending & borrowing** | Keep track of money lent or borrowed, repayment history and reminder dates. Share reminders through supported Android apps. |
| **Financial overview** | Review weekly, monthly and annual reports, account balances, estimated net worth and safe-to-spend calculations. |
| **Decision insights** | Review balance confidence, budget recovery suggestions and future balance timelines. Estimates depend on recorded balances and scheduled obligations. |
| **Separate profiles** | Maintain independent ledgers for yourself and family members, and switch between them on one device. |
| **Personalisation** | Make the app yours with colour accents, light/dark/AMOLED themes, dashboard layouts, English and Hindi interface support, and accessibility preferences. |
| **Widgets & tools** | Choose small, medium or large Android home-screen widgets, and use personal calculators for EMI, percentages, savings and more. |
| **Data control** | Reconcile account balances, recover recently deleted entries, export records and create or restore encrypted backups. |

### Cards, currencies and profiles

- Enter credit card debt as a negative balance. Record the limit, statement amount, minimum and dates for the current billing cycle. Update the statement each cycle. Transfers into the card on or after the statement date count toward repayment. Avoid scheduling the same bill twice.
- Choose your base currency during setup. To manage offline exchange rates, open **More → Preferences → Currencies**. Foreign-currency entries keep their booked value when rates change. Smart SMS posting uses INR ledgers and accounts.
- Edit a profile to choose a photo, initials or an emoji and a colour. Leaving the initials field empty restores automatic initials.

### Smart SMS, with you in control

Bachat uses a local rule-based parser to identify supported Indian bank transaction alerts. It does not sign in to your bank, initiate transactions or fetch live bank balances.

- Bank-specific handling includes IDFC FIRST and HDFC examples, with support for common formats from SBI, ICICI, Axis, Kotak and other banks.
- Optional inbox scanning, a custom history range, sender and account matching, and merchant category hints.
- A review queue for uncertain messages, safeguards against historical double counting, duplicate fingerprints and potential transfer matching.
- SMS alerts require explicit approval before posting, including high-confidence matches. When a recent alert includes a usable balance for its matched account, you can record the transaction alone or also apply the balance as a separate adjustment. When the app is closed, new messages can flag an inbox scan for the next launch or resume; they do not continuously update the closed ledger.

SMS permissions and live reception depend on Android and the installer. The parser cannot verify a message's authenticity or guarantee that every bank format is recognised. Always reconcile significant discrepancies against your bank statement.

[Read the Smart SMS setup and troubleshooting guide →](SMS_GUIDE.md)

## Getting started

### 1. Download Bachat

<div align="center">

[![Download the latest APK](https://img.shields.io/badge/GET_BACHAT-LATEST_APK-23633D?style=for-the-badge&logo=android&logoColor=FFD43B&labelColor=171713)](https://github.com/OmkarPathak1/Bachat/releases)

</div>

1. Open the [latest release](https://github.com/OmkarPathak1/Bachat/releases) on your Android phone.
2. Under **Assets**, download the file ending in `.apk` (not the source-code ZIP).
3. Open the APK and, if Android asks, allow installation from the app that opened it. You can revoke that allowance afterwards.
4. Install and launch Bachat.

**Requirements:** Android 8.0 (API 26) or newer. Install only an APK obtained from this repository's official Releases page. Early builds may be debug-signed; do not treat them as independently security-certified releases.

### 2. Set up your money

1. Create your personal profile.
2. Add the bank accounts and wallets you use, along with their current balances.
3. Enter physical cash separately.
4. Start recording expenses, income and transfers.
5. Optionally configure bank SMS permissions in **Smart SMS**, and reminders in **Calendar**.

You can use manual tracking without granting SMS permissions.

### 3. Update without losing data

Export an encrypted backup first. Install the new APK over the existing installation using the same application ID and compatible signing key. Do not uninstall as a workaround for an update/signature error. Uninstalling can remove the local ledger and its Android Keystore key.

## Security and privacy

Bachat is designed to work without sending your ledger to a server.

| Privacy control | How it works |
| --- | --- |
| **Offline architecture** | The Android manifest does not request Internet permission. No Bachat login or cloud synchronisation is required. |
| **Encrypted local ledger** | Android stores the ledger using AES-256-GCM with an Android Keystore key. |
| **Optional SMS** | SMS read/receive permissions are requested for supported import features. Parsing happens locally. Raw SMS bodies are not included in backups. |
| **Device authentication** | Optional app lock uses Android device authentication. An optional authenticated ledger mode requires device authentication to unwrap the ledger key. The unwrapped key stays in memory while Bachat is unlocked. |
| **Hardware protection** | The security dashboard reports the Keystore key security level where available. Supported devices can opt into StrongBox. StrongBox and authenticated ledger mode are separate choices. |
| **Private notifications** | Reminder details are hidden by default. Balance masking and widget visibility settings control what appears on screen. |
| **Backups & exports** | Versioned encrypted backups use AES-256-GCM with a passphrase-derived key. Plain JSON, CSV and PDF exports are readable by design; protect them after exporting or sharing. |
| **Deletion** | Profile deletion requires typing the profile name. Deleting a profile does not revoke previously exported copies. |

**Important:** the browser preview uses browser-local storage, which is not independently encrypted by the app. Widgets and reminders can be visible outside Bachat depending on settings and Android behaviour. Bachat is a record-keeping tool, not a bank or financial advisor.

Open **Settings → Security & privacy** to inspect protection status, change supported protection modes, manage notification privacy and access encrypted backups. Export a verified encrypted backup before changing protection. Device credential changes can invalidate Keystore keys.

Raw SMS review text is held in the current session. Bachat does not delete SMS from the phone. Ledger details and duplicate fingerprints remain available. Hardware security reporting depends on the Android version. Post-quantum pairing and an independent security audit remain future work. See [security implementation and device test notes](SECURITY_PHASE4.md).

### Android permissions

| Permission | Purpose |
| --- | --- |
| `READ_SMS` | Optional import and review of bank SMS stored on the phone. |
| `RECEIVE_SMS` | Optional reception of new SMS alerts for local rescanning. |
| `POST_NOTIFICATIONS` | Payment and loan reminder notifications where required by Android. |
| `RECEIVE_BOOT_COMPLETED` | Support alarm scheduling after device restart. |

An additional signature-protected internal event permission is used for in-app coordination. Bachat does not need bank passwords, UPI PINs or one-time passcodes.

## Build from source

For developers who want to inspect, build or experiment with the project locally:

- **JDK 17**
- **Android SDK 35**
- **Gradle 8.9** and Android Gradle Plugin 8.7.3
- Android Studio (recommended) or an equivalent Android SDK setup

```bash
git clone https://github.com/OmkarPathak1/Bachat.git
cd Bachat
./gradlew :app:assembleDebug
```

Alternatively, open the project in Android Studio, sync Gradle and select its APK build option.

The debug APK is written to:

```text
app/build/outputs/apk/debug/
```

Use a consistent signing key for updates. A local debug build is not necessarily signed with the same key as an APK downloaded from Releases.

### Project structure

```text
Bachat/
├── app/
│   ├── build.gradle
│   └── src/main/
│       ├── assets/       # Offline interface, ledger and fonts
│       ├── java/         # Android integration
│       ├── res/          # Native resources and widgets
│       └── AndroidManifest.xml
├── tests/                # Synthetic regression tests
├── docs/images/          # README artwork and sample previews
├── .github/workflows/    # Automated checks
├── SMS_GUIDE.md
├── SECURITY.md
└── README.md
```

### Testing

With Node.js 22 or newer:

```bash
node tests/engine.cjs
node tests/storage.cjs
node tests/live.cjs
node tests/insights.cjs
```

Browser regression tests additionally require Playwright and Chromium. Set `CHROME` to your Chromium executable path if needed, then run the browser tests in the `tests/` directory.

Native Android permissions, SMS reception, alarms, widgets, installation and device authentication require physical-device or emulator testing. Passing JavaScript checks alone does not establish native Android readiness.

## Publishing a release

The GitHub Actions workflow runs regression checks, Android lint and a debug build. Its APK artifact is for testing. Publish a separately signed release artifact for users.

1. Set the intended `versionName` and increment `versionCode` in `app/build.gradle` for each update.
2. Review the changes and merge the development branch into `main` through a pull request after CI passes.
3. In Android Studio, select **Build → Generate Signed Bundle / APK**. Use an APK for GitHub Releases or an Android App Bundle for Google Play. Keep the signing keystore and passwords outside the repository.
4. Test the signed build on a disposable device, including upgrades, backup restore, SMS permissions and encryption migration. Keep the application ID and signing identity compatible with existing installations.
5. Create a GitHub Release with a version tag, release notes and the signed APK attached. Include a SHA-256 checksum and update instructions.

For Google Play, create the app in Play Console, configure Play App Signing, complete the store listing, privacy and data safety forms, and upload the signed bundle to a testing track first. Check the current target API requirements and SMS permission eligibility. SMS permissions require a declaration and may be denied. Remove them from a Play build if the app does not qualify.

See [the release guide](RELEASE_GUIDE.md), [Android signing documentation](https://developer.android.com/studio/publish/app-signing), and [Google Play SMS permission policy](https://support.google.com/googleplay/android-developer/answer/10208820).

## Feedback & contribution

Bachat is a personal project that will evolve with real-world usage. If you find something that could be better:

- [Report a bug](https://github.com/OmkarPathak1/Bachat/issues/new) with your Android version, app version and steps to reproduce.
- [Browse existing issues](https://github.com/OmkarPathak1/Bachat/issues) before submitting a duplicate.
- [Suggest an improvement](https://github.com/OmkarPathak1/Bachat/issues/new) for everyday personal money management.
- For security issues, read [SECURITY.md](SECURITY.md). Do not post real bank SMS, account identifiers, OTPs, backup files or signing keys in public issues.

### License

The source is publicly viewable on GitHub. A project-wide open-source license has not yet been selected; public visibility is not itself an open-source license. The bundled [Nunito font](app/src/main/assets/fonts/Nunito-LICENSE.txt) is distributed under its included license.

---

<div align="center">

<img src="app/src/main/assets/pig.png" alt="Bachat piggy bank logo" width="76">

**Plan · Track · Save · Grow**

Built and maintained by [Omkar Pathak](https://github.com/OmkarPathak1).

If you find Bachat useful, consider [starring the repository](https://github.com/OmkarPathak1/Bachat/stargazers).

[Download Bachat](https://github.com/OmkarPathak1/Bachat/releases) · [All releases](https://github.com/OmkarPathak1/Bachat/releases) · [Report an issue](https://github.com/OmkarPathak1/Bachat/issues)

</div>
