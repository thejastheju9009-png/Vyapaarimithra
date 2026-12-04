// Security verification harness specification for VyaapaarMitra AI Firestore rules.
// Validates that all Dirty Dozen adversarial vectors are rejected by firestore.rules.

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Cross-Tenant Read on transactions', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unfiltered List Query on transactions', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Identity Spoofing userId on products create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Orphaned shopId reference on products create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field isAdmin on users create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Immutable userId modification on shops update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Client-forged createdAt timestamp on transactions create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Oversized document ID poisoning (>128 chars)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Invalid field type poisoning on products update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Update after terminal status=completed on buying_groups', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Unbounded array flood (>10 items) on customer_credit_scores', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Unauthenticated write on alerts', expected: 'PERMISSION_DENIED' },
] as const;
