import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Package,
  PaintRoller,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  CompanyProfile,
  PROPERTY_TYPES,
  PropertyType,
  QUOTE_STATUS_META,
  Quote,
  QuoteArea,
  QuoteExtra,
  QuoteMaterial,
  QuoteStatus,
  SERVICE_CATEGORIES,
  SURFACE_TYPES,
  ServiceCategory,
  ServiceTemplate,
  SurfaceType,
} from '../types';
import {
  calculateQuoteTotals,
  clampNonNegative,
  computeAreaM2,
  formatCurrency,
  formatM2,
  formatPhoneBR,
  generateQuoteNumber,
  round2,
} from '../utils/formatters';
import { exportElementToA4Pdf } from '../utils/pdfExport';
import { QuoteA4Sheet } from './QuoteA4Sheet';
import { RoomQuickModal } from './RoomQuickModal';

export interface QuoteDraftState {
  id?: string;
  quoteNumber: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientNeighborhood: string;
  clientAddress: string;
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
  observations: string;
  createdAt?: unknown;
}

interface CalculatorViewProps {
  draft: QuoteDraftState;
  setDraft: React.Dispatch<React.SetStateAction<QuoteDraftState>>;
  serviceTemplates: ServiceTemplate[];
  company: Omit<CompanyProfile, 'ownerId'>;
  onSaveQuote: (draft: QuoteDraftState) => Promise<string | null>;
}

const OBSERVATION_SNIPPETS = [
  'Inclui proteção de pisos, móveis e rodapés com lona e fita crepe.',
  'Limpeza completa do ambiente após a finalização da pintura.',
  'Prazo estimado de execução: 3 a 5 dias úteis após aprovação.',
  'Sinal de 30% no início do serviço e restante na entrega.',
];

