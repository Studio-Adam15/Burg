# BURGERIZZ Security Specification & Dirty Dozen Payloads

## Data Invariants
1. Public visitors may read `products`, `categories`, `menuSheets`, and `settings`, and may create a new `orders` document only when `status == 'New'`, `createdAt == request.time`, `updatedAt == request.time`, and all schema bounds pass.
2. Public visitors and unauthenticated callers can never `get`, `list`, `update`, or `delete` `orders` (strict PII isolation for customer names, phone numbers, and delivery addresses).
3. Only verified administrators (`isAdmin()`) may write to `products`, `categories`, `menuSheets`, `settings`, `admins`, or read/update/delete `orders`.
4. All document IDs (`{productId}`, `{categoryId}`, `{sheetId}`, `{orderId}`, `{settingId}`, `{adminId}`) must match `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
5. Every string field enforces explicit `.size()` boundaries; every array (`items`) enforces `size() >= 1 && size() <= 30`; every update validates full entity integrity via `isValid*()`.
6. Spoofed admin emails without `email_verified == true` are rejected.

## The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Order Create**: `{ ..., isAdmin: true }` -> Rejected by `keys().hasOnly(...)`.
2. **Pre-Confirmed Order Status**: Creating an order with `status: "Completed"` -> Rejected (`status == 'New'` required on create).
3. **Spoofed Timestamp on Order Create**: `{ createdAt: "2020-01-01T00:00:00Z" }` -> Rejected (`createdAt == request.time` required).
4. **Negative Total Manipulation**: `{ subtotal: -50, total: -50 }` -> Rejected (`subtotal >= 0 && total >= 0`).
5. **Empty Items Array**: `{ items: [] }` -> Rejected (`items.size() >= 1`).
6. **Oversized Items Array (DoS)**: `{ items: [/* 35 items */] }` -> Rejected (`items.size() <= 30`).
7. **ID Poisoning**: Creating `/orders/../../../etc/passwd` or 500-char ID -> Rejected by `isValidId(orderId)`.
8. **Customer PII Enumeration**: Unauthenticated or non-admin `list` or `get` on `/orders` -> Rejected (`isAdmin()` required).
9. **Unauthorized Menu Tampering**: Non-admin creating or updating `/products/{id}` -> Rejected (`isAdmin()` required).
10. **Self-Privilege Escalation**: User writing `/admins/$(request.auth.uid)` -> Rejected (`isAdmin()` required).
11. **Unverified Admin Email Spoof**: Token with admin email string and `email_verified: false` -> Rejected.
12. **Immutable Order Field Mutation**: Admin or user changing `createdAt` or `orderNumber` on order update -> Rejected (`incoming().createdAt == existing().createdAt && incoming().orderNumber == existing().orderNumber`).
