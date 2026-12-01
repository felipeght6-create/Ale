import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pencil,
  Plus,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { SERVICE_CATEGORIES, ServiceCategory, ServiceTemplate } from '../types';
import { clampNonNegative, formatCurrency } from '../utils/formatters';

interface ServicesCatalogViewProps {
  templates: ServiceTemplate[];
  activeExtrasCount?: number;
  onAddToQuote?: (tpl: ServiceTemplate) => void;
  onGoToCalculator?: () => void;
  onSaveTemplate: (data: {
    id?: string;
    name: string;
    category: ServiceCategory;
    unit: string;
    priceCash: number;
    priceCard: number;
  }) => Promise<string>;
  onDeleteTemplate: (id: string) => Promise<void>;
}

export const ServicesCatalogView: React.FC<ServicesCatalogViewProps> = ({
  templates,
  activeExtrasCount = 0,
  onAddToQuote,
  onGoToCalculator,
  onSaveTemplate,
  onDeleteTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | 'Todos'>('Todos');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Elétrica');
  const [unit, setUnit] = useState('un');
  const [priceCash, setPriceCash] = useState('35');
  const [priceCard, setPriceCard] = useState('42');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === 'Todos') return templates;
    return templates.filter((t) => t.category === selectedCategory);
  }, [templates, selectedCategory]);

  const openNew = () => {
    setEditingId(undefined);
    setName('');
    setCategory(selectedCategory === 'Todos' ? 'Elétrica' : selectedCategory);
    setUnit('un');
    setPriceCash('35');
    setPriceCard('42');
    setShowForm(true);
  };

  const openEdit = (tpl: ServiceTemplate) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setCategory(tpl.category);
    setUnit(tpl.unit);
    setPriceCash(String(tpl.priceCash));
    setPriceCard(String(tpl.priceCard));
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      await onSaveTemplate({
        id: editingId,
        name,
        category,
        unit,
        priceCash: clampNonNegative(parseFloat(priceCash.replace(',', '.')) || 0),
        priceCard: clampNonNegative(parseFloat(priceCard.replace(',', '.')) || 0),
      });
      setShowForm(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleIncludeClick = (tpl: ServiceTemplate) => {
    if (!onAddToQuote) return;
    onAddToQuote(tpl);
    setJustAddedId(tpl.id);
    window.setTimeout(() => {
      setJustAddedId((prev) => (prev === tpl.id ? null : prev));
    }, 1800);
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <div className="bg-card border border-line rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-canvas border border-line text-accent flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              Serviços Extras
            </h2>
            <p className="text-xs text-slate-400">
              Troca de tomada, chuveiro, interruptores e reparos para incluir no orçamento.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {activeExtrasCount > 0 && onGoToCalculator && (
            <button
              type="button"
              onClick={onGoToCalculator}
              className="btn-custom-tile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-elevated border border-accent/60 text-xs font-bold text-accent hover:bg-elevated-hover cursor-pointer whitespace-nowrap"
            >
              <span>Ver no Orçamento ({activeExtrasCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="btn-custom-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo Serviço Extra
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {(['Todos', ...SERVICE_CATEGORIES] as const).map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`btn-custom-tile px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-accent text-accent-fg border-accent'
                  : 'bg-card border-line text-slate-300 hover:border-accent/50 hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-card border border-accent/50 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-white">
              {editingId ? 'Editar Serviço Extra' : 'Adicionar Serviço Extra'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-elevated-hover cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Nome do Serviço *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                placeholder="Ex: Troca de Chuveiro / Tomada"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Unidade
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                maxLength={20}
                placeholder="un, m², ponto"
                className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  À Vista
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={priceCash}
                  onChange={(e) => setPriceCash(e.target.value)}
                  className="w-full px-2.5 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-accent focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Cartão
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={priceCard}
                  onChange={(e) => setPriceCard(e.target.value)}
                  className="w-full px-2.5 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-line-strong text-xs font-medium text-slate-300 hover:text-white hover:bg-elevated-hover cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="btn-custom-primary px-5 py-2 rounded-lg bg-accent text-accent-fg text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? 'Salvando...' : 'Salvar Serviço'}
            </button>
          </div>
        </form>
      )}

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredTemplates.map((tpl) => {
          const isJustAdded = justAddedId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="bg-card border border-line rounded-2xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-white">{tpl.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {tpl.category} · {tpl.unit}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(tpl)}
                    className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-elevated-hover cursor-pointer"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {confirmDeleteId === tpl.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        void onDeleteTemplate(tpl.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                    >
                      Confirmar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(tpl.id)}
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 cursor-pointer"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-line/70">
                <div className="flex items-center gap-4">
                  <div>
                    <div className="text-[10px] text-slate-500">À Vista</div>
                    <div className="font-mono text-sm font-bold text-accent tabular-nums">
                      {formatCurrency(tpl.priceCash)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Cartão</div>
                    <div className="font-mono text-sm font-bold text-white tabular-nums">
                      {formatCurrency(tpl.priceCard)}
                    </div>
                  </div>
                </div>

                {onAddToQuote && (
                  <button
                    type="button"
                    onClick={() => handleIncludeClick(tpl)}
                    className={`btn-custom-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                      isJustAdded
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-accent text-accent-fg'
                    }`}
                  >
                    {isJustAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Adicionado</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>No Orçamento</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-card border border-line rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-line text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4 font-semibold">Serviço</th>
                <th className="py-3.5 px-4 font-semibold">Categoria</th>
                <th className="py-3.5 px-4 font-semibold">Unidade</th>
                <th className="py-3.5 px-4 font-semibold text-right">À Vista</th>
                <th className="py-3.5 px-4 font-semibold text-right">Cartão</th>
                <th className="py-3.5 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/80 text-sm">
              {filteredTemplates.map((tpl) => {
                const isJustAdded = justAddedId === tpl.id;
                return (
                  <tr key={tpl.id} className="hover:bg-elevated/60 transition-colors">
                    <td className="py-3 px-4 font-semibold text-white">{tpl.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-400">{tpl.category}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-400">{tpl.unit}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-accent tabular-nums">
                      {formatCurrency(tpl.priceCash)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-white tabular-nums">
                      {formatCurrency(tpl.priceCard)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {onAddToQuote && (
                          <button
                            type="button"
                            onClick={() => handleIncludeClick(tpl)}
                            className={`btn-custom-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                              isJustAdded
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-accent text-accent-fg'
                            }`}
                          >
                            {isJustAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Adicionado</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>No Orçamento</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(tpl)}
                          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-elevated-hover cursor-pointer"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === tpl.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              void onDeleteTemplate(tpl.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(tpl.id)}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 cursor-pointer"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