const MATERIAL_PRESETS: Array<{ label: string; name: string; unit: string }> = [
  { label: '+ Tinta Acrílica 18L', name: 'Tinta Acrílica Fosca 18L', unit: 'lata' },
  { label: '+ Tinta 3,6L', name: 'Tinta Acrílica 3,6L', unit: 'galão' },
  { label: '+ Massa Corrida', name: 'Massa Corrida PVA / Acrílica 25kg', unit: 'balde' },
  { label: '+ Selador / Fundo', name: 'Selador Acrílico / Fundo Preparador 18L', unit: 'lata' },
  { label: '+ Lixa / Fita / Lona', name: 'Kit Lixas, Fita Crepe e Lona Plástica', unit: 'kit' },
  { label: '+ Esmalte Sintético', name: 'Tinta Esmalte Sintético + Aguarrás', unit: 'kit' },
];

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  draft,
  setDraft,
  serviceTemplates,
  company,
  onSaveQuote,
}) => {
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [isExtraModalOpen, setIsExtraModalOpen] = useState(false);
  const [extraSearch, setExtraSearch] = useState('');
  const [extraCatFilter, setExtraCatFilter] = useState<ServiceCategory | 'Todos'>('Todos');
  const [customExtraName, setCustomExtraName] = useState('');
  const [customExtraCat, setCustomExtraCat] = useState<ServiceCategory>('Elétrica');
  const [customExtraUnit, setCustomExtraUnit] = useState('un');
  const [customExtraCash, setCustomExtraCash] = useState('');
  const [customExtraCard, setCustomExtraCard] = useState('');
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [activeActionType, setActiveActionType] = useState<'save' | 'print' | null>(null);
  const [printSnapshot, setPrintSnapshot] = useState<
    (Omit<Quote, 'id' | 'ownerId'> & { id?: string }) | null
  >(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const exportSheetRef = useRef<HTMLDivElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const previewSheetWrapperRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(0.54);
  const [previewHeight, setPreviewHeight] = useState(610);

  useEffect(() => {
    const handleAfterPrint = () => setPrintSnapshot(null);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  useEffect(() => {
    const containerEl = previewContainerRef.current;
    const sheetEl = previewSheetWrapperRef.current;
    if (!containerEl) return;

    const updateDimensions = () => {
      const width = containerEl.clientWidth;
      if (width <= 0) return;
      const scale = width / 794;
      setPreviewScale(scale);
      const rawHeight = sheetEl ? sheetEl.offsetHeight : 1123;
      setPreviewHeight(Math.ceil(Math.max(1123, rawHeight) * scale));
    };

    updateDimensions();
    const observer = new ResizeObserver(updateDimensions);
    observer.observe(containerEl);
    if (sheetEl) observer.observe(sheetEl);
    return () => observer.disconnect();
  }, [
    draft.areas.length,
    draft.extras.length,
    draft.materials?.length,
    draft.observations,
    draft.clientAddress,
    draft.includeMaterials,
  ]);

  const isLockedCompleted = Boolean(draft.id && draft.status === 'concluido');

  const totals = useMemo(
    () =>
      calculateQuoteTotals({
        areas: draft.areas,
        extras: draft.extras,
        cashRatePerM2: draft.cashRatePerM2,
        cardRatePerM2: draft.cardRatePerM2,
        installments: draft.installments,
        discountCash: draft.discountCash,
        includeMaterials: draft.includeMaterials,
        materialsEstimate: draft.materialsEstimate,
        materials: draft.materials,
      }),
    [draft]
  );

  const fullQuoteForPreview: Omit<Quote, 'id' | 'ownerId'> & { id?: string } = useMemo(
    () => ({
      id: draft.id,
      quoteNumber: draft.quoteNumber,
      clientId: draft.clientId,
      clientName: draft.clientName,
      clientPhone: draft.clientPhone,
      clientNeighborhood: draft.clientNeighborhood,
      clientAddress: draft.clientAddress,
      propertyType: draft.propertyType,
      status: draft.status,
      cashRatePerM2: draft.cashRatePerM2,
      cardRatePerM2: draft.cardRatePerM2,
      installments: draft.installments,
      discountCash: draft.discountCash,
      validityDays: draft.validityDays,
      includeMaterials: draft.includeMaterials,
      materialsEstimate: totals.materialsTotal,
      materials: draft.includeMaterials ? draft.materials || [] : [],
      areas: draft.areas,
      extras: draft.extras,
      totalAreaM2: totals.totalAreaM2,
      paintingTotalCash: totals.paintingTotalCash,
      paintingTotalCard: totals.paintingTotalCard,
      extrasTotalCash: totals.extrasTotalCash,
      extrasTotalCard: totals.extrasTotalCard,
      grandTotalCash: totals.grandTotalCash,
      grandTotalCard: totals.grandTotalCard,
      installmentValue: totals.installmentValue,
      observations: draft.observations,
      createdAt: draft.createdAt,
    }),
    [draft, totals]
  );

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedbackMsg({ type, text });
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleAddBlankArea = (name = 'Nova Parede', surfaceType: SurfaceType = 'Parede') => {
    const newArea: QuoteArea = {
      id: `area_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      surfaceType,
      mode: 'dimensions',
      width: 0,
      height: 0,
      quantity: 1,
      coats: 2,
      deductionM2: 0,
      areaM2: 0,
    };
    setDraft((prev) => ({
      ...prev,
      areas: [...prev.areas, newArea],
    }));
  };

  const handleUpdateArea = (id: string, patch: Partial<QuoteArea>) => {
    setDraft((prev) => ({
      ...prev,
      areas: prev.areas.map((item) => {
        if (item.id !== id) return item;
        const merged: QuoteArea = { ...item, ...patch };
        return {
          ...merged,
          areaM2: computeAreaM2(merged),
        };
      }),
    }));
  };

  const handleAddAreasFromRoomModal = (areasToAdd: QuoteArea[]) => {
    setDraft((prev) => ({
      ...prev,
      areas: [...prev.areas, ...areasToAdd],
    }));
    showToast('ok', `${areasToAdd.length} área(s) do cômodo adicionada(s) ao cálculo.`);
  };

  const handleRemoveArea = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      areas: prev.areas.filter((item) => item.id !== id),
    }));
  };

  const handleAddExtraFromTemplate = (tpl: ServiceTemplate) => {
    setDraft((prev) => {
      const existingIdx = prev.extras.findIndex(
        (item) =>
          item.name.trim().toLowerCase() === tpl.name.trim().toLowerCase() &&
          item.unitPriceCash === tpl.priceCash &&
          item.unitPriceCard === tpl.priceCard
      );
      if (existingIdx >= 0) {
        return {
          ...prev,
          extras: prev.extras.map((item, idx) => {
            if (idx !== existingIdx) return item;
            const nextQty = item.quantity + 1;
            return {
              ...item,
              quantity: nextQty,
              totalCash: clampNonNegative(nextQty * item.unitPriceCash),
              totalCard: clampNonNegative(nextQty * item.unitPriceCard),
            };
          }),
        };
      }
      const newExtra: QuoteExtra = {
        id: `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: tpl.name,
        category: tpl.category,
        unit: tpl.unit,
        quantity: 1,
        unitPriceCash: clampNonNegative(tpl.priceCash),
        unitPriceCard: clampNonNegative(tpl.priceCard),
        totalCash: clampNonNegative(tpl.priceCash),
        totalCard: clampNonNegative(tpl.priceCard),
      };
      return {
        ...prev,
        extras: [...prev.extras, newExtra],
      };
    });
    showToast('ok', `Serviço "${tpl.name}" incluído no orçamento.`);
  };

  const handleAddCustomExtra = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customExtraName.trim();
    if (!cleanName) return;
    const cash = clampNonNegative(parseFloat(customExtraCash.replace(',', '.')) || 0);
    const card = clampNonNegative(
      parseFloat(customExtraCard.replace(',', '.')) || cash
    );
    const newExtra: QuoteExtra = {
      id: `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      category: customExtraCat,
      unit: customExtraUnit.trim() || 'un',
      quantity: 1,
      unitPriceCash: cash,
      unitPriceCard: card,
      totalCash: cash,
      totalCard: card,
    };
    setDraft((prev) => ({
      ...prev,
      extras: [...prev.extras, newExtra],
    }));
    setCustomExtraName('');
    setCustomExtraCash('');
    setCustomExtraCard('');
    setIsExtraModalOpen(false);
    showToast('ok', `Serviço "${cleanName}" incluído no orçamento.`);
  };

  const handleUpdateExtra = (id: string, patch: Partial<QuoteExtra>) => {
    setDraft((prev) => ({
      ...prev,
      extras: prev.extras.map((item) => {
        if (item.id !== id) return item;
        const merged = { ...item, ...patch };
        const qty = Math.max(0.5, clampNonNegative(merged.quantity || 1));
        const unitCash = clampNonNegative(merged.unitPriceCash);
        const unitCard = clampNonNegative(merged.unitPriceCard);
        return {
          ...merged,
          quantity: qty,
          unitPriceCash: unitCash,
          unitPriceCard: unitCard,
          totalCash: clampNonNegative(qty * unitCash),
          totalCard: clampNonNegative(qty * unitCard),
        };
      }),
    }));
  };

  const handleRemoveExtra = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      extras: prev.extras.filter((item) => item.id !== id),
    }));
  };

  const handleToggleIncludeMaterials = (checked: boolean) => {
    setDraft((prev) => {
      const currentList = prev.materials || [];
      if (checked && currentList.length === 0) {
        const firstMat: QuoteMaterial = {
          id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: '',
          unit: 'un',
          quantity: 1,
          unitPrice: 0,
          total: 0,
        };
        return { ...prev, includeMaterials: true, materials: [firstMat] };
      }
      return { ...prev, includeMaterials: checked };
    });
  };

  const handleAddMaterial = (preset?: { name: string; unit: string }) => {
    const currentList = draft.materials || [];
    if (currentList.length >= 30) {
      showToast('err', 'Limite máximo de 30 materiais por orçamento atingido.');
      return;
    }
    const newMat: QuoteMaterial = {
      id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: preset ? preset.name : '',
      unit: preset ? preset.unit : 'un',
      quantity: 1,
      unitPrice: 0,
      total: 0,
    };
    setDraft((prev) => ({
      ...prev,
      includeMaterials: true,
      materials: [...(prev.materials || []), newMat],
    }));
  };

  const handleUpdateMaterial = (id: string, patch: Partial<QuoteMaterial>) => {
    setDraft((prev) => {
      const updated = (prev.materials || []).map((item) => {
        if (item.id !== id) return item;
        const merged = { ...item, ...patch };
        const qty = Math.max(0.5, clampNonNegative(merged.quantity || 1));
        const unitPrice = clampNonNegative(merged.unitPrice);
        return {
          ...merged,
          quantity: qty,
          unitPrice,
          total: round2(qty * unitPrice),
        };
      });
      const sum = round2(updated.reduce((acc, m) => acc + clampNonNegative(m.total), 0));
      return {
        ...prev,
        materials: updated,
        materialsEstimate: sum,
      };
    });
  };

  const handleRemoveMaterial = (id: string) => {
    setDraft((prev) => {
      const updated = (prev.materials || []).filter((item) => item.id !== id);
      const sum = round2(updated.reduce((acc, m) => acc + clampNonNegative(m.total), 0));
      return {
        ...prev,
        materials: updated,
        materialsEstimate: sum,
      };
    });
  };

  const handleSaveOnly = async () => {
    if (!draft.clientName.trim()) {
      showToast('err', 'Informe o nome do cliente antes de salvar o orçamento.');
      return;
    }
    if (isLockedCompleted) {
      showToast('err', 'Orçamento concluído já está salvo e bloqueado para edição.');
      return;
    }
    setIsProcessingAction(true);
    setActiveActionType('save');
    try {
      const savedId = await onSaveQuote(draft);
      if (savedId) {
        showToast(
          'ok',
          'Orçamento salvo no sistema! Campos zerados para o próximo atendimento.'
        );
      }
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Não foi possível salvar o orçamento.'
      );
    } finally {
      setIsProcessingAction(false);
      setActiveActionType(null);
    }
  };

  const handleDownloadAndPrint = async () => {
    if (!draft.clientName.trim()) {
      showToast('err', 'Informe o nome do cliente antes de baixar e imprimir o orçamento.');
      return;
    }
    setIsProcessingAction(true);
    setActiveActionType('print');
    try {
      const snapshot = fullQuoteForPreview;
      setPrintSnapshot(snapshot);

      if (exportSheetRef.current) {
        const clientSlug = draft.clientName.trim() || 'Cliente';
        await exportElementToA4Pdf(
          exportSheetRef.current,
          `Orcamento-${draft.quoteNumber}-${clientSlug}`
        );
      }
      if (!isLockedCompleted) {
        await onSaveQuote(draft);
      }

      window.setTimeout(() => {
        window.print();
      }, 150);

      showToast(
        'ok',
        isLockedCompleted
          ? 'PDF A4 baixado e enviado para impressão!'
          : 'Orçamento salvo, PDF baixado e enviado para impressão!'
      );
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Não foi possível baixar e imprimir o orçamento.'
      );
    } finally {
      setIsProcessingAction(false);
      setActiveActionType(null);
    }
  };

  const handleDuplicateCompleted = () => {
    setDraft((prev) => ({
      ...prev,
      id: undefined,
      quoteNumber: generateQuoteNumber(),
      status: 'rascunho',
      createdAt: undefined,
    }));
    showToast('ok', 'Orçamento duplicado como novo rascunho editável.');
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {/* Feedback banner */}
      {feedbackMsg && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between ${
            feedbackMsg.type === 'ok'
              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
              : 'bg-rose-950/60 border-rose-700/60 text-rose-200'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Completed quote read-only notice */}
      {isLockedCompleted && (
        <div className="px-4 py-3 rounded-xl bg-accent/10 border border-accent/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-200">
            Este orçamento está marcado como <strong className="text-accent">Concluído</strong> e bloqueado contra alterações para preservar o histórico.
          </div>
          <button
            type="button"
            onClick={handleDuplicateCompleted}
            className="px-3.5 py-2 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover transition-colors cursor-pointer whitespace-nowrap"
          >
            Duplicar para Novo Orçamento
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Interactive Calculator Steps */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Dados do Cliente */}
          <section className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-4">
            <div className="pb-3 border-b border-line/80">
              <h2 className="text-base font-bold text-white">01. Dados do Cliente</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Nome do Cliente *
                </label>
                <input
                  type="text"
                  disabled={isLockedCompleted}
                  value={draft.clientName}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, clientName: e.target.value }))
                  }
                  maxLength={120}
                  placeholder="Ex: Marcos Oliveira"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-accent disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Telefone / WhatsApp
                </label>
                <input
                  type="tel"
                  disabled={isLockedCompleted}
                  value={draft.clientPhone}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      clientPhone: formatPhoneBR(e.target.value),
                    }))
                  }
                  maxLength={40}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-accent disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Bairro
                </label>
                <input
                  type="text"
                  disabled={isLockedCompleted}
                  value={draft.clientNeighborhood}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, clientNeighborhood: e.target.value }))
                  }
                  maxLength={120}
                  placeholder="Ex: Vila Mariana"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-accent disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Tipo de Imóvel
                </label>
                <select
                  disabled={isLockedCompleted}
                  value={draft.propertyType}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      propertyType: e.target.value as PropertyType,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent disabled:opacity-60"
                >
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Endereço / Referência (Opcional)
              </label>
              <input
                type="text"
                disabled={isLockedCompleted}
                value={draft.clientAddress}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, clientAddress: e.target.value }))
                }
                maxLength={200}
                placeholder="Rua, número, bloco ou ponto de referência"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-accent disabled:opacity-60"
              />
            </div>
          </section>

          {/* Step 2: Direto para Área de Pintura (Cálculo de m²) */}
          <section className="space-y-4">
            <div className="bg-card border border-line rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-line/80">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-accent text-accent-fg flex items-center justify-center shrink-0">
                    <PaintRoller className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">
                      02. Área de Pintura — Cálculo de m²
                    </h2>
                    <p className="text-xs text-slate-400">
                      Informe medidas das paredes, tetos, muros ou fachada — ou calcule um cômodo completo.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-accent tabular-nums">
                  {formatM2(totals.totalAreaM2)}
                </span>
              </div>

              {/* Botões personalizados para adicionar pintura */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isLockedCompleted}
                  onClick={() => setIsRoomModalOpen(true)}
                  className="btn-paint-hero btn-custom-primary inline-flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl bg-accent text-accent-fg text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Calcular Cômodo (4 Paredes)</span>
                </button>
                <button
                  type="button"
                  disabled={isLockedCompleted}
                  onClick={() => handleAddBlankArea('Nova Parede', 'Parede')}
                  className="btn-custom-tile inline-flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl bg-elevated border border-line-strong text-xs sm:text-sm font-bold text-white hover:border-accent/60 hover:bg-elevated-hover disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 text-accent shrink-0" />
                  <span>Adicionar Parede / Área</span>
                </button>
              </div>

              {/* Atalhos de Superfície */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 mr-1">Atalhos:</span>
                {[
                  { label: '+ Sala', name: 'Sala', type: 'Parede' as SurfaceType },
                  { label: '+ Quarto', name: 'Quarto', type: 'Parede' as SurfaceType },
                  { label: '+ Teto', name: 'Teto', type: 'Teto' as SurfaceType },
                  { label: '+ Fachada', name: 'Fachada Frontal', type: 'Fachada' as SurfaceType },
                  { label: '+ Muro', name: 'Muro', type: 'Muro' as SurfaceType },
                ].map((shortcut) => (
                  <button
                    key={shortcut.label}
                    type="button"
                    disabled={isLockedCompleted}
                    onClick={() => handleAddBlankArea(shortcut.name, shortcut.type)}
                    className="btn-custom-tile px-3 py-1.5 rounded-lg bg-canvas border border-line text-xs font-medium text-slate-200 hover:border-accent/60 hover:text-accent cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {shortcut.label}
                  </button>
                ))}
              </div>

              {draft.areas.length > 0 && (
                  <div className="space-y-3">
                    {draft.areas.map((area, index) => (
                      <div
                        key={area.id}
                        className="bg-canvas border border-line rounded-xl p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                            <span className="font-mono text-xs text-slate-500 w-5">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <input
                              type="text"
                              disabled={isLockedCompleted}
                              value={area.name}
                              onChange={(e) =>
                                handleUpdateArea(area.id, { name: e.target.value })
                              }
                              maxLength={100}
                              placeholder="Ex: Parede da Sala"
                              className="flex-1 px-3 py-1.5 rounded-lg bg-card border border-line text-sm font-medium text-white focus:outline-none focus:border-accent"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex items-center bg-card border border-line rounded-lg p-0.5">
                              <button
                                type="button"
                                disabled={isLockedCompleted}
                                onClick={() => handleUpdateArea(area.id, { mode: 'dimensions' })}
                                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                  area.mode === 'dimensions'
                                    ? 'bg-accent text-accent-fg font-semibold'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                L × A
                              </button>
                              <button
                                type="button"
                                disabled={isLockedCompleted}
                                onClick={() => handleUpdateArea(area.id, { mode: 'direct' })}
                                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                  area.mode === 'direct'
                                    ? 'bg-accent text-accent-fg font-semibold'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                m² Direto
                              </button>
                            </div>

                            <button
                              type="button"
                              disabled={isLockedCompleted}
                              onClick={() => handleRemoveArea(area.id)}
                              className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer disabled:opacity-40"
                              aria-label="Remover área"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end">
                          <div className="col-span-2 sm:col-span-1">
                            <label className="block text-[11px] text-slate-400 mb-1">Tipo</label>
                            <select
                              disabled={isLockedCompleted}
                              value={area.surfaceType}
                              onChange={(e) =>
                                handleUpdateArea(area.id, {
                                  surfaceType: e.target.value as SurfaceType,
                                })
                              }
                              className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs text-white focus:outline-none focus:border-accent"
                            >
                              {SURFACE_TYPES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>

                          {area.mode === 'dimensions' ? (
                            <>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Largura (m)
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  disabled={isLockedCompleted}
                                  value={area.width || ''}
                                  onChange={(e) =>
                                    handleUpdateArea(area.id, {
                                      width: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Altura (m)
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  disabled={isLockedCompleted}
                                  value={area.height || ''}
                                  onChange={(e) =>
                                    handleUpdateArea(area.id, {
                                      height: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">Qtd</label>
                                <input
                                  type="number"
                                  min="1"
                                  disabled={isLockedCompleted}
                                  value={area.quantity || 1}
                                  onChange={(e) =>
                                    handleUpdateArea(area.id, {
                                      quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                    })
                                  }
                                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-400 mb-1">
                                  Abater (m²)
                                </label>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  disabled={isLockedCompleted}
                                  value={area.deductionM2 || ''}
                                  placeholder="0"
                                  onChange={(e) =>
                                    handleUpdateArea(area.id, {
                                      deductionM2: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                                />
                              </div>
                            </>
                          ) : (
                            <div className="col-span-2 sm:col-span-3">
                              <label className="block text-[11px] text-slate-400 mb-1">
                                Área Total Informada (m²)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                disabled={isLockedCompleted}
                                value={area.areaM2 || ''}
                                onChange={(e) =>
                                  handleUpdateArea(area.id, {
                                    areaM2: parseFloat(e.target.value) || 0,
                                  })
                                }
                                className="w-full px-3 py-2 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                              />
                            </div>
                          )}

                          <div className="flex items-center justify-between sm:justify-end gap-3 bg-card border border-line rounded-lg px-3 py-2">
                            <select
                              disabled={isLockedCompleted}
                              value={area.coats}
                              onChange={(e) =>
                                handleUpdateArea(area.id, { coats: Number(e.target.value) })
                              }
                              aria-label="Demãos"
                              className="bg-transparent text-[11px] text-slate-400 focus:outline-none"
                            >
                              <option value={1} className="bg-elevated">1 demão</option>
                              <option value={2} className="bg-elevated">2 demãos</option>
                              <option value={3} className="bg-elevated">3 demãos</option>
                            </select>
                            <span className="font-mono text-sm font-bold text-accent tabular-nums whitespace-nowrap">
                              {formatM2(area.areaM2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}

                    <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-canvas border border-line">
                      <span className="text-xs font-medium text-slate-400">
                        Metragem total somada ({draft.areas.length} item(ns))
                      </span>
                      <span className="text-base font-mono font-bold text-accent tabular-nums">
                        {formatM2(totals.totalAreaM2)}
                      </span>
                    </div>
                  </div>
                )}
            </div>

            {/* Extra Services Action / List inside Quote */}
            {draft.extras.length === 0 ? (
              <div className="bg-card border border-line rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-canvas border border-line text-accent flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Serviços Extras</div>
                    <div className="text-xs text-slate-400">
                      Troca de tomada, chuveiro ou outro reparo
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isLockedCompleted}
                  onClick={() => setIsExtraModalOpen(true)}
                  className="btn-custom-tile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated border border-line-strong text-xs font-bold text-white hover:border-accent/60 hover:text-accent disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 text-accent" />
                  <span>Adicionar Serviço Extra</span>
                </button>
              </div>
            ) : (
              <div className="bg-card border border-line rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">
                      Serviços Extras Adicionados ({draft.extras.length})
                    </div>
                    <div className="text-xs font-mono text-accent font-semibold">
                      Subtotal: {formatCurrency(totals.extrasTotalCash)} à vista
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isLockedCompleted}
                    onClick={() => setIsExtraModalOpen(true)}
                    className="btn-custom-tile inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-elevated border border-line-strong text-xs font-bold text-white hover:border-accent/60 hover:text-accent disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-accent" />
                    <span>Adicionar Serviço Extra</span>
                  </button>
                </div>
                {draft.extras.map((extra) => (
                  <div
                    key={extra.id}
                    className="bg-canvas border border-line rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                  >
                    <div className="sm:col-span-5 min-w-0">
                      <div className="text-[10px] text-slate-500 mb-0.5">{extra.category}</div>
                      <input
                        type="text"
                        disabled={isLockedCompleted}
                        value={extra.name}
                        onChange={(e) =>
                          handleUpdateExtra(extra.id, { name: e.target.value })
                        }
                        maxLength={100}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-line text-xs font-semibold text-white focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500 mb-0.5">
                        Qtd ({extra.unit})
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        disabled={isLockedCompleted}
                        value={extra.quantity}
                        onChange={(e) =>
                          handleUpdateExtra(extra.id, {
                            quantity: parseFloat(e.target.value) || 1,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500 mb-0.5">
                        Unit. À Vista
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        disabled={isLockedCompleted}
                        value={extra.unitPriceCash}
                        onChange={(e) =>
                          handleUpdateExtra(extra.id, {
                            unitPriceCash: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500 mb-0.5">
                        Unit. Cartão
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        disabled={isLockedCompleted}
                        value={extra.unitPriceCard}
                        onChange={(e) =>
                          handleUpdateExtra(extra.id, {
                            unitPriceCard: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div className="sm:col-span-1 flex items-center justify-end">
                      <button
                        type="button"
                        disabled={isLockedCompleted}
                        onClick={() => handleRemoveExtra(extra.id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
                        aria-label="Remover serviço extra"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Step 3: Valores do m², Parcelamento e Observações */}
          <section className="bg-card border border-line rounded-xl p-5 sm:p-6 space-y-4">
            <div className="pb-3 border-b border-line/80">
              <h2 className="text-base font-bold text-white">
                03. Valores do m², Parcelamento e Observações
              </h2>
              <p className="text-xs text-slate-400">
                Configure seu valor do m² à vista e no cartão e as condições finais do orçamento.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Valor m² À Vista (R$)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  disabled={isLockedCompleted}
                  value={draft.cashRatePerM2}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      cashRatePerM2: clampNonNegative(parseFloat(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono font-bold text-accent focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Valor m² Cartão (R$)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  disabled={isLockedCompleted}
                  value={draft.cardRatePerM2}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      cardRatePerM2: clampNonNegative(parseFloat(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono font-bold text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Parcelas Cartão
                </label>
                <select
                  disabled={isLockedCompleted}
                  value={draft.installments}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      installments: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                    <option key={n} value={n}>
                      {n}x no cartão
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Desconto À Vista (R$)
                </label>
                <input
                  type="number"
                  step="10"
                  min="0"
                  disabled={isLockedCompleted}
                  value={draft.discountCash || ''}
                  placeholder="0"
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      discountCash: clampNonNegative(parseFloat(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Status do Orçamento
                </label>
                <select
                  disabled={isLockedCompleted}
                  value={draft.status}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: e.target.value as QuoteStatus,
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
                >
                  {Object.entries(QUOTE_STATUS_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Validade (dias)
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  disabled={isLockedCompleted}
                  value={draft.validityDays}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      validityDays: Math.min(90, Math.max(1, Number(e.target.value) || 15)),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-canvas border border-line">
                <input
                  id="include-materials-toggle"
                  type="checkbox"
                  disabled={isLockedCompleted}
                  checked={draft.includeMaterials}
                  onChange={(e) => handleToggleIncludeMaterials(e.target.checked)}
                  className="w-4 h-4 accent-accent cursor-pointer"
                />
                <label
                  htmlFor="include-materials-toggle"
                  className="text-xs font-semibold text-white cursor-pointer"
                >
                  Adicionar/Incluir materiais de pintura
                </label>
              </div>
            </div>

            {draft.includeMaterials && (
              <div className="bg-canvas border border-accent/40 rounded-xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-accent shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        Materiais de Pintura / Serviço (Separado da Mão de Obra)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Descreva quantos materiais precisar; eles saem listados abaixo no orçamento.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isLockedCompleted}
                    onClick={() => handleAddMaterial()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Material
                  </button>
                </div>

                {/* Atalhos rápidos de materiais */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 mr-1">Sugestões:</span>
                  {MATERIAL_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={isLockedCompleted}
                      onClick={() =>
                        handleAddMaterial({ name: preset.name, unit: preset.unit })
                      }
                      className="px-2.5 py-1 rounded-md bg-card border border-line text-[11px] text-slate-300 hover:border-accent/60 hover:text-accent transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Lista de materiais editáveis */}
                <div className="space-y-2.5">
                  {(draft.materials || []).map((mat, idx) => (
                    <div
                      key={mat.id}
                      className="bg-card border border-line rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                    >
                      <div className="sm:col-span-5">
                        <label className="block text-[10px] text-slate-400 mb-1">
                          Material {idx + 1} (Descrição) *
                        </label>
                        <input
                          type="text"
                          disabled={isLockedCompleted}
                          value={mat.name}
                          onChange={(e) =>
                            handleUpdateMaterial(mat.id, { name: e.target.value })
                          }
                          maxLength={120}
                          placeholder="Ex: Tinta Acrílica Fosca Branco 18L"
                          className="w-full px-2.5 py-2 rounded-lg bg-canvas border border-line text-xs font-medium text-white placeholder:text-slate-600 focus:outline-none focus:border-accent"
                        />
                      </div>

                      <div className="grid grid-cols-2 sm:col-span-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Qtd</label>
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            disabled={isLockedCompleted}
                            value={mat.quantity}
                            onChange={(e) =>
                              handleUpdateMaterial(mat.id, {
                                quantity: parseFloat(e.target.value) || 1,
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-lg bg-canvas border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-1">Unid.</label>
                          <input
                            type="text"
                            disabled={isLockedCompleted}
                            value={mat.unit}
                            onChange={(e) =>
                              handleUpdateMaterial(mat.id, { unit: e.target.value })
                            }
                            maxLength={20}
                            placeholder="un, lata"
                            className="w-full px-2.5 py-2 rounded-lg bg-canvas border border-line text-xs text-white focus:outline-none focus:border-accent"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-slate-400 mb-1">
                          Valor Unit. (R$)
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          disabled={isLockedCompleted}
                          value={mat.unitPrice === 0 ? '' : mat.unitPrice}
                          placeholder="0"
                          onChange={(e) =>
                            handleUpdateMaterial(mat.id, {
                              unitPrice: clampNonNegative(parseFloat(e.target.value) || 0),
                            })
                          }
                          className="w-full px-2.5 py-2 rounded-lg bg-canvas border border-line text-xs font-mono font-bold text-accent focus:outline-none focus:border-accent"
                        />
                      </div>

                      <div className="sm:col-span-1 flex items-center justify-between sm:justify-end gap-2">
                        <span className="sm:hidden text-xs font-mono font-bold text-accent">
                          {formatCurrency(mat.total)}
                        </span>
                        <button
                          type="button"
                          disabled={isLockedCompleted}
                          onClick={() => handleRemoveMaterial(mat.id)}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
                          aria-label="Remover material"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs">
                  <span className="text-slate-400">
                    Total dos materiais ({(draft.materials || []).length} item(ns)):
                  </span>
                  <span className="font-mono font-bold text-accent text-sm tabular-nums">
                    {formatCurrency(totals.materialsTotal)}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Observações Personalizadas (aparecem no PDF A4)
              </label>
              <textarea
                rows={3}
                disabled={isLockedCompleted}
                value={draft.observations}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, observations: e.target.value }))
                }
                maxLength={1000}
                placeholder="Prazo de entrega, garantia, forma de entrada..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-accent"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {OBSERVATION_SNIPPETS.map((snippet) => (
                  <button
                    key={snippet}
                    type="button"
                    disabled={isLockedCompleted}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        observations: prev.observations
                          ? `${prev.observations}\n${snippet}`.slice(0, 1000)
                          : snippet,
                      }))
                    }
                    className="px-2.5 py-1 rounded-md bg-canvas border border-line text-[11px] text-slate-400 hover:text-accent hover:border-accent/50 transition-colors cursor-pointer"
                  >
                    + {snippet.slice(0, 42)}...
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Sticky Smart Summary & Live A4 Preview */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-6">
          {/* Smart Financial Summary Card */}
          <div className="bg-card border border-line rounded-xl p-5 space-y-4">
            <div>
              <div className="text-xs font-medium text-slate-400">Resumo Inteligente</div>
              <div className="text-lg font-bold text-white">
                {formatM2(totals.totalAreaM2)}
                {draft.extras.length > 0 && (
                  <span className="text-xs font-normal text-slate-400 ml-2">
                    · {draft.extras.length} serviço(s) extra(s)
                  </span>
                )}
              </div>
            </div>

            {draft.includeMaterials && (
              <div className="grid grid-cols-2 gap-2.5 bg-canvas border border-line rounded-xl p-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Mão de Obra
                  </div>
                  <div className="font-mono font-bold text-white mt-0.5 tabular-nums">
                    {formatCurrency(totals.laborTotalCash)} <span className="text-[10px] font-normal text-slate-400">à vista</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {formatCurrency(totals.laborTotalCard)} cartão
                  </div>
                </div>
                <div className="border-l border-line pl-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-accent">
                    Materiais ({(draft.materials || []).length})
                  </div>
                  <div className="font-mono font-bold text-accent mt-0.5 tabular-nums">
                    {formatCurrency(totals.materialsTotal)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Já somado no total
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* À Vista Box */}
              <div className="bg-canvas border-2 border-accent rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
                  À Vista (PIX / Dinheiro)
                </div>
                <div className="text-2xl font-mono font-extrabold text-white mt-1 tabular-nums">
                  {formatCurrency(totals.grandTotalCash)}
                </div>
                {totals.cashSavings > 0 && (
                  <div className="text-[11px] text-emerald-400 font-medium mt-1">
                    Economia de {formatCurrency(totals.cashSavings)}
                  </div>
                )}
              </div>

              {/* Cartão Box */}
              <div className="bg-canvas border border-line-strong rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  No Cartão (Até {draft.installments}x)
                </div>
                <div className="text-2xl font-mono font-extrabold text-white mt-1 tabular-nums">
                  {formatCurrency(totals.grandTotalCard)}
                </div>
                <div className="text-xs font-mono font-semibold text-accent mt-1 tabular-nums">
                  {draft.installments}x de {formatCurrency(totals.installmentValue)}
                </div>
              </div>
            </div>

            {/* Two Finalize Buttons: Salvar (system) + Baixar / Imprimir (save + download PDF + print) */}
            <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleSaveOnly}
                disabled={isProcessingAction || isLockedCompleted}
                className="btn-custom-tile inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-elevated border border-line-strong text-white hover:border-accent/70 hover:bg-elevated-hover font-bold text-sm disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Save className="w-4 h-4 text-accent shrink-0" />
                <span>
                  {isProcessingAction && activeActionType === 'save'
                    ? 'Salvando...'
                    : 'Salvar'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadAndPrint}
                disabled={isProcessingAction}
                className="btn-paint-hero btn-custom-primary inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-accent text-accent-fg font-bold text-sm disabled:opacity-50 cursor-pointer whitespace-nowrap shadow-md"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>
                  {isProcessingAction && activeActionType === 'print'
                    ? 'Gerando...'
                    : 'Baixar / Imprimir'}
                </span>
              </button>
            </div>
          </div>

          {/* Fixed Live A4 Preview */}
          <div className="bg-card border border-line rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-300">
                Pré-visualização A4
              </span>
              <span className="text-[11px] font-mono text-slate-500">210 × 297 mm</span>
            </div>
            <div
              ref={previewContainerRef}
              className="relative w-full overflow-hidden rounded-lg border border-line-strong bg-white"
              style={{ height: `${previewHeight}px` }}
            >
              <div
                ref={previewSheetWrapperRef}
                className="origin-top-left select-none"
                style={{
                  transform: `scale(${previewScale})`,
                  width: '794px',
                }}
              >
                <QuoteA4Sheet quote={fullQuoteForPreview} company={company} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Off-screen unscaled A4 Sheet for crisp 1:1 PDF rendering */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          zIndex: -1,
          pointerEvents: 'none',
        }}
      >
        <QuoteA4Sheet ref={exportSheetRef} quote={fullQuoteForPreview} company={company} />
      </div>

      {/* Quick Room Calculator Modal */}
      <RoomQuickModal
        isOpen={isRoomModalOpen}
        onClose={() => setIsRoomModalOpen(false)}
        onAddAreas={handleAddAreasFromRoomModal}
      />

      {/* Quick Extra Services Modal (Tomada, Chuveiro, Personalizado...) */}
      {isExtraModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-canvas/85 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-card border border-line-strong rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Wrench className="w-5 h-5 text-accent" />
                <h3 className="text-base font-bold text-white">
                  Adicionar Serviço Extra
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsExtraModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-elevated-hover cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {/* Search & Category Filter */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={extraSearch}
                    onChange={(e) => setExtraSearch(e.target.value)}
                    placeholder="Buscar serviço (ex: tomada, chuveiro, luminária)..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-canvas border border-line text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-accent"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['Todos', ...SERVICE_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setExtraCatFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        extraCatFilter === cat
                          ? 'bg-accent text-accent-fg border-accent'
                          : 'bg-canvas border-line text-slate-300 hover:border-accent/50'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Catalog Templates List */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {serviceTemplates
                  .filter((tpl) => {
                    const matchesCat =
                      extraCatFilter === 'Todos' || tpl.category === extraCatFilter;
                    const q = extraSearch.trim().toLowerCase();
                    const matchesQuery =
                      !q ||
                      tpl.name.toLowerCase().includes(q) ||
                      tpl.category.toLowerCase().includes(q);
                    return matchesCat && matchesQuery;
                  })
                  .map((tpl) => (
                    <div
                      key={tpl.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-canvas border border-line hover:border-accent/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {tpl.name}
                        </div>
                        <div className="text-xs text-slate-400">
                          {tpl.category} · {tpl.unit} ·{' '}
                          <span className="font-mono text-accent">
                            {formatCurrency(tpl.priceCash)}
                          </span>{' '}
                          à vista /{' '}
                          <span className="font-mono text-slate-200">
                            {formatCurrency(tpl.priceCard)}
                          </span>{' '}
                          cartão
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddExtraFromTemplate(tpl)}
                        className="btn-custom-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-accent-fg text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Incluir</span>
                      </button>
                    </div>
                  ))}
              </div>

              {/* Custom Extra Service Form */}
              <form
                onSubmit={handleAddCustomExtra}
                className="pt-4 border-t border-line space-y-3"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Ou adicionar outro serviço na hora
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    required
                    value={customExtraName}
                    onChange={(e) => setCustomExtraName(e.target.value)}
                    placeholder="Nome (ex: Troca de Chuveiro)"
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-canvas border border-line text-xs text-white focus:outline-none focus:border-accent"
                  />
                  <select
                    value={customExtraCat}
                    onChange={(e) => setCustomExtraCat(e.target.value as ServiceCategory)}
                    className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-canvas border border-line text-xs text-white focus:outline-none focus:border-accent"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={customExtraUnit}
                    onChange={(e) => setCustomExtraUnit(e.target.value)}
                    placeholder="un"
                    className="sm:col-span-1 px-2 py-2 rounded-lg bg-canvas border border-line text-xs text-white focus:outline-none focus:border-accent"
                  />
                  <input
                    type="number"
                    step="1"
                    min="0"
                    required
                    value={customExtraCash}
                    onChange={(e) => setCustomExtraCash(e.target.value)}
                    placeholder="À vista"
                    className="sm:col-span-1 px-2 py-2 rounded-lg bg-canvas border border-line text-xs font-mono text-accent focus:outline-none focus:border-accent"
                  />
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={customExtraCard}
                    onChange={(e) => setCustomExtraCard(e.target.value)}
                    placeholder="Cartão"
                    className="sm:col-span-2 px-2 py-2 rounded-lg bg-canvas border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="btn-custom-tile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-elevated border border-line-strong text-xs font-bold text-white hover:border-accent/60 hover:text-accent cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-accent" />
                    <span>Adicionar Serviço Personalizado</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Print-only A4 Sheet Portal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="a4-print-sheet" className="hidden print:block bg-white">
            <QuoteA4Sheet
              quote={printSnapshot || fullQuoteForPreview}
              company={company}
            />
          </div>,
          document.body
        )}
    </div>
  );
};
