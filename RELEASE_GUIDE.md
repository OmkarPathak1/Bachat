# Bachat release guide

## Distribution

Build from the checked out source using Java 17, Android SDK 35 and the Gradle wrapper. The existing GitHub Actions workflow builds a debug APK and runs Android lint and Node regression checks.

For a production release, configure the release signing key through a private CI secret or local signing configuration. Keep the keystore and passwords outside the repository. Updates must retain the application ID and signing identity used by the installed release.

## Before publishing

1. Review the version name and increment the version code.
2. Build the release artifact with the intended signing identity.
3. Install it over a previous signed release on a disposable device. Compare balances, profiles and transaction counts. Check encrypted backup restore and App lock.
4. Check SMS permission prompts, live detection, review and duplicate handling on supported Android versions.
5. Review lint output and the GitHub Actions results.
6. Record the artifact checksum and publish release notes with migration guidance.

## Project licensing

The repository does not yet declare a project license. The copyright holder should choose one and add a LICENSE file before publishing source under an open source license. Preserve the bundled Nunito font license and review third party assets separately.

## CSV and accounts

Statement import accepts CSV or TSV files and pasted text. Map date, type, amount, category and description columns, select the date format, then review the rows. Amounts must be positive and types must be income or expense. Column choices are remembered for matching headers.

Archive an account from its edit screen after its balance is zero and its recurring plans have ended. Archived accounts remain in transaction history and can be restored from Accounts.
