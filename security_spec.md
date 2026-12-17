# HarvestDirect Security Specification

## 1. Data Invariants
- `storeSettings/paymentAccount`: Writable strictly by verified Owner/Admin (`isAdmin()`). Readable via single-document `get` so customers on any device can view checkout payment instructions; `list` is disabled.
- `products/{productId}`: Publicly readable catalog; create/update/delete restricted strictly to verified Store/Owner admins (`isAdmin()`).
- `users/{userId}`: Contains PII (`phone`, `address`). Isolated strictly to `userId == request.auth.uid` or `isAdmin()`. Blanket `list` is restricted to admins only.
- `orders/{orderId}`: Contains customer PII. `customerUid` must equal `request.auth.uid` on create, initial `status` must be `'Confirmed'`, and `createdAt`/`updatedAt` must equal `request.time`. Customers can only read or cancel their own `'Confirmed'` orders; only `isAdmin()` can transition fulfillment statuses (`Harvested`, `Out for Delivery`, `Delivered`).
- `admins/{adminUid}`: Self-assignment blocked; only existing verified admins (`nareshroyal803@gmail.com` or existing `/admins/{uid}` docs) can grant or revoke store manager access.

## 2. Adversarial "Dirty Dozen" Payloads Blocked by Rules
1. Unauthenticated write to `storeSettings/paymentAccount` -> `PERMISSION_DENIED`.
2. Non-admin customer attempting to overwrite `upiId` in `storeSettings/paymentAccount` -> `PERMISSION_DENIED`.
3. Unverified email admin spoof (`email_verified: false`) -> `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) on `users/{uid}` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
5. Cross-user PII read (`get /users/otherUid`) by non-admin -> `PERMISSION_DENIED`.
6. Order identity spoofing (`customerUid != request.auth.uid` on `create /orders/{id}`) -> `PERMISSION_DENIED`.
7. Order status shortcutting (`status: 'Delivered'` on create by customer) -> `PERMISSION_DENIED`.
8. Non-admin customer modifying `total` or `farmerPayout` on update -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(['status', 'updatedAt'])`).
9. Client timestamp tampering (`createdAt` != `request.time`) -> `PERMISSION_DENIED`.
10. Oversized ID injection (`> 128` chars or invalid chars) -> `PERMISSION_DENIED` (`isValidId`).
11. Unauthenticated `list /orders` scraping -> `PERMISSION_DENIED`.
12. Non-admin writing to `admins/{uid}` to escalate privileges -> `PERMISSION_DENIED`.
