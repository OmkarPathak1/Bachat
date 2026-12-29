# Bachat — Smart SMS

## Upgrade safely

1. Export an encrypted backup from **More → Backups & data**.
2. Install the signed update over your existing installation using the same signing key and application ID. If Android rejects the update, check the APK signature before proceeding.
3. Open **Smart SMS**, scan the inbox and check **Scan details**. Live reception uses a separate Android permission.

## Find accounts during setup

For INR profiles on Android, choose **Find accounts from SMS** or enter accounts manually. The optional search reads 90 days of local SMS, with a separate option to search 365 days. It uses the same parser as Smart SMS. Selecting accounts does not import payments or enable live reception.

Check the sender, last four digits and date. An unfamiliar sender ID can appear instead of a bank name. A masked suffix is not unique, so two accounts at one bank with identical endings may need manual setup. Card-only alerts, ambiguous account numbers and alerts linked to another profile are excluded from bank suggestions.

The latest recognized alert by receipt time can suggest an editable starting balance. If it has no clear balance or equally recent alerts disagree, enter the balance manually. Delayed alerts may be out of date. Verify the amount before saving. A balance-only message can suggest an account without creating a payment. Linking an existing account never replaces its balance.

## Supported examples

- **HDFC:** Credit alerts, completed UPI sends, actual card-fee debits and Digital Rupee deposits. Mandate setup and cancellation notices and expiring wallet token notices are excluded from transactions.
- **IDFC FIRST:** The debit belongs to your account even when the same alert says the payee was credited. The balance parser handles merchant names containing “Balance” and extracts the separately labelled bank balance.
- **Central Bank of India:** Compact dates such as `06112026` mean 6 November 2026. Total and cleared balances are parsed separately. If they agree, Bachat can compare the shared figure. If they differ, both figures appear for review and neither can be applied from that alert.

## Review an alert

- Expand **View original SMS** to see the words and figures used. Outstanding amounts and credit limits appear separately. If two payment amounts are plausible, choose the one that moved.
- Check the sender and account ending before remembering a match. The profile keeps confirmed senders and merchant category choices locally. If multiple accounts still match, select the account yourself.
- For alerts after account opening, the comparison uses the transaction date and time in the SMS. Later entries are excluded. When same-day entries have missing or tied times, the screen explains the uncertainty and disables applying the SMS balance.
- A pending debit or credit that could explain the difference appears for review before any adjustment. Review that message, then reopen the original alert to compare again.
- **Scan details** lists reasons for skipped messages and alerts needing a choice. Matching account, reference, direction and amount can group two formats of the same payment. A repeated amount alone keeps both alerts available for review.

## Configure your banks

In Accounts, tap an account and enter the masked last four digits and the bank's SMS sender (e.g. IDFCFB for a sender such as JD-IDFCFB-S, HDFCBK for AD-HDFCBK-S). The parser normalises telecom prefixes and suffixes. The identifiers are examples, verify your sender. For Digital Rupee create a Digital wallet, give it a name, enter its current balance and link the actual sender. Without an account suffix the wallet alert stays in manual review.

Scan inbox is based on your earliest existing account opening timestamp. Historical scan (custom number of days) shows older alerts for review and account discovery. **It does not add transactions automatically.** For alerts before the opening snapshot, including ambiguous opening-day dates, choose **Reconcile & approve** only after checking the statement. If the opening balance already includes the transaction, confirm the offset shown. For example, recording a ₹100 credit reduces the opening amount by ₹100, keeping the current balance unchanged. Deleting that entry reverses the adjustment. If the snapshot excludes the transaction, cancel and verify the account and opening balance first.

Use **Approve** or **Edit transaction** to check the account, amount, category and description. **Ignore** excludes a message from future scans. A matching transfer should be combined once. Similar entries need an explicit check against Activity.

