# Apply these changes to Forever Notes

Copy each file to the same path, exactly as written. Do not rewrite, reformat or redesign anything.
These files were built on commit 9f75308. If the app has changed since then, stop and say so
before replacing any file.

New files
- src/lib/use-notifications.ts
- src/components/ledger/NotificationBell.tsx
- src/components/ledger/ReplyBox.tsx
- src/components/ledger/SendLetterOverlay.tsx

Replace
- src/components/ledger/LedgerShell.tsx
- src/components/ledger/LetterView.tsx
- src/routes/_authenticated/pov.new.tsx
- src/lib/firebase-admin.ts
- src/styles.css
- firestore.rules

No new packages are needed. After copying, deploy firestore.rules to the app's Firestore database.

What this adds
1. Notification bell for the partner's new or revised letters (in-app only).
2. A reply thread under every letter.
3. Hover animation on the navigation bar.
4. Envelope and paper plane animation on "File this letter".
