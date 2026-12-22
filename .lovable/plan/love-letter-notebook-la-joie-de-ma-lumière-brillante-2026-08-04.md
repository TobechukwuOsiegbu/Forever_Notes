# Love Letter Notebook — "**La Joie De Ma Lumière Brillante**"

A shared notebook where two partners write letters to each other, keep them in one archive, and revise them over time. Design direction: **Marginalia ledger** — aged paper, ink-dark serif type, oxblood wax-seal accent, handwritten signatures, dates as marginalia.

We build in three steps. Step 1 is the whole visual foundation with realistic sample letters, so we can judge the feel before any accounts or database work.

## Step 1 — The notebook, built for real (this step)

- Establish the design system from the chosen direction: paper #E0C9A6  , ink `#1c1917`, oxblood `#7f1d1d`, Cormorant Garamond headings, EB Garamond body, JetBrains Mono for dates and revision traces, Mrs Saint Delafield for signatures. Paper grain and wood-drawer textures, slow paper-in reveals.
- Home (`/`) becomes the ledger: masthead with notebook title and volume line, a left index of letters grouped by season (date, italic title, first-line excerpt), and the opened letter to the right on a paper sheet.
- The opened letter keeps the direction exactly: entry number, italic title, place line, letter body, handwritten signature, "Edit manuscript" button beside the wax-seal initial, marginalia note in the left margin, and the revision trace rule underneath.
- Letter reading view at its own route (`/letters/$id`) so each letter is linkable.
- Compose/edit view: same paper sheet, but title, place, body and signature become editable fields with a Save action and a Discard action. Writing feels like writing on the page, not filling a form.
- Revision history panel: list of past versions with timestamp and who saved it, opening a read-only view of that version.
- All content comes from sample letters in this step so the flow is fully clickable.

## Step 2 — Accounts and pairing

- Turn on Lovable Cloud for login and storage. Email + password sign-in, plus Google.
- Auth screen styled as the notebook's first page.
- Each person gets a profile with a display name and a signature name (what appears in handwriting at the bottom of their letters) and an initial for the wax seal.
- One notebook shared by two people: the first partner creates the notebook and gets an invite code; the second joins with that code. The notebook holds the title and volume line shown in the masthead.
- The ledger becomes private: only the two members can read or write it.

## Step 3 — Real letters, stored and revised

- Letters saved to the database with title, place line, body, author, and created date; entry numbers assigned in order.
- Editing a letter saves a new revision instead of overwriting: the revision list becomes real history, and the marginalia shows the true "edited on" date.
- Index, reading view, compose view and history all read live data.
- Optional touches to decide later: marking a letter as read by the other partner, drafts only the author can see, attaching a photo to a letter.

## Technical notes

- TanStack Start with file routes: `/` (ledger index + most recent letter), `/letters/$id`, `/letters/$id/edit`, `/letters/new`, `/auth`, and gated routes under `_authenticated/`.
- Design tokens ported verbatim from the chosen direction into `src/styles.css` as oklch semantic tokens (`--paper`, `--ink`, `--oxblood`, plus paper-sheet shadow and the `ease-out-expo` easing). No hardcoded color utilities in components.
- Fonts loaded via a `<link>` in `src/routes/__root.tsx`, not a CSS `@import`.
- Step 2 adds Cloud tables: `profiles`, `notebooks`, `notebook_members`, with row-level security so only members of a notebook see its rows. Step 3 adds `letters` and `letter_revisions` with the same membership rules.
- Data reads go through server functions and route loaders; letter writes go through authenticated server functions so authorship is derived from the signed-in user, never from the browser.
- Per-route head metadata for the ledger and letter pages.