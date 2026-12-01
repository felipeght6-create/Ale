import React, { useEffect, useState } from 'react';
import { CheckCircle2, ImageUp, Plus, RotateCcw, Save, Settings, Trash2, Wrench } from 'lucide-react';
import {
  CompanyProfile,
  SERVICE_CATEGORIES,
  ServiceCategory,
  ServiceTemplate,
} from '../types';
import { clampNonNegative, formatPhoneBR } from '../utils/formatters';
import { DEFAULT_LIGHT_LOGO } from './QuoteA4Sheet';

interface SettingsViewProps {
  company: Omit<CompanyProfile, 'ownerId'>;
  serviceTemplates: ServiceTemplate[];
  userEmail?: string | null;
  onSaveProfile: (profile: Omit<CompanyProfile, 'ownerId' | 'updatedAt'>) => Promise<void>;
  onSaveTemplate: (data: {
    id?: string;
    name: string;
    category: ServiceCategory;
    unit: string;
    priceCash: number;
    priceCard: number;
  }) => Promise<string>;
  onDeleteTemplate: (id: string) => Promise<void>;
  onConnectCloud?: () => Promise<void>;
  onDisconnectCloud?: () => Promise<void>;
}

interface EditableServiceDraft {
  id: string;
  name: string;
  category: ServiceCategory;
  unit: string;
  priceCash: string;
  priceCard: string;
  dirty?: boolean;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const reader = new FileReader();
  const rawUrl = await new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Erro ao ler o arquivo de imagem.'));
    reader.readAsDataURL(file);
  });

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
    img.src = rawUrl;
  });

  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawUrl.slice(0, 140000);

  ctx.drawImage(img, 0, 0, targetW, targetH);

  const isTransparentFriendly =
    file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/svg+xml';
  if (isTransparentFriendly) {
    const png = canvas.toDataURL('image/png');
    if (png.length <= 145000) {
      return png;
    }
  }

  const webp = canvas.toDataURL('image/webp', 0.88);
  return webp.slice(0, 145000);
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  company,
  serviceTemplates,
  userEmail,
  onSaveProfile,
  onSaveTemplate,
  onDeleteTemplate,
  onConnectCloud,
  onDisconnectCloud,
}) => {
  const [form, setForm] = useState<Omit<CompanyProfile, 'ownerId' | 'updatedAt'>>({
    companyName: company.companyName,
    painterName: company.painterName || '',
    phone: company.phone || '',
    document: company.document || '',
    city: company.city || '',
    pixKey: company.pixKey || '',
    defaultCashRatePerM2: company.defaultCashRatePerM2,
    defaultCardRatePerM2: company.defaultCardRatePerM2,
    defaultInstallments: company.defaultInstallments,
    defaultValidityDays: company.defaultValidityDays,
    logoDataUrl: company.logoDataUrl || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editableServices, setEditableServices] = useState<EditableServiceDraft[]>(() =>
    serviceTemplates.map((t) => ({
      id: t.id,
      name: t.name,
      category: t.category,
      unit: t.unit,
      priceCash: String(t.priceCash),
      priceCard: String(t.priceCard),
      dirty: false,
    }))
  );
  const [isSavingServices, setIsSavingServices] = useState(false);
  const [servicesSavedOk, setServicesSavedOk] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcCategory, setNewSvcCategory] = useState<ServiceCategory>('Elétrica');
  const [newSvcUnit, setNewSvcUnit] = useState('un');
  const [newSvcCash, setNewSvcCash] = useState('40');
  const [newSvcCard, setNewSvcCard] = useState('48');
  const [showAddSvc, setShowAddSvc] = useState(false);

  useEffect(() => {
    setForm({
      companyName: company.companyName,
      painterName: company.painterName || '',
      phone: company.phone || '',
      document: company.document || '',
      city: company.city || '',
      pixKey: company.pixKey || '',
      defaultCashRatePerM2: company.defaultCashRatePerM2,
      defaultCardRatePerM2: company.defaultCardRatePerM2,
      defaultInstallments: company.defaultInstallments,
      defaultValidityDays: company.defaultValidityDays,
      logoDataUrl: company.logoDataUrl || '',
    });
  }, [company]);

  useEffect(() => {
    setEditableServices(
      serviceTemplates.map((t) => ({
        id: t.id,
        name: t.name,
        category: t.category,
        unit: t.unit,
        priceCash: String(t.priceCash),
        priceCard: String(t.priceCard),
        dirty: false,
      }))
    );
  }, [serviceTemplates]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, logoDataUrl: compressed }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar logo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    setSavedOk(false);
    try {
      await onSaveProfile(form);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateServiceField = (
    id: string,
    patch: Partial<Omit<EditableServiceDraft, 'id'>>
  ) => {
    setEditableServices((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch, dirty: true } : item))
    );
  };

  const handleSaveAllServices = async () => {
    const dirtyItems = editableServices.filter((s) => s.dirty && s.name.trim());
    if (dirtyItems.length === 0) {
      setServicesSavedOk(true);
      setTimeout(() => setServicesSavedOk(false), 2500);
      return;
    }

    setIsSavingServices(true);
    setErrorMsg(null);
    try {
      for (const item of dirtyItems) {
        await onSaveTemplate({
          id: item.id,
          name: item.name.trim(),
          category: item.category,
          unit: item.unit.trim() || 'un',
          priceCash: clampNonNegative(parseFloat(item.priceCash.replace(',', '.')) || 0),
          priceCard: clampNonNegative(parseFloat(item.priceCard.replace(',', '.')) || 0),
        });
      }
      setEditableServices((prev) => prev.map((s) => ({ ...s, dirty: false })));
      setServicesSavedOk(true);
      setTimeout(() => setServicesSavedOk(false), 3500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar valores dos serviços.');
    } finally {
      setIsSavingServices(false);
    }
  };

  const handleAddNewService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSvcName.trim()) return;
    setIsSavingServices(true);
    setErrorMsg(null);
    try {
      await onSaveTemplate({
        name: newSvcName.trim(),
        category: newSvcCategory,
        unit: newSvcUnit.trim() || 'un',
        priceCash: clampNonNegative(parseFloat(newSvcCash.replace(',', '.')) || 0),
        priceCard: clampNonNegative(parseFloat(newSvcCard.replace(',', '.')) || 0),
      });
      setNewSvcName('');
      setNewSvcUnit('un');
      setNewSvcCash('40');
      setNewSvcCard('48');
      setShowAddSvc(false);
      setServicesSavedOk(true);
      setTimeout(() => setServicesSavedOk(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao adicionar serviço.');
    } finally {
      setIsSavingServices(false);
    }
  };

  const hasDirtyServices = editableServices.some((s) => s.dirty);

  return (
    <div className="max-w-4xl space-y-6">
      {/* Card 1: Dados da Empresa e Valores Padrão de m² */}
      <div className="bg-card border border-line rounded-xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent/15 border border-accent/30 text-accent flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Configurações da Empresa e Valores do m²
              </h2>
              <p className="text-xs text-slate-400">
                Personalize o cabeçalho do PDF A4, chave PIX e seus valores padrão de pintura.
              </p>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="px-4 py-3 rounded-lg bg-rose-950/60 border border-rose-700/60 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {savedOk && (
          <div className="px-4 py-3 rounded-lg bg-emerald-950/60 border border-emerald-700/60 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Configurações salvas e aplicadas nos seus orçamentos!
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Logo Preview & Upload */}
          <div className="bg-canvas border border-line rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-32 h-16 flex items-center justify-center overflow-hidden">
                <img
                  src={form.logoDataUrl || DEFAULT_LIGHT_LOGO}
                  alt="Logo da empresa"
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">Logo no PDF A4</div>
                <div className="text-xs text-slate-400">
                  {form.logoDataUrl
                    ? 'Logo personalizada enviada por você.'
                    : 'Usando a logo oficial transparente ALE Pinturas.'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-elevated border border-line-strong text-xs font-semibold text-white hover:bg-elevated-hover cursor-pointer">
                <ImageUp className="w-3.5 h-3.5 text-accent" />
                Trocar Logo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, logoDataUrl: '' }))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar Padrão
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Nome da Empresa / Marca *
              </label>
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) => setForm((prev) => ({ ...prev, companyName: e.target.value }))}
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Nome do Pintor / Responsável
              </label>
              <input
                type="text"
                value={form.painterName || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, painterName: e.target.value }))}
                maxLength={100}
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Telefone / WhatsApp Comercial
              </label>
              <input
                type="tel"
                value={form.phone || ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: formatPhoneBR(e.target.value) }))
                }
                maxLength={40}
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                CPF / CNPJ (Opcional)
              </label>
              <input
                type="text"
                value={form.document || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, document: e.target.value }))}
                maxLength={30}
                placeholder="00.000.000/0001-00"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Cidade / Região de Atendimento
              </label>
              <input
                type="text"
                value={form.city || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Chave PIX (Exibida no rodapé do PDF)
              </label>
              <input
                type="text"
                value={form.pixKey || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, pixKey: e.target.value }))}
                maxLength={120}
                placeholder="Celular, CPF/CNPJ ou e-mail PIX"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-line">
            <div className="text-xs font-semibold text-accent mb-3">
              Valores Padrão para Novos Orçamentos
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  m² À Vista (R$)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="0"
                  value={form.defaultCashRatePerM2 === 0 ? '' : form.defaultCashRatePerM2}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      defaultCashRatePerM2: clampNonNegative(parseFloat(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono font-bold text-accent focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  m² Cartão (R$)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  placeholder="0"
                  value={form.defaultCardRatePerM2 === 0 ? '' : form.defaultCardRatePerM2}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      defaultCardRatePerM2: clampNonNegative(parseFloat(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono font-bold text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Parcelamento Padrão
                </label>
                <select
                  value={form.defaultInstallments}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      defaultInstallments: Number(e.target.value),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                    <option key={n} value={n}>
                      {n}x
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
                  placeholder="15"
                  value={form.defaultValidityDays === 0 ? '' : form.defaultValidityDays}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      defaultValidityDays: Math.min(90, Math.max(0, Number(e.target.value) || 0)),
                    }))
                  }
                  onBlur={() =>
                    setForm((prev) => ({
                      ...prev,
                      defaultValidityDays: Math.min(90, Math.max(1, prev.defaultValidityDays || 15)),
                    }))
                  }
                  className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-accent-fg text-sm font-bold hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Salvando...' : 'Salvar Configurações'}
            </button>
          </div>
        </form>
      </div>

      {/* Card 2: Todos os Valores de Serviços Extras Editáveis Direto nas Configurações */}
      <div className="bg-card border border-line rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-accent/15 border border-accent/30 text-accent flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Tabela de Valores de Todos os Serviços
              </h2>
              <p className="text-xs text-slate-400">
                Edite os preços à vista e no cartão de elétrica, preparação, portas e acabamentos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddSvc((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-elevated border border-line-strong text-xs font-semibold text-white hover:bg-elevated-hover transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-accent" />
              Novo Serviço
            </button>
            <button
              type="button"
              onClick={() => void handleSaveAllServices()}
              disabled={isSavingServices}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                hasDirtyServices
                  ? 'bg-accent text-accent-fg hover:bg-accent-hover'
                  : 'bg-elevated border border-line-strong text-slate-200 hover:bg-elevated-hover'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {isSavingServices ? 'Salvando...' : 'Salvar Valores dos Serviços'}
            </button>
          </div>
        </div>

        {servicesSavedOk && (
          <div className="px-4 py-3 rounded-lg bg-emerald-950/60 border border-emerald-700/60 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Valores dos serviços atualizados com sucesso!
          </div>
        )}

        {showAddSvc && (
          <form
            onSubmit={handleAddNewService}
            className="bg-canvas border border-accent/40 rounded-xl p-4 space-y-3"
          >
            <div className="text-xs font-bold text-accent">Adicionar Novo Serviço</div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="block text-[11px] text-slate-400 mb-1">Nome *</label>
                <input
                  type="text"
                  required
                  value={newSvcName}
                  onChange={(e) => setNewSvcName(e.target.value)}
                  maxLength={100}
                  placeholder="Ex: Pintura de Rodapé"
                  className="w-full px-3 py-2 rounded-lg bg-card border border-line text-xs text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] text-slate-400 mb-1">Categoria</label>
                <select
                  value={newSvcCategory}
                  onChange={(e) => setNewSvcCategory(e.target.value as ServiceCategory)}
                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs text-white focus:outline-none focus:border-accent"
                >
                  {SERVICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1">
                <label className="block text-[11px] text-slate-400 mb-1">Unid.</label>
                <input
                  type="text"
                  value={newSvcUnit}
                  onChange={(e) => setNewSvcUnit(e.target.value)}
                  maxLength={20}
                  className="w-full px-2 py-2 rounded-lg bg-card border border-line text-xs text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-400 mb-1">À Vista (R$)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={newSvcCash}
                  onChange={(e) => setNewSvcCash(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono text-accent focus:outline-none focus:border-accent"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-slate-400 mb-1">Cartão (R$)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={newSvcCard}
                  onChange={(e) => setNewSvcCard(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono text-white focus:outline-none focus:border-accent"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddSvc(false)}
                className="px-3 py-1.5 rounded-lg border border-line text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSavingServices}
                className="px-4 py-1.5 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover cursor-pointer"
              >
                Adicionar
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5">
          {editableServices.map((svc) => (
            <div
              key={svc.id}
              className={`bg-canvas border rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center transition-colors ${
                svc.dirty ? 'border-accent/60' : 'border-line'
              }`}
            >
              <div className="sm:col-span-4">
                <label className="block text-[10px] text-slate-500 mb-1">Serviço</label>
                <input
                  type="text"
                  value={svc.name}
                  onChange={(e) => updateServiceField(svc.id, { name: e.target.value })}
                  maxLength={100}
                  className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-semibold text-white focus:outline-none focus:border-accent"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] text-slate-500 mb-1">Categoria</label>
                <select
                  value={svc.category}
                  onChange={(e) =>
                    updateServiceField(svc.id, { category: e.target.value as ServiceCategory })
                  }
                  className="w-full px-2 py-2 rounded-lg bg-card border border-line text-xs text-slate-200 focus:outline-none focus:border-accent"
                >
                  {SERVICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-1">
                <label className="block text-[10px] text-slate-500 mb-1">Unid.</label>
                <input
                  type="text"
                  value={svc.unit}
                  onChange={(e) => updateServiceField(svc.id, { unit: e.target.value })}
                  maxLength={20}
                  className="w-full px-2 py-2 rounded-lg bg-card border border-line text-xs font-mono text-slate-300 focus:outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 sm:col-span-4 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">À Vista (R$)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={svc.priceCash}
                    onChange={(e) => updateServiceField(svc.id, { priceCash: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono font-bold text-accent focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">Cartão (R$)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={svc.priceCard}
                    onChange={(e) => updateServiceField(svc.id, { priceCard: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-card border border-line text-xs font-mono font-bold text-white focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="sm:col-span-1 flex items-end justify-end">
                {confirmDeleteId === svc.id ? (
                  <button
                    type="button"
                    onClick={() => {
                      void onDeleteTemplate(svc.id);
                      setConfirmDeleteId(null);
                    }}
                    className="px-2.5 py-1.5 rounded bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-500 cursor-pointer"
                  >
                    Excluir
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(svc.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
                    title="Remover serviço"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {(onConnectCloud || onDisconnectCloud) && (
        <div className="bg-card border border-line rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">Sincronização em Nuvem (Opcional)</div>
            <div className="text-xs text-slate-400 mt-0.5">
              {userEmail
                ? `Sincronizado na conta ${userEmail}.`
                : 'Seus dados ficam salvos neste dispositivo. Opcionalmente, conecte sua conta para backup em nuvem.'}
            </div>
          </div>
          {userEmail && onDisconnectCloud ? (
            <button
              type="button"
              onClick={() => void onDisconnectCloud()}
              className="px-4 py-2 rounded-lg border border-line-strong text-xs font-semibold text-slate-300 hover:text-white hover:bg-elevated-hover transition-colors cursor-pointer"
            >
              Desconectar Backup
            </button>
          ) : onConnectCloud ? (
            <button
              type="button"
              onClick={() => void onConnectCloud()}
              className="px-4 py-2 rounded-lg border border-accent/60 text-xs font-bold text-accent hover:bg-accent/10 transition-colors cursor-pointer"
            >
              Ativar Backup em Nuvem
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
};
