# Security Specification & Hardening Audit

## 1. Data Invariants
1. **Strict Ownership**: Every document in `clients`, `quotes`, `companyProfiles`, and `serviceTemplates` belongs exclusively to the authenticated, email-verified user matching `ownerId == request.auth.uid`.
2. **No Cross-Tenant Read/List**: `allow get` and `allow list` strictly require `isVerifiedUser()` and `resource.data.ownerId == request.auth.uid` (or `userId == request.auth.uid` for `companyProfiles`).
3. **Immutable Identity & Creation Timestamp**: `ownerId` and `createdAt` can never be mutated after document creation.
4. **Temporal Integrity**: `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
5. **Bounded Arrays & String Lengths**: `areas` and `extras` arrays on `Quote` are strictly bounded to `<= 30` items, and every string field enforces explicit `.size()` boundaries matching `firebase-blueprint.json`.
6. **Terminal State Protection**: Once a `Quote` reaches `status == 'concluido'`, updates are blocked to preserve historical invoice/quote integrity (users duplicate into a new quote to revise).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/quotes/q1` with `request.auth == null`.
2. **Unverified Email Write**: Create `/clients/c1` with `email_verified == false`.
3. **Identity Spoofing on Create**: Create `/quotes/q1` with `ownerId: "victim_uid"` while signed in as `"attacker_uid"`.
4. **Ghost Field Injection (Shadow Update)**: Create `/clients/c1` with an extra undeclared field `isAdmin: true`.
5. **ID Poisoning**: Create `/clients/invalid$id!` with special characters or > 128 chars.
6. **Owner Hijack on Update**: Update `/quotes/q1` changing `ownerId` to another UID.
7. **Timestamp Forgery**: Create `/quotes/q1` with client-supplied past `createdAt` instead of `request.time`.
8. **Unbounded Array Exhaustion**: Create `/quotes/q1` with `areas` containing 31 items.
9. **String Overflow (Denial of Wallet)**: Create `/clients/c1` with `name` of 500 characters (> 120).
10. **Terminal State Bypass**: Update `/quotes/q1` when existing `status == 'concluido'`.
11. **Invalid Enum Injection**: Create `/quotes/q1` with `status: "hacked"` or `propertyType: "Castelo"`.
12. **Blanket List Scraping**: Query `/clients` or `/quotes` without filtering by `ownerId == request.auth.uid`.
