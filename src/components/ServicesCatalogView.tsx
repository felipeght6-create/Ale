import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { SERVICE_CATEGORIES, ServiceCategory, ServiceTemplate } from '../types';
import { clampNonNegative, formatCurrency } from '../utils/formatters';

interface ServicesCatalogViewProps {
  templates: ServiceTemplate[];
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
  onSaveTemplate,
  onDeleteTemplate,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Elétrica');
  const [unit, setUnit] = useState('un');
  const [priceCash, setPriceCash] = useState('35');
  const [priceCard, setPriceCard] = useState('42');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNew = () => {
    setEditingId(undefined);
    setName('');
    setCategory('Elétrica');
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

  return (
    <div className="space-y-6">
      <div className="bg-card border border-line rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white">
            Catálogo de Outros Trabalhos
          </h2>
          <p className="text-xs text-slate-400">
            Serviços prontos para adicionar com 1 clique na calculadora (com valores à vista e cartão).
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Novo Serviço Extra
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-card border border-accent/50 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-white">
              {editingId ? 'Editar Serviço Extra' : 'Adicionar Serviço ao Catálogo'}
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
                placeholder="Ex: Troca de Tomada / Espelho"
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
              className="px-5 py-2 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? 'Salvando...' : 'Salvar Serviço'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-card border border-line rounded-xl overflow-hidden">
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
              {templates.map((tpl) => (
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
                    <div className="inline-flex items-center gap-1.5">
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
