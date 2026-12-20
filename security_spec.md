# TassarWeavers Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin Authority**: Only verified admins (`exists(/admins/$(uid))` or verified owner email) may create, update, or delete `products` and `site_settings`, or read/update/delete PII-bearing `orders` and `custom_designs`.
2. **PII Isolation**: Customer names, full phone numbers, and shipping addresses in `orders` and `custom_designs` are never readable or listable by unauthenticated or non-admin users.
3. **Atomic Order + Tracking Mirror**: Every `orders/{orderId}` creation must atomically create its matching non-PII `order_tracking/{orderId}` document in the same batch (`existsAfter`), starting strictly in `status == 'Pending'`.
4. **Immutable Audit Fields**: `createdAt` must equal `request.time` on creation and never change on update. `orderCode` and `requestCode` are immutable once created.
5. **Strict Key & Size Bounds**: Every write validates `keys().hasAll(...)` + `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, and enforces `.size()` limits on all strings and lists.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Product Create**: Anonymous user attempts `create` on `/products/prod-1`.
2. **Product Shadow Field Injection**: Admin attempts `create` on `/products/prod-2` with extra `{ isFeaturedHack: true }`.
3. **Invalid Category Poisoning**: Admin attempts `create` on `/products/prod-3` with `category: "Dhoti Pancha"` (non-normalized) or `"Hacked"`.
4. **Oversized Product Images Array**: Admin attempts `create` on `/products/prod-4` with 6 images (`> 5`).
5. **Order PII Scrape (`list`)**: Unauthenticated or non-admin user queries `collection('orders')`.
6. **Order PII Direct Read (`get`)**: Non-admin user fetches `/orders/TW-123456`.
7. **Order Status Bypass on Create**: Customer creates `/orders/TW-123456` with `status: "Delivered"`.
8. **Orphaned Order (No Tracking Mirror)**: Customer creates `/orders/TW-999999` without atomic `order_tracking/TW-999999` batch write.
9. **Spoofed Timestamp on Order**: Customer creates `/orders/TW-123456` with backdated `createdAt`.
10. **Order Tracking Scrape (`list`)**: Unauthenticated user queries `collection('order_tracking')`.
11. **Custom Design PII Read / Status Tamper**: Non-admin user reads `/custom_designs/CD-123456` or sets `status: "Completed"` on create.
12. **Path Variable Poisoning**: Attacker targets `/products/invalid$id*with>bad<chars` or >128-char document ID.
