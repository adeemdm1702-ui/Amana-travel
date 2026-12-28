# AMANA TRAVEL Tiaret — Security Specification

## 1. Data Invariants
1. Only verified Google account `adeemdm1702@gmail.com` or active `director` staff in `staffByEmail` can manage staff roles, central agency settings, and read audit logs.
2. Customers cannot self-assign staff roles, mark bookings as `CONFIRMED`, set `paidAmount > 0`, or approve reviews.
3. Payment receipts uploaded by customers always enter `UNDER_REVIEW`; automatic payment confirmation is strictly prohibited.
4. Customer PII (`bookings`, `customers`, `notifications`) is readable only by the owning `userId` or authorized agency staff.
5. Financial ledger (`transactions`) is accessible strictly to `director` and `finance` roles.
6. Public catalog queries return only `isPublished == true` programs and `approved == true` reviews.
7. Every document ID and string field is strictly length-bounded to prevent resource poisoning.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. Customer creating a booking with `status: "CONFIRMED"` -> DENIED.
2. Customer creating a booking with `paidAmount: 219000` -> DENIED.
3. Customer updating their booking with `userId: "someone-else"` -> DENIED.
4. Customer adding shadow field `isVerified: true` to a booking -> DENIED.
5. Unauthenticated user listing `/bookings` -> DENIED.
6. Reception employee attempting to read or write `/transactions` -> DENIED.
7. Unverified email matching admin email attempting to update `/settings/agency` -> DENIED.
8. Customer attempting to create a review with `approved: true` -> DENIED.
9. Customer attempting to read another user's `/customers/{otherUid}` profile -> DENIED.
10. Attacker sending a 1.5KB string as document ID in `/programs/{id}` -> DENIED.
11. Staff without `director` role attempting to delete `/auditLogs/{id}` -> DENIED (immutable).
12. Customer attempting to upload a receipt on another user's booking -> DENIED.
