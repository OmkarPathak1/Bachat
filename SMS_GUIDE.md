# Bachat — Smart SMS

## Upgrade safely

1. In Bachat, open Settings and export your JSON backup. Keep this file private.
2. Unzip this project on the same computer used for your previous APK. Keep your existing Android Studio project as a backup. Replace its app/src/main and app/build.gradle with the new versions, keeping any signing configuration, Gradle wrapper and local Android SDK settings.
3. Build the same APK variant with the existing signing key. The application ID and ledger format are unchanged, and v1.0.3 uses versionCode 12. Install as an update. If Android refuses the update, stop and verify signing; do not uninstall and lose the existing ledger.
4. Open Settings → Bank SMS (or the Home Bank SMS shortcut). Grant SMS reading permission, scan the inbox, and inspect diagnostics. Optional live reception needs its separate RECEIVE_SMS permission. A system installer restriction can prevent permission grants even with correct source code.

## Find accounts during setup

For INR profiles on Android, choose **Find accounts from SMS** or enter accounts manually. The optional search reads 90 days of local SMS, with a separate option to search 365 days. It uses the same parser as Smart SMS. Selecting accounts does not import payments or enable live reception.

Check the sender, last four digits and date. An unfamiliar sender ID can appear instead of a bank name. A masked suffix is not unique, so two accounts at one bank with identical endings may need manual setup. Card-only alerts, ambiguous account numbers and alerts linked to another profile are excluded from bank suggestions.

The latest recognized alert by receipt time can suggest an editable starting balance. If it has no clear balance or equally recent alerts disagree, enter the balance manually. Delayed alerts may be out of date. Verify the amount before saving. A balance-only message can suggest an account without creating a payment. Linking an existing account never replaces its balance.

## Configure your banks

In Accounts, tap an account and enter the masked last four digits and the bank's SMS sender (e.g. IDFCFB for a sender such as JD-IDFCFB-S, HDFCBK for AD-HDFCBK-S). The parser normalises telecom prefixes and suffixes. The identifiers are examples, verify your sender. For Digital Rupee create a Digital wallet, give it a name, enter its current balance and link the actual sender. Without an account suffix the wallet alert stays in manual review.

Scan inbox is based on your earliest existing account opening timestamp. Historical scan (7/30/90/180 days) shows older alerts for review and account discovery. **It does not add transactions automatically.** For alerts before the opening snapshot, including ambiguous opening-day dates, choose **Reconcile & approve** only after checking the statement. If the opening balance already includes the transaction, confirm the offset shown. For example, recording a ₹100 credit reduces the opening amount by ₹100, keeping the current balance unchanged. Deleting that entry reverses the adjustment. If the snapshot excludes the transaction, cancel and verify the account and opening balance first.

Use **Approve** or **Edit transaction** to check the account, amount, category and description. **Ignore** excludes a message from future scans. A matching transfer should be combined once. Similar entries need an explicit check against Activity.

## Smart SMS functionality
- IDFC FIRST payer debit with payee-credit wording, account credit plus new balance; HDFC credit alerts with UPI references; Digital Rupee wallet debit; common SBI, ICICI, Axis and Kotak examples. A sender registry includes aliases for several more banks but these are heuristic matches, not guaranteed coverage. Unknown or ambiguous formats may be skipped.
- Separate amount, direction, masked account digits, known sender bank, reported account balance, transaction date, recipient/merchant hint and hashed reference. Review original alerts locally. No raw SMS bodies are placed in backups or persisted by the importer.
- Known merchant/category heuristics and per-merchant category corrections remembered when reviewed (for extracted merchant hints). Refund/interest/salary hints. Mandate registration/future alerts are identified as informational and skipped. Create actual autopay plans manually.
- Manual tester has three synthetic examples. Test results can be queued but never post a transaction until approved.
- Live SMS broadcast flags the pending inbox. While the app is running, an inbox observer and a local signal trigger a recent scan with a delayed retry. When closed, a pending timestamp causes a scan on the next launch/resume; the app does NOT update financial balances while the WebView is closed. No default SMS app takeover, background service or remote access. Force-stop and OS restrictions may interfere.
- Every SMS requires explicit approval before posting. Sender IDs and masked account digits are matching hints and can be spoofed. Existing auto-add preferences are ignored.
- Internal transfer proposal requires a unique opposite debit/credit, same reference and amount, eligible distinct linked accounts, compatible dates, and strong matching. Approve only if both accounts are yours. Already-recorded matching amounts block automatic combination. Reconcile an existing manually entered transaction rather than adding it twice.
- Balance reconciliation compares calculated balance after the reviewed entry with reported balance. Only meaningful if the alert is latest and all subsequent activity is accounted for. No automatic overwrite.
- Duplicate fingerprints preserve earlier reference and body hashes. No-reference alerts use sender/body/receipt minute plus legacy compatibility. Equal amount/date transactions stay for review where uncertain. For identical alerts without a reference it is impossible to guarantee perfect identity.
- Diagnostics counts inbox rows read, parsed entries queued, added, duplicate, protected older alerts and skipped-parser reasons, plus last successful scan. The native broad INR filter means not every inbox row reaches the parser. Counts may overlap (e.g. historical reviewed). Unreviewed messages are only in memory, scan again if app closes. The queue is limited to 1,000 entries.
- Read/receive permissions are independent and restricted by Android device/installer. RCS, UPI-app notifications, WhatsApp and email are not in the SMS inbox. Paste real SMS manually if permission unavailable. Do not share OTPs or full account numbers.

## Device test checklist

Use test data first. In the HTML preview use the sample session and the Bank SMS shortcut → Test parser. Test the samples and original alerts (privately on your device). Verify direction and amount, then use the review queue to test mapping.

On Android, verify installation as an update, backup restore, permissions, new alerts while the app is open and after closing, history scan, transfer match, duplicate rescan, widget privacy, and notification alarms. If a scan fails, record the diagnostic error class and permission status, not the message body. If the inbox count is 0, check time range, device messages and READ_SMS permission.

## Research and validation

Original rule-based parser; no external parser model, service or copied library code. Synthetic fixtures reflect user-supplied IDFC FIRST and HDFC structures and the following public examples:
- https://github.com/issaczerubbabel/L-Edgar/issues/91 (mixed debit and payee credit)
- https://github.com/rahatsayyed/BankSMSParser (HDFC style)
- https://github.com/ikppramesh/EveryPaisa/blob/main/TEST_TRANSACTIONS.md (bank/card formats)
- https://www.techwithgalvan.in/blog/automate-expense-tracking-bank-sms (SBI/ICICI formats)
- https://developer.android.com/reference/android/provider/Telephony.Sms.Intents (SMS broadcast)

Run node tests/engine.cjs from the project folder. Regression and 9 synthetic bank/wallet fixtures passed. Java parsed syntactically and Android XML is well-formed. Android SDK, APK signing, emulator and physical-device testing were unavailable here; native integration remains unverified.