## Smart SMS functionality
- IDFC FIRST payer debit with payee-credit wording, account credit plus new balance; HDFC credit alerts with UPI references; Digital Rupee wallet debit; common SBI, ICICI, Axis and Kotak examples. A sender registry includes aliases for several more banks but these are heuristic matches, not guaranteed coverage. Unknown or ambiguous formats may be skipped.
- Separate amount, direction, masked account digits, known sender bank, reported account balance, transaction date, recipient/merchant hint and hashed reference. Review original alerts locally. No raw SMS bodies are placed in backups or persisted by the importer.
- Known merchant/category heuristics and per-merchant category corrections remembered when reviewed (for extracted merchant hints). Refund/interest/salary hints. Mandate registration/future alerts are identified as informational and skipped. Create actual autopay plans manually.
- Live SMS broadcast flags the pending inbox. While the app is running, an inbox observer and a local signal trigger a recent scan with a delayed retry. When closed, a pending timestamp causes a scan on the next launch/resume; the app does NOT update financial balances while the WebView is closed. No default SMS app takeover, background service or remote access. Force-stop and OS restrictions may interfere.
- Every SMS requires explicit approval before posting. Sender IDs and masked account digits are matching hints and can be spoofed. Existing auto-add preferences are ignored.
- Internal transfer proposal requires a unique opposite debit/credit, same reference and amount, eligible distinct linked accounts, compatible dates, and strong matching. Approve only if both accounts are yours. Already-recorded matching amounts block automatic combination. Reconcile an existing manually entered transaction rather than adding it twice.
- For a matched alert with a reported balance, **Approve & compare balance** shows the Bachat balance after the transaction, the SMS balance and any difference. For an eligible same-day alert, select **Also apply the SMS balance as a separate adjustment** to use the reported figure. When the figures match, approving simply records the transaction. Matched alerts without a reported balance can be approved directly, subject to duplicate and opening-balance checks. Bachat records that difference as a separate, reversible balance adjustment and excludes it from income and spending totals. For messages without a usable balance or older alerts, verify the current balance separately in **Balance check**.
- Duplicate fingerprints preserve earlier reference and body hashes. No-reference alerts use sender/body/receipt minute plus legacy compatibility. Equal amount/date transactions stay for review where uncertain. For identical alerts without a reference it is impossible to guarantee perfect identity.
- Diagnostics counts inbox rows read, parsed entries queued, added, duplicate, protected older alerts and skipped-parser reasons, plus last successful scan. The native broad INR filter means not every inbox row reaches the parser. Counts may overlap (e.g. historical reviewed). Unreviewed messages are only in memory, scan again if app closes. The queue is limited to 1,000 entries.
- Read/receive permissions are independent and restricted by Android device/installer. RCS, UPI-app notifications, WhatsApp and email are not in the SMS inbox. Do not share OTPs or full account numbers.

## Device test checklist

Run the synthetic parser tests with `node tests/engine.cjs`. On your device, check account, direction and amount in the Smart SMS review queue.

On Android, verify installation as an update, backup restore, permissions, new alerts while the app is open and after closing, history scan, transfer match, duplicate rescan, widget privacy, and notification alarms. If a scan fails, record the diagnostic error class and permission status, not the message body. If the inbox count is 0, check time range, device messages and READ_SMS permission.

## Research and validation

Original rule-based parser; no external parser model, service or copied library code. Synthetic fixtures reflect user-supplied IDFC FIRST and HDFC structures and the following public examples:
- https://github.com/issaczerubbabel/L-Edgar/issues/91 (mixed debit and payee credit)
- https://github.com/rahatsayyed/BankSMSParser (HDFC style)
- https://github.com/ikppramesh/EveryPaisa/blob/main/TEST_TRANSACTIONS.md (bank/card formats)
- https://www.techwithgalvan.in/blog/automate-expense-tracking-bank-sms (SBI/ICICI formats)
- https://developer.android.com/reference/android/provider/Telephony.Sms.Intents (SMS broadcast)

Run node tests/engine.cjs from the project folder. Regression and 9 synthetic bank/wallet fixtures passed. Java parsed syntactically and Android XML is well-formed. Android SDK, APK signing, emulator and physical-device testing were unavailable here; native integration remains unverified.
