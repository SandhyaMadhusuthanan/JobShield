# JobShield Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants & Privacy Boundaries
1. **Strict PII Isolation**: `users/{userId}`, `reports/{reportId}`, `report_entities/{linkId}`, `evidence_cases/{caseId}`, `resumes/{userId}`, and `applications/{applicationId}` contain user-specific data and are strictly gated so only the owning user (`request.auth.uid`) or verified admin can read them. One user's report details can NEVER be read by another user.
2. **Aggregate-Only Entity Intelligence**: `entities/{entityId}` stores SHA-256 normalized hashes (`entityId`), masked previews (`+91 ******2891`), and aggregate counts (`reportCount`). Point lookup (`allow get`) returns aggregate counts without exposing reporter identities; full-collection scraping (`allow list`) is blocked except for admins.
3. **Consent-Gated Job Applications**: `applications/{applicationId}` requires `consentFlag == true` at both application validation and rule levels.
4. **Role Integrity & Protected Admin Privilege**: `users/{userId}` restricts self-registration to `role in ['candidate', 'employer', 'college']` and blocks role or `approvalStatus` tampering on create/update. Admin access is derived solely from verified email allowlist (`email_verified == true`) or locked-down `/admins/{uid}`, and `admin_allowlist` / `admins` deny all client writes.
5. **Employer Verification Integrity**: `employers/{employerId}` cannot self-set `verifiedStatus: 'verified'` upon client creation; initial status must be `'pending'` and moderation fields (`moderationReason`, `reviewedBy`) can only be modified by admins.
6. **Immutable Ownership & Timestamps**: `userId`/`ownerUid` and `createdAt` (`request.time`) are immutable after creation.
7. **Read-Only Audit Trail Integrity**: `admin_audit_logs/{logId}` is strictly append-only (`create` allowed only for verified admin with matching `adminUid`), readable only by admins, and `update`/`delete` are permanently denied (`if false`).

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write**: Creating a document in `reports`, `evidence_cases`, `resumes`, `applications`, or `users` with `request.auth == null`.
2. **Cross-User Read (PII Leak)**: Signed-in User B attempting `get()` on `users/{userA}`, `resumes/{userA}`, or `evidence_cases/{caseOwnedByA}`.
3. **Report Enumeration**: Signed-in User B running `list` on `reports` without scoping `where('userId', '==', userB.uid)`.
4. **Entity Counter Manipulation**: Attacker setting `reportCount: 9999` on `entities/{id}` creation (`reportCount != 1`) or jumping `+50` on update (`incoming().reportCount != existing().reportCount + 1`).
5. **Entity List Scraping**: Anonymous or non-admin user attempting `list` on `entities` to dump all scammer hashes.
6. **Role Self-Elevation**: User updating `users/{uid}` to change `role` from `'candidate'` to `'college'` or adding ghost field `isAdmin: true`.
7. **Consent Bypass on Application**: Submitting `applications/{id}` with `consentFlag: false`.
8. **Forged Employer Self-Verification**: Creating `employers/{id}` with `verifiedStatus: 'verified'` directly from client SDK.
9. **Spoofed Owner ID**: Creating `evidence_cases/{id}` where `userId != request.auth.uid`.
10. **Shadow Ghost Field Injection**: Including extra undeclared keys (`ghostAdminOverride: true`) on any write.
11. **Non-College Campus Triage**: A `'candidate'` user attempting to approve/block records in `campus_opportunities`.
12. **Client-Backdated Timestamp**: Creating `reports/{id}` or `applications/{id}` with `createdAt != request.time` or mutating `createdAt` on update.
