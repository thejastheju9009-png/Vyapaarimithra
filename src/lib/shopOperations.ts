import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';
import type {
  BuyingGroupRecord,
  CustomerRecord,
  LanguageCode,
  Product,
  ShopProfile,
  SupplierRecord,
  TransactionRecord,
} from '../types';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function saveUserAndShopProfile(params: {
  uid: string;
  ownerName: string;
  businessName: string;
  email: string;
  mobile: string;
  category: string;
  location: string;
  preferredLanguage: LanguageCode;
  existingShopId?: string;
}): Promise<string> {
  const ownerName = params.ownerName.trim().slice(0, 120);
  const businessName = params.businessName.trim().slice(0, 160);
  const email = params.email.trim().slice(0, 180);
  const mobile = params.mobile.trim().slice(0, 20);
  const category = params.category.trim().slice(0, 80);
  const location = params.location.trim().slice(0, 160);

  if (!ownerName) throw new Error('Owner name is required.');
  if (!businessName) throw new Error('Business name is required.');
  if (email.length < 3) throw new Error('A valid email address is required.');
  if (!mobile) throw new Error('Mobile number is required.');
  if (!category) throw new Error('Business category is required.');
  if (!location) throw new Error('Shop location is required.');

  const shopId = params.existingShopId || `shop_${params.uid}`;
  const userRef = doc(db, 'users', params.uid);
  const shopRef = doc(db, 'shops', shopId);

  let userExists = false;
  let shopExists = false;

  try {
    const [userSnap, shopSnap] = await Promise.all([getDoc(userRef), getDoc(shopRef)]);
    userExists = userSnap.exists();
    shopExists = shopSnap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `shops/${shopId}`);
  }

  const batch = writeBatch(db);

  if (userExists) {
    batch.update(userRef, {
      ownerName,
      email,
      mobile,
      preferredLanguage: params.preferredLanguage,
      shopId,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(userRef, {
      userId: params.uid,
      ownerName,
      email,
      mobile,
      preferredLanguage: params.preferredLanguage,
      shopId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (shopExists) {
    batch.update(shopRef, {
      ownerName,
      businessName,
      email,
      mobile,
      category,
      location,
      preferredLanguage: params.preferredLanguage,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(shopRef, {
      shopId,
      userId: params.uid,
      ownerName,
      businessName,
      email,
      mobile,
      category,
      location,
      preferredLanguage: params.preferredLanguage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return shopId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}`);
  }
}

export async function updateLanguagePreference(
  uid: string,
  shopId: string | undefined,
  lang: LanguageCode
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    preferredLanguage: lang,
    updatedAt: serverTimestamp(),
  });
  if (shopId) {
    batch.update(doc(db, 'shops', shopId), {
      preferredLanguage: lang,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function addProductToFirestore(
  uid: string,
  shopId: string,
  input: Omit<Product, 'id' | 'shopId' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const normalizedName = input.name.trim().toLowerCase();
  if (!normalizedName) {
    throw new Error('Product name is required.');
  }

  let existingNames = new Set<string>();
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'products'), where('userId', '==', uid))
    );
    existingNames = new Set(
      existingSnap.docs.map((d) => String(d.data().name || '').trim().toLowerCase())
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }

  if (existingNames.has(normalizedName)) {
    throw new Error(`Product "${input.name.trim()}" already exists in your inventory.`);
  }

  const id = makeId('prod');
  const invId = makeId('inv');
  const batch = writeBatch(db);

  const productPayload: Record<string, unknown> = {
    shopId,
    userId: uid,
    name: input.name.trim().slice(0, 120),
    category: input.category.trim().slice(0, 80),
    unit: input.unit.trim().slice(0, 30),
    costPrice: Math.max(0, Number(input.costPrice) || 0),
    sellingPrice: Math.max(0, Number(input.sellingPrice) || 0),
    stock: Math.max(0, Number(input.stock) || 0),
    minStock: Math.max(0, Number(input.minStock) || 0),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.expiryDate) {
    productPayload.expiryDate = input.expiryDate.slice(0, 32);
  }
  if (typeof input.discountPercent === 'number') {
    productPayload.discountPercent = Math.max(0, Math.min(100, input.discountPercent));
  }

  batch.set(doc(db, 'products', id), productPayload);
  batch.set(doc(db, 'inventory', invId), {
    shopId,
    userId: uid,
    productId: id,
    productName: input.name.trim().slice(0, 120),
    changeType: 'restock',
    quantityDelta: Math.max(0, Number(input.stock) || 0),
    previousStock: 0,
    newStock: Math.max(0, Number(input.stock) || 0),
    note: 'Initial product entry',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
  }
}

export async function addProductIfMissing(
  uid: string,
  shopId: string,
  input: Omit<Product, 'id' | 'shopId' | 'userId' | 'createdAt' | 'updatedAt'>,
  knownNamesLower?: Set<string>
): Promise<{ status: 'saved' | 'skipped'; id?: string }> {
  const normalizedName = input.name.trim().toLowerCase();
  if (knownNamesLower?.has(normalizedName)) {
    return { status: 'skipped' };
  }

  let existingNames = knownNamesLower;
  if (!existingNames) {
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'products'), where('userId', '==', uid))
      );
      existingNames = new Set(
        existingSnap.docs.map((d) => String(d.data().name || '').trim().toLowerCase())
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'products');
    }
    if (existingNames.has(normalizedName)) {
      return { status: 'skipped' };
    }
  }

  const id = makeId('prod');
  const invId = makeId('inv');
  const batch = writeBatch(db);

  const productPayload: Record<string, unknown> = {
    shopId,
    userId: uid,
    name: input.name.trim().slice(0, 120),
    category: input.category.trim().slice(0, 80),
    unit: input.unit.trim().slice(0, 30),
    costPrice: Math.max(0, Number(input.costPrice) || 0),
    sellingPrice: Math.max(0, Number(input.sellingPrice) || 0),
    stock: Math.max(0, Number(input.stock) || 0),
    minStock: Math.max(0, Number(input.minStock) || 0),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.expiryDate) {
    productPayload.expiryDate = input.expiryDate.slice(0, 32);
  }
  if (typeof input.discountPercent === 'number') {
    productPayload.discountPercent = Math.max(0, Math.min(100, input.discountPercent));
  }

  batch.set(doc(db, 'products', id), productPayload);
  batch.set(doc(db, 'inventory', invId), {
    shopId,
    userId: uid,
    productId: id,
    productName: input.name.trim().slice(0, 120),
    changeType: 'restock',
    quantityDelta: Math.max(0, Number(input.stock) || 0),
    previousStock: 0,
    newStock: Math.max(0, Number(input.stock) || 0),
    note: 'Initial product entry',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    knownNamesLower?.add(normalizedName);
    return { status: 'saved', id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
  }
}

export async function updateProductInFirestore(
  productId: string,
  updates: Partial<Pick<Product, 'name' | 'category' | 'unit' | 'costPrice' | 'sellingPrice' | 'stock' | 'minStock' | 'expiryDate' | 'discountPercent'>>
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 120);
  if (updates.category !== undefined) payload.category = updates.category.trim().slice(0, 80);
  if (updates.unit !== undefined) payload.unit = updates.unit.trim().slice(0, 30);
  if (updates.costPrice !== undefined) payload.costPrice = Math.max(0, Number(updates.costPrice) || 0);
  if (updates.sellingPrice !== undefined) payload.sellingPrice = Math.max(0, Number(updates.sellingPrice) || 0);
  if (updates.stock !== undefined) payload.stock = Math.max(0, Number(updates.stock) || 0);
  if (updates.minStock !== undefined) payload.minStock = Math.max(0, Number(updates.minStock) || 0);
  if (updates.expiryDate !== undefined) payload.expiryDate = updates.expiryDate.slice(0, 32);
  if (updates.discountPercent !== undefined) payload.discountPercent = Math.max(0, Math.min(100, Number(updates.discountPercent) || 0));

  try {
    await updateDoc(doc(db, 'products', productId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function recordAtomicTransaction(params: {
  uid: string;
  shopId: string;
  tx: Omit<TransactionRecord, 'id' | 'shopId' | 'userId' | 'createdAt' | 'updatedAt'>;
  matchedProduct?: Product;
  matchedCustomer?: CustomerRecord;
}): Promise<string> {
  const txId = makeId('tx');
  const batch = writeBatch(db);
  const { uid, shopId, tx, matchedProduct, matchedCustomer } = params;

  const txPayload: Record<string, unknown> = {
    shopId,
    userId: uid,
    type: tx.type,
    totalAmount: Math.max(0, Number(tx.totalAmount) || 0),
    paymentMethod: tx.paymentMethod,
    transactionDate: tx.transactionDate.slice(0, 32),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (matchedProduct) {
    txPayload.productId = matchedProduct.id;
    txPayload.productName = matchedProduct.name.slice(0, 120);
  } else if (tx.productName) {
    txPayload.productName = tx.productName.trim().slice(0, 120);
  }
  if (typeof tx.quantity === 'number' && tx.quantity > 0) {
    txPayload.quantity = tx.quantity;
  }
  if (typeof tx.unitPrice === 'number' && tx.unitPrice >= 0) {
    txPayload.unitPrice = tx.unitPrice;
  }
  if (matchedCustomer) {
    txPayload.customerId = matchedCustomer.id;
    txPayload.customerName = matchedCustomer.name.slice(0, 120);
  } else if (tx.customerName) {
    txPayload.customerName = tx.customerName.trim().slice(0, 120);
  }
  if (tx.paymentReference) txPayload.paymentReference = tx.paymentReference.trim().slice(0, 120);
  if (tx.notes) txPayload.notes = tx.notes.trim().slice(0, 400);

  batch.set(doc(db, 'transactions', txId), txPayload);

  // Atomic stock adjustment
  const qty = Math.max(0, Number(tx.quantity) || 0);
  if (matchedProduct && qty > 0 && (tx.type === 'sale' || tx.type === 'credit' || tx.type === 'purchase')) {
    const delta = tx.type === 'purchase' ? qty : -qty;
    const prevStock = Number(matchedProduct.stock) || 0;
    const newStock = Math.max(0, prevStock + delta);
    batch.update(doc(db, 'products', matchedProduct.id), {
      stock: newStock,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'inventory', makeId('inv')), {
      shopId,
      userId: uid,
      productId: matchedProduct.id,
      productName: matchedProduct.name.slice(0, 120),
      changeType: tx.type === 'purchase' ? 'restock' : 'sale',
      quantityDelta: delta,
      previousStock: prevStock,
      newStock,
      note: `${tx.type} transaction ${txId}`,
      createdAt: serverTimestamp(),
    });
  }

  // Atomic Khata customer ledger update
  if (matchedCustomer && (tx.type === 'credit' || tx.type === 'repayment')) {
    const amt = Math.max(0, Number(tx.totalAmount) || 0);
    const nextCredit =
      tx.type === 'credit' ? matchedCustomer.totalCredit + amt : matchedCustomer.totalCredit;
    const nextPaid =
      tx.type === 'repayment' ? matchedCustomer.totalPaid + amt : matchedCustomer.totalPaid;
    const nextBalance = Math.max(0, nextCredit - nextPaid);

    const custUpdate: Record<string, unknown> = {
      totalCredit: nextCredit,
      totalPaid: nextPaid,
      outstandingBalance: nextBalance,
      updatedAt: serverTimestamp(),
    };
    if (tx.type === 'repayment') {
      custUpdate.lastPaymentDate = tx.transactionDate.slice(0, 32);
    }
    batch.update(doc(db, 'customers', matchedCustomer.id), custUpdate);

    batch.set(doc(db, 'customer_payments', makeId('pay')), {
      shopId,
      userId: uid,
      customerId: matchedCustomer.id,
      customerName: matchedCustomer.name.slice(0, 120),
      amount: amt,
      type: tx.type,
      paymentMethod: tx.paymentMethod,
      note: (tx.notes || `${tx.type} entry`).slice(0, 300),
      paymentDate: tx.transactionDate.slice(0, 32),
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return txId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `transactions/${txId}`);
  }
}

export async function deleteTransactionSafely(
  tx: TransactionRecord,
  matchedProduct?: Product
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'transactions', tx.id));
  if (matchedProduct && tx.quantity && tx.quantity > 0) {
    const reverseDelta = tx.type === 'purchase' ? -tx.quantity : tx.type === 'sale' || tx.type === 'credit' ? tx.quantity : 0;
    if (reverseDelta !== 0) {
      batch.update(doc(db, 'products', matchedProduct.id), {
        stock: Math.max(0, matchedProduct.stock + reverseDelta),
        updatedAt: serverTimestamp(),
      });
    }
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `transactions/${tx.id}`);
  }
}

export async function addCustomerToFirestore(
  uid: string,
  shopId: string,
  input: { name: string; phone: string; address?: string; dueDate?: string; consentGiven: boolean }
): Promise<string> {
  const id = makeId('cust');
  const payload: Record<string, unknown> = {
    shopId,
    userId: uid,
    name: input.name.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 20),
    totalCredit: 0,
    totalPaid: 0,
    outstandingBalance: 0,
    consentGiven: Boolean(input.consentGiven),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.address) payload.address = input.address.trim().slice(0, 240);
  if (input.dueDate) payload.dueDate = input.dueDate.slice(0, 32);

  try {
    await setDoc(doc(db, 'customers', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `customers/${id}`);
  }
}

export async function addSupplierToFirestore(
  uid: string,
  shopId: string,
  input: Omit<SupplierRecord, 'id' | 'shopId' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeId('sup');
  const payload: Record<string, unknown> = {
    shopId,
    userId: uid,
    name: input.name.trim().slice(0, 120),
    productName: input.productName.trim().slice(0, 120),
    unitPrice: Math.max(0, Number(input.unitPrice) || 0),
    deliveryCharge: Math.max(0, Number(input.deliveryCharge) || 0),
    creditTerms: input.creditTerms.trim().slice(0, 80),
    deliveryDays: Math.max(0, Number(input.deliveryDays) || 0),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.phone) payload.phone = input.phone.trim().slice(0, 20);
  if (input.notes) payload.notes = input.notes.trim().slice(0, 300);

  try {
    await setDoc(doc(db, 'suppliers', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `suppliers/${id}`);
  }
}

export async function createBuyingGroupInFirestore(
  uid: string,
  shop: ShopProfile,
  input: {
    productName: string;
    unit: string;
    targetQuantity: number;
    myQuantity: number;
    individualPrice: number;
    groupPrice: number;
  }
): Promise<string> {
  const id = makeId('bg');
  try {
    await setDoc(doc(db, 'buying_groups', id), {
      creatorUserId: uid,
      creatorShopId: shop.shopId,
      creatorShopName: shop.businessName.slice(0, 160),
      location: shop.location.slice(0, 160),
      productName: input.productName.trim().slice(0, 120),
      unit: input.unit.trim().slice(0, 30),
      targetQuantity: Math.max(1, Number(input.targetQuantity) || 10),
      currentQuantity: Math.max(1, Number(input.myQuantity) || 1),
      individualPrice: Math.max(0, Number(input.individualPrice) || 0),
      groupPrice: Math.max(0, Number(input.groupPrice) || 0),
      status: 'open',
      participantUserIds: [uid],
      participantLabels: [`${shop.businessName.slice(0, 40)}: ${input.myQuantity}`],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `buying_groups/${id}`);
  }
}

export async function joinBuyingGroupInFirestore(
  uid: string,
  shop: ShopProfile,
  group: BuyingGroupRecord,
  addQuantity: number
): Promise<void> {
  const qty = Math.max(1, Number(addQuantity) || 1);
  const nextUserIds = group.participantUserIds.includes(uid)
    ? group.participantUserIds
    : [...group.participantUserIds, uid].slice(0, 25);
  const nextLabels = [...group.participantLabels, `${shop.businessName.slice(0, 40)}: ${qty}`].slice(0, 25);

  try {
    await updateDoc(doc(db, 'buying_groups', group.id), {
      currentQuantity: group.currentQuantity + qty,
      participantUserIds: nextUserIds,
      participantLabels: nextLabels,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `buying_groups/${group.id}`);
  }
}

export async function updateBuyingGroupStatus(
  groupId: string,
  status: 'open' | 'ordered' | 'completed'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'buying_groups', groupId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `buying_groups/${groupId}`);
  }
}

export async function saveWeeklyReportInFirestore(
  uid: string,
  shopId: string,
  report: {
    periodLabel: string;
    totalSales: number;
    totalExpenses: number;
    estimatedProfit: number;
    bestSelling?: string;
    slowMoving?: string;
    pendingPayments: number;
    risksSummary?: string;
    recommendations?: string;
    language: LanguageCode;
    narrativeText: string;
  }
): Promise<string> {
  const id = makeId('rep');
  try {
    await setDoc(doc(db, 'business_reports', id), {
      shopId,
      userId: uid,
      periodLabel: report.periodLabel.slice(0, 80),
      totalSales: Math.max(0, Number(report.totalSales) || 0),
      totalExpenses: Math.max(0, Number(report.totalExpenses) || 0),
      estimatedProfit: Number(report.estimatedProfit) || 0,
      bestSelling: (report.bestSelling || '').slice(0, 300),
      slowMoving: (report.slowMoving || '').slice(0, 300),
      pendingPayments: Math.max(0, Number(report.pendingPayments) || 0),
      risksSummary: (report.risksSummary || '').slice(0, 500),
      recommendations: (report.recommendations || '').slice(0, 500),
      language: report.language,
      narrativeText: report.narrativeText.slice(0, 4000),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `business_reports/${id}`);
  }
}

export async function saveCreditPassportInFirestore(
  uid: string,
  shop: ShopProfile,
  params: {
    healthScore: number;
    totalVerifiedSales: number;
    salesConsistency: number;
    repaymentRate: number;
    shareEnabled: boolean;
    shareToken: string;
  }
): Promise<void> {
  const id = `passport_${shop.shopId}`;
  const ref = doc(db, 'credit_passports', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        healthScore: Math.max(0, Math.min(100, params.healthScore)),
        totalVerifiedSales: Math.max(0, params.totalVerifiedSales),
        salesConsistency: Math.max(0, Math.min(100, params.salesConsistency)),
        repaymentRate: Math.max(0, Math.min(100, params.repaymentRate)),
        shareEnabled: params.shareEnabled,
        shareToken: params.shareToken.slice(0, 64),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        shopId: shop.shopId,
        userId: uid,
        businessName: shop.businessName.slice(0, 160),
        ownerName: shop.ownerName.slice(0, 120),
        location: shop.location.slice(0, 160),
        healthScore: Math.max(0, Math.min(100, params.healthScore)),
        totalVerifiedSales: Math.max(0, params.totalVerifiedSales),
        salesConsistency: Math.max(0, Math.min(100, params.salesConsistency)),
        repaymentRate: Math.max(0, Math.min(100, params.repaymentRate)),
        shareEnabled: params.shareEnabled,
        shareToken: params.shareToken.slice(0, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `credit_passports/${id}`);
  }
}

export async function saveSchemeRecommendationInFirestore(
  uid: string,
  shopId: string,
  scheme: {
    id: string;
    name: string;
    summary: string;
    requiredDocuments: string[];
    applicationSteps: string;
    officialUrl: string;
    lastCheckedDate: string;
  }
): Promise<void> {
  const safeSchemeId = scheme.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const id = `sch_${uid}_${safeSchemeId}`.slice(0, 128);
  const ref = doc(db, 'scheme_recommendations', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: 'saved',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        shopId,
        userId: uid,
        schemeName: scheme.name.slice(0, 180),
        eligibilitySummary: scheme.summary.slice(0, 500),
        requiredDocuments: scheme.requiredDocuments.slice(0, 15),
        applicationSteps: scheme.applicationSteps.slice(0, 800),
        officialUrl: scheme.officialUrl.slice(0, 300),
        lastCheckedDate: scheme.lastCheckedDate.slice(0, 32),
        status: 'saved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `scheme_recommendations/${id}`);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
  }
}
