# Security Specification — ArtéNova Shop Admin & Storefront

## 1. Data Invariants
1. **Catalog & Product Integrity**: Only verified admins (`isAdmin()`) can create, update, delete, or soft-delete (`status: 'deleted'`) documents in `/products/{productId}` and `/catalogs/{catalogId}`. Public visitors may only read them (`get`, `list`).
2. **RBAC Anti-Escalation**: Non-admin users creating their `/users/{userId}` document must strictly set `role == 'customer'` and `status == 'active'`, and can never modify `role`, `status`, `ordersCount`, or `totalSpent`. Only `isAdmin()` can write to `/admins/{uid}` or promote/suspend users.
3. **PII Isolation**: `/users/{userId}` contains PII (`email`, `phone`, `address`). Reads (`get`, `list`) are strictly restricted to `isOwner(userId)` or `isAdmin()`.
4. **Cart & Order Ownership**: Shoppers may only create/read/update/delete their own `/carts/{uid}` (`cartId == request.auth.uid && userId == request.auth.uid`) and create `/orders/{orderId}` with `userId == request.auth.uid` and `status == 'pending'`.
5. **Temporal Integrity & Strict Schema Keys**: All `createdAt` / `updatedAt` timestamps on authenticated writes must equal `request.time`. All documents reject shadow fields via `hasAll` + `hasOnly` and enforce string `.size()` limits and regex ID checks (`isValidId()`).
6. **Terminal State Protection**: Once an order reaches `delivered` or `cancelled`, non-admins cannot modify it.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Product Creation**: Anonymous client attempts `POST /products/p99` -> Denied (`isAdmin()` required).
2. **Customer Self-Escalation on Signup**: User `u1` creates `/users/u1` with `role: "admin"` -> Denied (`role == 'customer'` required).
3. **Customer Profile Update Escalation**: User `u1` updates `/users/u1` changing `role` to `"admin"` -> Denied (`affectedKeys().hasOnly(...)` blocks `role`).
4. **Shadow Field Injection on Order**: User `u1` creates `/orders/o1` with an extra ghost field `isVerified: true` -> Denied (`hasOnly` blocks shadow fields).
5. **ID Poisoning (1KB ID)**: User `u1` attempts write to `/orders/${'a'.repeat(500)}` -> Denied (`isValidId()` rejects > 128 chars).
6. **PII Scraping (`list /users`)**: Non-admin authenticated user `u1` queries `collection(db, 'users')` -> Denied (`isAdmin() || resource.data.uid == request.auth.uid`).
7. **Other User Cart Hijack**: User `u1` reads or writes `/carts/u2` -> Denied (`cartId == request.auth.uid` failed).
8. **Order Spoofing (`userId` mismatch)**: User `u1` creates `/orders/o2` with `userId: "u2"` -> Denied (`incoming().userId == request.auth.uid` failed).
9. **Order State Shortcutting**: User `u1` creates `/orders/o3` directly with `status: "delivered"` -> Denied (`incoming().status == 'pending'` required for non-admin create).
10. **Terminal Order Mutation**: User `u1` updates `/orders/o4` whose `status == "delivered"` -> Denied (terminal state lock for non-admins).
11. **Unverified Email Spoof**: User with `email: "merphy.softwareengineer@gmail.com"` and `email_verified: false` attempts admin write -> Denied (`email_verified == true` enforced).
12. **Client Timestamp Forgery**: User `u1` creates `/orders/o5` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> Denied (`incoming().createdAt == request.time`).
