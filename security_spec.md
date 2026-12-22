# Security Specification — Forever Notes (Firestore)

## 1. Data Invariants

1. **Identity & Email Verification**: All user reads and writes require `request.auth != null` and `request.auth.token.email_verified == true` (except reading one's own pending verification status before verification).
2. **PII Isolation**: User email addresses are stored exclusively in `/users/{userId}/private/info`, never in `/users/{userId}`, and are readable only by `userId == request.auth.uid` or `isAdmin()`.
3. **RBAC / Admin Bootstrapping**:
   - Primary owner (`thuggt450@gmail.com` with `email_verified == true`) and UIDs present in `/admins/{uid}` satisfy `isAdmin()`.
   - Non-admin users cannot set `role: "admin"` or `isSuspended: true` on creation, cannot modify `role` or `isSuspended` on update, and cannot write to `/admins`.
4. **Atomic Mutual Pairing**:
   - `/pairCodes/{code}` prohibits `allow list` so pairing codes cannot be enumerated.
   - Claiming a pairing code requires both `/pairCodes/{code}` and `/users/{ownerId}` to be unpaired (`partnerId == null`), updates only `partnerId` and `updatedAt` (validated to `request.time`), and enforces mutual linking via `getAfter(/users/$(request.auth.uid)).data.partnerId == ownerId`.
5. **Letters & Subcollection Master Gate**:
   - Letters can only be created with `authorId == request.auth.uid`, updated by the author (without changing `authorId` or `createdAt`) or an admin, and read only by the author, their paired partner, or an admin.
   - Revisions under `/letters/{letterId}/revisions/{revisionId}` verify the parent `/letters/{letterId}` document via `get(...)` and allow creation only by the parent letter's author.
6. **Temporal Integrity & Field Allowlists**:
   - `createdAt == request.time` on create; `updatedAt == request.time` on create and update; immutable fields (`id`, `authorId`, `createdAt`) cannot change on update.
   - Every `create` checks `keys().hasAll(...) && keys().hasOnly(...)`; every `update` checks `affectedKeys().hasOnly(...)` inside the action branches.

## 2. "Dirty Dozen" Malicious Payloads (All Must Fail with `PERMISSION_DENIED`)

1. **Unauthenticated read of `/users/{uid}`** — No `request.auth`.
2. **Unverified email write to `/letters/{id}`** — `email_verified: false`.
3. **Self-promotion on signup (`/users/{uid}` create)** — Payload sets `role: "admin"`.
4. **Role escalation on update (`/users/{uid}` update)** — Authenticated non-admin updates `role: "admin"` or `isSuspended: false`.
5. **Ghost field injection ("Shadow Update")** — Update `/users/{uid}` with `displayName: "X"` plus extra unknown key `isVerified: true`.
6. **Email spoofing** — `email: "thuggt450@gmail.com"` with `email_verified: false` reading `/adminAuditLogs`.
7. **PII blanket read** — Signed-in partner attempts `get` on `/users/{partnerId}/private/info`.
8. **Pairing code enumeration** — Signed-in user calls `list` on `/pairCodes`.
9. **Hijack already-paired user** — Third user updates `/users/{targetId}` `partnerId` when `existing().partnerId != null`.
10. **Non-atomic pairing** — User B updates User A's `partnerId` without updating their own `/users/{B}` in the same `writeBatch`.
11. **Oversized string DoW** — Create `/letters/{id}` with 100KB `body` or 5KB document ID.
12. **Client-forged timestamp / author spoofing** — Create `/letters/{id}` with `authorId != request.auth.uid` or `createdAt` in the past.
