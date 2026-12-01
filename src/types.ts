export type PropertyType = 'Casa' | 'Apartamento' | 'Sobrado' | 'Comercial' | 'Outro';

export type QuoteStatus = 'rascunho' | 'enviado' | 'aprovado' | 'concluido' | 'recusado';

export type SurfaceType = 'Parede' | 'Teto' | 'Fachada' | 'Muro' | 'Porta/Janela' | 'Outro';

export type ServiceCategory = 'Elétrica' | 'Acabamento' | 'Preparação' | 'Esquadrias' | 'Outros';

export type MeasurementMode = 'dimensions' | 'direct';

export interface QuoteArea {
  id: string;
  name: string;
  surfaceType: SurfaceType;
  mode: MeasurementMode;
  width: number;
  height: number;
  quantity: number;
  coats: number;
  deductionM2: number;
  areaM2: number;
}

export interface QuoteExtra {
  id: string;
  name: string;
  category: ServiceCategory;
  unit: string;
  quantity: number;
  unitPriceCash: number;
  unitPriceCard: number;
  totalCash: number;
  totalCard: number;
}

export interface QuoteMaterial {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Client {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  neighborhood: string;
  address?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Quote {
  id: string;
  ownerId: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CompanyProfile {
  ownerId: string;
  companyName: string;
  painterName?: string;
  phone?: string;
  document?: string;
  city?: string;
  pixKey?: string;
  defaultCashRatePerM2: number;
  defaultCardRatePerM2: number;
  defaultInstallments: number;
  defaultValidityDays: number;
  logoDataUrl?: string;
  updatedAt?: unknown;
}

export interface ServiceTemplate {
  id: string;
  ownerId: string;
  name: string;
  category: ServiceCategory;
  unit: string;
  priceCash: number;
  priceCard: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const PROPERTY_TYPES: PropertyType[] = [
  'Casa',
  'Apartamento',
  'Sobrado',
  'Comercial',
  'Outro',
];

export const SURFACE_TYPES: SurfaceType[] = [
  'Parede',
  'Teto',
  'Fachada',
  'Muro',
  'Porta/Janela',
  'Outro',
];

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Elétrica',
  'Preparação',
  'Acabamento',
  'Esquadrias',
  'Outros',
];

export const QUOTE_STATUS_META: Record<
  QuoteStatus,
  { label: string; colorClass: string; dotColor: string }
> = {
  rascunho: {
    label: 'Rascunho',
    colorClass: 'text-slate-300',
    dotColor: '#A1A1AA',
  },
  enviado: {
    label: 'Enviado',
    colorClass: 'text-amber-300',
    dotColor: '#FBBF24',
  },
  aprovado: {
    label: 'Aprovado',
    colorClass: 'text-emerald-400',
    dotColor: '#34D399',
  },
  concluido: {
    label: 'Concluído',
    colorClass: 'text-yellow-300',
    dotColor: '#FACC15',
  },
  recusado: {
    label: 'Recusado',
    colorClass: 'text-rose-400',
    dotColor: '#FB7185',
  },
};

export const DEFAULT_COMPANY_PROFILE: Omit<CompanyProfile, 'ownerId'> = {
  companyName: 'ALE Pinturas',
  painterName: 'Alexandre',
  phone: '(11) 99999-9999',
  document: '',
  city: 'Atendimento Residencial & Comercial',
  pixKey: '',
  defaultCashRatePerM2: 25,
  defaultCardRatePerM2: 30,
  defaultInstallments: 4,
  defaultValidityDays: 15,
  logoDataUrl: '',
};

export const DEFAULT_SERVICE_CATALOG: Array<
  Omit<ServiceTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
> = [
  {
    name: 'Troca de Tomada / Espelho',
    category: 'Elétrica',
    unit: 'un',
    priceCash: 35,
    priceCard: 42,
  },
  {
    name: 'Troca / Instalação de Chuveiro Elétrico',
    category: 'Elétrica',
    unit: 'un',
    priceCash: 95,
    priceCard: 115,
  },
  {
    name: 'Troca de Interruptor (Simples / Paralelo)',
    category: 'Elétrica',
    unit: 'un',
    priceCash: 35,
    priceCard: 42,
  },
  {
    name: 'Instalação de Luminária / Plafon',
    category: 'Elétrica',
    unit: 'un',
    priceCash: 65,
    priceCard: 78,
  },
  {
    name: 'Ponto de Tomada / Reparo Elétrico',
    category: 'Elétrica',
    unit: 'ponto',
    priceCash: 80,
    priceCard: 95,
  },
  {
    name: 'Aplicação de Massa Corrida (m²)',
    category: 'Preparação',
    unit: 'm²',
    priceCash: 18,
    priceCard: 22,
  },
  {
    name: 'Remoção de Mofo / Tratamento Umidade',
    category: 'Preparação',
    unit: 'm²',
    priceCash: 15,
    priceCard: 18,
  },
  {
    name: 'Aplicação de Fundo Preparador / Selador',
    category: 'Preparação',
    unit: 'm²',
    priceCash: 10,
    priceCard: 12,
  },
  {
    name: 'Pintura de Porta de Madeira (Esmalte)',
    category: 'Esquadrias',
    unit: 'un',
    priceCash: 160,
    priceCard: 190,
  },
  {
    name: 'Pintura de Janela / Veneziana',
    category: 'Esquadrias',
    unit: 'un',
    priceCash: 130,
    priceCard: 155,
  },
  {
    name: 'Pintura de Grade / Portão Metálico',
    category: 'Esquadrias',
    unit: 'm²',
    priceCash: 45,
    priceCard: 54,
  },
  {
    name: 'Pequenos Reparos em Reboco / Trincas',
    category: 'Acabamento',
    unit: 'serviço',
    priceCash: 120,
    priceCard: 145,
  },
];
