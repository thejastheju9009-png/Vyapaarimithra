# VyaapaarMitra AI Firestore Security Specification

## 1. Data Invariants
1. Every private shop document (`users`, `shops`, `products`, `transactions`, `customers`, `customer_payments`, `customer_credit_scores`, `suppliers`, `inventory`, `alerts`, `forecasts`, `credit_passports`, `business_reports`, `scheme_recommendations`) MUST carry `userId == request.auth.uid` and may only be read, listed, created, updated, or deleted by its owning user.
2. Every shop-scoped collection document (except `users` and `shops`) MUST reference an existing `shops/{shopId}` document whose `userId == request.auth.uid`.
3. `userId`, `shopId`, and `createdAt` are immutable once created.
4. `createdAt` and `updatedAt` must equal `request.time` on creation and update respectively.
5. Unauthenticated requests MUST be denied on all collections (`match /{document=**} { allow read, write: if false; }`).
6. No arbitrary shadow fields are allowed (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).
7. Every string field is bounded by `.size()` and document IDs match `^[a-zA-Z0-9_\-]+$` up to 128 characters.
8. `buying_groups` only exposes consented group order metadata (`creatorShopName`, `location`, `productName`, `targetQuantity`, `currentQuantity`, `individualPrice`, `groupPrice`) and never exposes private shop sales, profits, or customer PII.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read**: User B attempts `getDoc(doc(db, 'transactions', userATxId))` -> DENIED.
2. **Cross-Tenant List Scraping**: User B attempts `getDocs(collection(db, 'transactions'))` without `where('userId', '==', userB.uid)` -> DENIED.
3. **Identity Spoofing on Create**: User B attempts `addDoc(collection(db, 'products'), { userId: userA.uid, shopId: userAShopId, ... })` -> DENIED.
4. **Orphaned Shop Reference**: User A attempts `addDoc(collection(db, 'products'), { userId: userA.uid, shopId: 'non_existent_shop', ... })` -> DENIED.
5. **Shadow Field Injection**: User A attempts `setDoc(doc(db, 'users', userA.uid), { ..., isAdmin: true })` -> DENIED.
6. **Immutable Owner Reassignment**: User A attempts `updateDoc(doc(db, 'shops', shopId), { userId: userB.uid })` -> DENIED.
7. **Timestamp Forgery**: User A attempts `addDoc(collection(db, 'transactions'), { ..., createdAt: new Date('2020-01-01') })` -> DENIED.
8. **ID Poisoning**: User A attempts `setDoc(doc(db, 'products', 'a'.repeat(300)), ...)` -> DENIED.
9. **Type / Value Poisoning**: User A attempts `updateDoc(doc(db, 'products', prodId), { sellingPrice: "free" })` -> DENIED.
10. **Terminal State Bypass**: User A attempts `updateDoc(doc(db, 'buying_groups', groupId), { productName: 'Oil' })` after `status == 'completed'` -> DENIED.
11. **Array Flood Attack**: User A attempts `addDoc(collection(db, 'customer_credit_scores'), { ..., reasons: new Array(100).fill('x') })` -> DENIED.
12. **Unauthenticated Write**: Unauthenticated client attempts `setDoc(doc(db, 'alerts', 'a1'), ...)` -> DENIED.
