import React, { useMemo, useState } from 'react';
import {
  FilePlus2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Client } from '../types';
import { formatPhoneBR } from '../utils/formatters';

interface ClientsViewProps {
  clients: Client[];
  onSaveClient: (data: {
    id?: string;
    name: string;
    phone: string;
    neighborhood: string;
    address?: string;
    notes?: string;
  }) => Promise<string>;
  onDeleteClient: (clientId: string) => Promise<void>;
  onCreateQuoteForClient: (client: Client) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  onSaveClient,
  onDeleteClient,
  onCreateQuoteForClient,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.neighborhood.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const openNewForm = () => {
    setEditingId(undefined);
    setName('');
    setPhone('');
    setNeighborhood('');
    setAddress('');
    setNotes('');
    setErrorMsg(null);
    setShowForm(true);
  };

  const openEditForm = (client: Client) => {
    setEditingId(client.id);
    setName(client.name);
    setPhone(client.phone);
    setNeighborhood(client.neighborhood);
    setAddress(client.address || '');
    setNotes(client.notes || '');
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Informe o nome do cliente.');
      return;
    }
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSaveClient({
        id: editingId,
        name,
        phone,
        neighborhood,
        address,
        notes,
      });
      setShowForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar cliente.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-line rounded-xl p-4">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente por nome, bairro ou telefone..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-canvas border border-line text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-accent"
          />
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Novo Cliente
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-card border border-accent/50 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-base font-bold text-white">
              {editingId ? 'Editar Cliente' : 'Cadastrar Novo Cliente'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-elevated-hover cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-950/60 border border-rose-700/60 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Ex: Fernanda Souza"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Telefone / WhatsApp
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                maxLength={40}
                placeholder="(11) 99999-9999"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Bairro
              </label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                maxLength={120}
                placeholder="Ex: Moema"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Endereço
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={200}
                placeholder="Rua, número e complemento"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Observações
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
                placeholder="Ex: Prefere contato via WhatsApp à tarde"
                className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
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
              {isSaving ? 'Salvando...' : editingId ? 'Atualizar Cliente' : 'Salvar Cliente'}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-card border border-line rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-slate-400">
            {clients.length === 0
              ? 'Nenhum cliente cadastrado ainda. Cadastre agora ou salve direto ao criar um orçamento.'
              : 'Nenhum cliente corresponde à sua busca.'}
          </p>
          {clients.length === 0 && (
            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Cadastrar Primeiro Cliente
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((client) => (
            <div
              key={client.id}
              className="bg-card border border-line rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-white leading-snug">
                    {client.name}
                  </h3>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(client)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-elevated-hover cursor-pointer"
                      title="Editar cliente"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === client.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          void onDeleteClient(client.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-500 cursor-pointer"
                      >
                        Excluir
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(client.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 cursor-pointer"
                        title="Remover cliente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1 text-xs text-slate-400">
                  <div className="flex items-center gap-2 font-mono text-slate-300">
                    <Phone className="w-3.5 h-3.5 text-accent" />
                    <span>{client.phone || 'Telefone não informado'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-accent" />
                    <span>
                      {client.neighborhood || 'Bairro não informado'}
                      {client.address ? ` · ${client.address}` : ''}
                    </span>
                  </div>
                </div>

                {client.notes && (
                  <p className="text-xs text-slate-500 pt-1 border-t border-line/80">
                    {client.notes}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onCreateQuoteForClient(client)}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-canvas border border-line-strong text-xs font-bold text-accent hover:bg-accent hover:text-accent-fg hover:border-accent transition-colors cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                Criar Orçamento para Cliente
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
