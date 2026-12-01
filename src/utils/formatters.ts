import { CompanyProfile, Quote, QuoteArea, QuoteExtra, QuoteMaterial } from '../types';

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return round2(value);
}

export function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(safe);
}

export function formatM2(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} m²`;
}

export function formatNumberBR(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function computeAreaM2(area: Pick<QuoteArea, 'mode' | 'width' | 'height' | 'quantity' | 'deductionM2' | 'areaM2'>): number {
  const qty = Math.max(1, Math.floor(Number.isFinite(area.quantity) ? area.quantity : 1));
  const deduction = clampNonNegative(area.deductionM2);
  if (area.mode === 'direct') {
    const raw = clampNonNegative(area.areaM2);
    return clampNonNegative(raw);
  }
  const w = clampNonNegative(area.width);
  const h = clampNonNegative(area.height);
  return clampNonNegative(w * h * qty - deduction);
}

export interface CalculatedQuoteTotals {
  totalAreaM2: number;
  paintingTotalCash: number;
  paintingTotalCard: number;
  extrasTotalCash: number;
  extrasTotalCard: number;
  laborTotalCash: number;
  laborTotalCard: number;
  materialsTotal: number;
  grandTotalCash: number;
  grandTotalCard: number;
  installmentValue: number;
  cashSavings: number;
}

export function calculateQuoteTotals(params: {
  areas: QuoteArea[];
  extras: QuoteExtra[];
  cashRatePerM2: number;
  cardRatePerM2: number;
  installments: number;
  discountCash: number;
  includeMaterials: boolean;
  materialsEstimate: number;
  materials?: QuoteMaterial[];
}): CalculatedQuoteTotals {
  const totalAreaM2 = round2(
    params.areas.reduce((sum, item) => sum + clampNonNegative(item.areaM2), 0)
  );

  const cashRate = clampNonNegative(params.cashRatePerM2);
  const cardRate = clampNonNegative(params.cardRatePerM2);
  const itemizedMaterialsSum = round2(
    (params.materials || []).reduce((sum, item) => sum + clampNonNegative(item.total), 0)
  );
  const materialsTotal = params.includeMaterials
    ? params.materials && params.materials.length > 0
      ? itemizedMaterialsSum
      : clampNonNegative(params.materialsEstimate)
    : 0;

  const paintingTotalCash = round2(totalAreaM2 * cashRate);
  const paintingTotalCard = round2(totalAreaM2 * cardRate);

  const extrasTotalCash = round2(
    params.extras.reduce((sum, item) => sum + clampNonNegative(item.totalCash), 0)
  );
  const extrasTotalCard = round2(
    params.extras.reduce((sum, item) => sum + clampNonNegative(item.totalCard), 0)
  );

  const discount = clampNonNegative(params.discountCash);
  const laborTotalCash = round2(Math.max(0, paintingTotalCash + extrasTotalCash - discount));
  const laborTotalCard = round2(paintingTotalCard + extrasTotalCard);

  const grandTotalCash = round2(Math.max(0, laborTotalCash + materialsTotal));
  const grandTotalCard = round2(laborTotalCard + materialsTotal);

  const installments = Math.min(12, Math.max(1, Math.floor(params.installments || 1)));
  const installmentValue = round2(grandTotalCard / installments);
  const cashSavings = round2(Math.max(0, grandTotalCard - grandTotalCash));

  return {
    totalAreaM2,
    paintingTotalCash,
    paintingTotalCard,
    extrasTotalCash,
    extrasTotalCard,
    laborTotalCash,
    laborTotalCard,
    materialsTotal,
    grandTotalCash,
    grandTotalCard,
    installmentValue,
    cashSavings,
  };
}

export function generateQuoteNumber(): string {
  const year = new Date().getFullYear();
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `ORC-${year}-${suffix}`;
}

export function sanitizeString(value: string | undefined | null, maxLen: number): string {
  if (!value) return '';
  return value.trim().slice(0, maxLen);
}

export function formatDateBR(ts: unknown): string {
  if (!ts) {
    return new Date().toLocaleDateString('pt-BR');
  }
  try {
    if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
      return (ts as { toDate: () => Date }).toDate().toLocaleDateString('pt-BR');
    }
    if (ts instanceof Date) {
      return ts.toLocaleDateString('pt-BR');
    }
    if (typeof ts === 'string' || typeof ts === 'number') {
      const d = new Date(ts);
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString('pt-BR');
      }
    }
  } catch {
    // fallback below
  }
  return new Date().toLocaleDateString('pt-BR');
}

export function buildWhatsAppSummary(quote: Omit<Quote, 'id' | 'ownerId'>, company: Omit<CompanyProfile, 'ownerId'>): string {
  const materialsList = quote.includeMaterials ? quote.materials || [] : [];
  const materialsTotal = quote.includeMaterials
    ? materialsList.length > 0
      ? round2(materialsList.reduce((sum, item) => sum + clampNonNegative(item.total), 0))
      : clampNonNegative(quote.materialsEstimate)
    : 0;
  const laborCash = round2(Math.max(0, quote.grandTotalCash - materialsTotal));
  const laborCard = round2(Math.max(0, quote.grandTotalCard - materialsTotal));

  const lines: string[] = [
    `*ORÇAMENTO DE PINTURA — ${company.companyName.toUpperCase()}*`,
    `Nº: ${quote.quoteNumber}`,
    ``,
    `*Cliente:* ${quote.clientName}`,
    quote.clientNeighborhood ? `*Bairro:* ${quote.clientNeighborhood}` : '',
    `*Imóvel:* ${quote.propertyType}`,
    `*Área Total:* ${formatM2(quote.totalAreaM2)}`,
    quote.extras.length > 0 ? `*Serviços Adicionais:* ${quote.extras.length} item(ns)` : '',
    ``,
    `*CONDIÇÕES DE PAGAMENTO (VALOR TOTAL):*`,
    `✅ *À Vista (PIX/Dinheiro):* ${formatCurrency(quote.grandTotalCash)}`,
    `💳 *No Cartão:* ${formatCurrency(quote.grandTotalCard)} (ou *${quote.installments}x de ${formatCurrency(quote.installmentValue)}*)`,
    ...(quote.includeMaterials
      ? [
          ``,
          `*COMPOSIÇÃO (MÃO DE OBRA + MATERIAIS):*`,
          `• Mão de obra: ${formatCurrency(laborCash)} (à vista) / ${formatCurrency(laborCard)} (cartão)`,
          `• Materiais de pintura: ${formatCurrency(materialsTotal)}`,
          ...materialsList.map(
            (m) => `  - ${m.name} (${m.quantity} ${m.unit}): ${formatCurrency(m.total)}`
          ),
        ]
      : []),
    ``,
    `Validade do orçamento: ${quote.validityDays} dias.`,
    company.phone ? `Contato: ${company.phone}` : '',
  ];

  return lines.filter(Boolean).join('\n');
}

export function createWhatsAppLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '');
  const fullNumber = digits.startsWith('55') ? digits : digits ? `55${digits}` : '';
  const encoded = encodeURIComponent(text);
  return fullNumber
    ? `https://wa.me/${fullNumber}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
