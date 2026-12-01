import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Client,
  CompanyProfile,
  DEFAULT_COMPANY_PROFILE,
  DEFAULT_SERVICE_CATALOG,
  PropertyType,
  Quote,
  QuoteArea,
  QuoteExtra,
  QuoteMaterial,
  QuoteStatus,
  ServiceCategory,
  ServiceTemplate,
} from '../types';
import { clampNonNegative, round2, sanitizeString } from '../utils/formatters';

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function subscribeClients(
  uid: string,
  onData: (clients: Client[]) => void
): () => void {
  const path = 'clients';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: Client[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Client, 'id'>),
      }));
      list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeQuotes(
  uid: string,
  onData: (quotes: Quote[]) => void
): () => void {
  const path = 'quotes';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: Quote[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Quote, 'id'>),
      }));
      list.sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeCompanyProfile(
  uid: string,
  onData: (profile: CompanyProfile) => void
): () => void {
  const path = `companyProfiles/${uid}`;
  return onSnapshot(
    doc(db, 'companyProfiles', uid),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as CompanyProfile);
      } else {
        onData({
          ownerId: uid,
          ...DEFAULT_COMPANY_PROFILE,
        });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeServiceTemplates(
  uid: string,
  onData: (templates: ServiceTemplate[]) => void
): () => void {
  const path = 'serviceTemplates';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: ServiceTemplate[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ServiceTemplate, 'id'>),
      }));
      list.sort((a, b) => a.category.localeCompare(b.category, 'pt-BR') || a.name.localeCompare(b.name, 'pt-BR'));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function seedInitialUserData(uid: string): Promise<void> {
  const profileRef = doc(db, 'companyProfiles', uid);
  try {
    const profileSnap = await getDoc(profileRef);
    if (!profileSnap.exists()) {
      await setDoc(profileRef, {
        ownerId: uid,
        companyName: DEFAULT_COMPANY_PROFILE.companyName,
        painterName: DEFAULT_COMPANY_PROFILE.painterName || '',
        phone: DEFAULT_COMPANY_PROFILE.phone || '',
        document: DEFAULT_COMPANY_PROFILE.document || '',
        city: DEFAULT_COMPANY_PROFILE.city || '',
        pixKey: DEFAULT_COMPANY_PROFILE.pixKey || '',
        defaultCashRatePerM2: DEFAULT_COMPANY_PROFILE.defaultCashRatePerM2,
        defaultCardRatePerM2: DEFAULT_COMPANY_PROFILE.defaultCardRatePerM2,
        defaultInstallments: DEFAULT_COMPANY_PROFILE.defaultInstallments,
        defaultValidityDays: DEFAULT_COMPANY_PROFILE.defaultValidityDays,
        logoDataUrl: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `companyProfiles/${uid}`);
  }

  try {
    const existingTemplates = await getDocs(
      query(collection(db, 'serviceTemplates'), where('ownerId', '==', uid))
    );
    if (existingTemplates.empty) {
      const batch = writeBatch(db);
      DEFAULT_SERVICE_CATALOG.forEach((tpl, idx) => {
        const id = `tpl_${uid.slice(0, 8)}_${idx}_${Date.now()}`;
        const ref = doc(db, 'serviceTemplates', id);
        batch.set(ref, {
          ownerId: uid,
          name: sanitizeString(tpl.name, 100),
          category: tpl.category,
          unit: sanitizeString(tpl.unit, 20) || 'un',
          priceCash: clampNonNegative(tpl.priceCash),
          priceCard: clampNonNegative(tpl.priceCard),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'serviceTemplates');
  }
}

export async function saveClient(
  uid: string,
  data: {
    id?: string;
    name: string;
    phone: string;
    neighborhood: string;
    address?: string;
    notes?: string;
  }
): Promise<string> {
  const safeName = sanitizeString(data.name, 120);
  if (!safeName) {
    throw new Error('O nome do cliente é obrigatório.');
  }

  const payload = {
    name: safeName,
    phone: sanitizeString(data.phone, 40),
    neighborhood: sanitizeString(data.neighborhood, 120),
    address: sanitizeString(data.address, 200),
    notes: sanitizeString(data.notes, 500),
  };

  if (data.id) {
    const path = `clients/${data.id}`;
    try {
      await updateDoc(doc(db, 'clients', data.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return data.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const id = generateDocId('cli');
    const path = `clients/${id}`;
    try {
      await setDoc(doc(db, 'clients', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function removeClient(clientId: string): Promise<void> {
  const path = `clients/${clientId}`;
  try {
    await deleteDoc(doc(db, 'clients', clientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeAreas(areas: QuoteArea[]): QuoteArea[] {
  return areas.slice(0, 30).map((area) => ({
    id: sanitizeString(area.id, 64) || generateDocId('area'),
    name: sanitizeString(area.name, 100) || 'Área de pintura',
    surfaceType: area.surfaceType,
    mode: area.mode,
    width: clampNonNegative(area.width),
    height: clampNonNegative(area.height),
    quantity: Math.max(1, Math.floor(area.quantity || 1)),
    coats: Math.max(1, Math.min(6, Math.floor(area.coats || 2))),
    deductionM2: clampNonNegative(area.deductionM2),
    areaM2: clampNonNegative(area.areaM2),
  }));
}

function sanitizeExtras(extras: QuoteExtra[]): QuoteExtra[] {
  return extras.slice(0, 30).map((extra) => ({
    id: sanitizeString(extra.id, 64) || generateDocId('ext'),
    name: sanitizeString(extra.name, 100) || 'Serviço adicional',
    category: extra.category,
    unit: sanitizeString(extra.unit, 20) || 'un',
    quantity: Math.max(1, clampNonNegative(extra.quantity || 1)),
    unitPriceCash: clampNonNegative(extra.unitPriceCash),
    unitPriceCard: clampNonNegative(extra.unitPriceCard),
    totalCash: clampNonNegative(extra.totalCash),
    totalCard: clampNonNegative(extra.totalCard),
  }));
}

function sanitizeMaterials(materials?: QuoteMaterial[]): QuoteMaterial[] {
  if (!Array.isArray(materials)) return [];
  return materials.slice(0, 30).map((mat) => {
    const qty = Math.max(0.5, clampNonNegative(mat.quantity || 1));
    const unitPrice = clampNonNegative(mat.unitPrice);
    const total = round2(qty * unitPrice);
    return {
      id: sanitizeString(mat.id, 64) || generateDocId('mat'),
      name: sanitizeString(mat.name, 120) || 'Material de pintura',
      unit: sanitizeString(mat.unit, 20) || 'un',
      quantity: qty,
      unitPrice,
      total: Number.isFinite(mat.total) ? clampNonNegative(mat.total) : total,
    };
  });
}

export async function saveQuote(
  uid: string,
  data: {
    id?: string;
    quoteNumber: string;
    clientId: string;
    clientName: string;
    clientPhone: string;
    clientNeighborhood: string;
    clientAddress?: string;
    propertyType: PropertyType;
    status: QuoteStatus;
    cashRatePerM2: number;
    cardRatePerM2: number;
    installments: number;
    discountCash: number;
    validityDays: number;
    includeMaterials: boolean;
    materialsEstimate: number;
    materials?: QuoteMaterial[];
    areas: QuoteArea[];
    extras: QuoteExtra[];
    totalAreaM2: number;
    paintingTotalCash: number;
    paintingTotalCard: number;
    extrasTotalCash: number;
    extrasTotalCard: number;
    grandTotalCash: number;
    grandTotalCard: number;
    installmentValue: number;
    observations?: string;
  }
): Promise<string> {
  const safeClientName = sanitizeString(data.clientName, 120);
  if (!safeClientName) {
    throw new Error('Informe o nome do cliente antes de salvar o orçamento.');
  }

  const basePayload = {
    quoteNumber: sanitizeString(data.quoteNumber, 32) || `ORC-${new Date().getFullYear()}`,
    clientId: sanitizeString(data.clientId, 128),
    clientName: safeClientName,
    clientPhone: sanitizeString(data.clientPhone, 40),
    clientNeighborhood: sanitizeString(data.clientNeighborhood, 120),
    clientAddress: sanitizeString(data.clientAddress, 200),
    propertyType: data.propertyType,
    status: data.status,
    cashRatePerM2: clampNonNegative(data.cashRatePerM2),
    cardRatePerM2: clampNonNegative(data.cardRatePerM2),
    installments: Math.min(12, Math.max(1, Math.floor(data.installments || 4))),
    discountCash: clampNonNegative(data.discountCash),
    validityDays: Math.min(90, Math.max(1, Math.floor(data.validityDays || 15))),
    includeMaterials: Boolean(data.includeMaterials),
    materialsEstimate: clampNonNegative(data.materialsEstimate),
    materials: sanitizeMaterials(data.materials),
    areas: sanitizeAreas(data.areas),
    extras: sanitizeExtras(data.extras),
    totalAreaM2: clampNonNegative(data.totalAreaM2),
    paintingTotalCash: clampNonNegative(data.paintingTotalCash),
    paintingTotalCard: clampNonNegative(data.paintingTotalCard),
    extrasTotalCash: clampNonNegative(data.extrasTotalCash),
    extrasTotalCard: clampNonNegative(data.extrasTotalCard),
    grandTotalCash: clampNonNegative(data.grandTotalCash),
    grandTotalCard: clampNonNegative(data.grandTotalCard),
    installmentValue: clampNonNegative(data.installmentValue),
    observations: sanitizeString(data.observations, 1000),
  };

  if (data.id) {
    const path = `quotes/${data.id}`;
    try {
      await updateDoc(doc(db, 'quotes', data.id), {
        ...basePayload,
        updatedAt: serverTimestamp(),
      });
      return data.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const id = generateDocId('orc');
    const path = `quotes/${id}`;
    try {
      await setDoc(doc(db, 'quotes', id), {
        ownerId: uid,
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function updateQuoteStatus(quoteId: string, status: QuoteStatus): Promise<void> {
  const path = `quotes/${quoteId}`;
  try {
    await updateDoc(doc(db, 'quotes', quoteId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeQuote(quoteId: string): Promise<void> {
  const path = `quotes/${quoteId}`;
  try {
    await deleteDoc(doc(db, 'quotes', quoteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCompanyProfile(
  uid: string,
  profile: Omit<CompanyProfile, 'ownerId' | 'updatedAt'>
): Promise<void> {
  const path = `companyProfiles/${uid}`;
  const payload = {
    ownerId: uid,
    companyName: sanitizeString(profile.companyName, 100) || 'ALE Pinturas',
    painterName: sanitizeString(profile.painterName, 100),
    phone: sanitizeString(profile.phone, 40),
    document: sanitizeString(profile.document, 30),
    city: sanitizeString(profile.city, 80),
    pixKey: sanitizeString(profile.pixKey, 120),
    defaultCashRatePerM2: clampNonNegative(profile.defaultCashRatePerM2),
    defaultCardRatePerM2: clampNonNegative(profile.defaultCardRatePerM2),
    defaultInstallments: Math.min(12, Math.max(1, Math.floor(profile.defaultInstallments || 4))),
    defaultValidityDays: Math.min(90, Math.max(1, Math.floor(profile.defaultValidityDays || 15))),
    logoDataUrl: (profile.logoDataUrl || '').slice(0, 150000),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'companyProfiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveServiceTemplate(
  uid: string,
  data: {
    id?: string;
    name: string;
    category: ServiceCategory;
    unit: string;
    priceCash: number;
    priceCard: number;
  }
): Promise<string> {
  const safeName = sanitizeString(data.name, 100);
  if (!safeName) {
    throw new Error('O nome do serviço é obrigatório.');
  }
  const payload = {
    name: safeName,
    category: data.category,
    unit: sanitizeString(data.unit, 20) || 'un',
    priceCash: clampNonNegative(data.priceCash),
    priceCard: clampNonNegative(data.priceCard),
  };

  if (data.id) {
    const path = `serviceTemplates/${data.id}`;
    try {
      await updateDoc(doc(db, 'serviceTemplates', data.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return data.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const id = generateDocId('srv');
    const path = `serviceTemplates/${id}`;
    try {
      await setDoc(doc(db, 'serviceTemplates', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function removeServiceTemplate(templateId: string): Promise<void> {
  const path = `serviceTemplates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'serviceTemplates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
