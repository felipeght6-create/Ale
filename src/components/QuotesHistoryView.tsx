import React, { useMemo, useRef, useState } from 'react';
import {
  CopyPlus,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { CompanyProfile, QUOTE_STATUS_META, Quote, QuoteStatus } from '../types';
import { formatCurrency, formatDateBR, formatM2 } from '../utils/formatters';
import { exportElementToA4Pdf } from '../utils/pdfExport';
import { QuoteA4Sheet } from './QuoteA4Sheet';

interface QuotesHistoryViewProps {
  quotes: Quote[];
  company: Omit<CompanyProfile, 'ownerId'>;
  onOpenQuote: (quote: Quote) => void;
  onDuplicateQuote: (quote: Quote) => void;
  onStatusChange: (quoteId: string, status: QuoteStatus) => Promise<void>;
  onDeleteQuote: (quoteId: string) => Promise<void>;
  onCreateNew: () => void;
}

export const QuotesHistoryView: React.FC<QuotesHistoryViewProps> = ({
  quotes,
  company,
  onOpenQuote,
  onDuplicateQuote,
  onStatusChange,
  onDeleteQuote,
  onCreateNew,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | QuoteStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pdfTargetQuote, setPdfTargetQuote] = useState<Quote | null>(null);
  const [isExportingId, setIsExportingId] = useState<string | null>(null);

  const hiddenPdfRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotes.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.clientName.toLowerCase().includes(q) ||
        item.clientNeighborhood.toLowerCase().includes(q) ||
        item.quoteNumber.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [quotes, search, statusFilter]);

  const metrics = useMemo(() => {
    const totalQuotes = quotes.length;
    const approvedCount = quotes.filter(
      (q) => q.status === 'aprovado' || q.status === 'concluido'
    ).length;
    const approvedValueCash = quotes
      .filter((q) => q.status === 'aprovado' || q.status === 'concluido')
      .reduce((acc, q) => acc + (q.grandTotalCash || 0), 0);
    const totalM2 = quotes.reduce((acc, q) => acc + (q.totalAreaM2 || 0), 0);
    return { totalQuotes, approvedCount, approvedValueCash, totalM2 };
  }, [quotes]);

  const handleQuickPdf = async (quote: Quote) => {
    setPdfTargetQuote(quote);
    setIsExportingId(quote.id);
    window.setTimeout(async () => {
      try {
        if (hiddenPdfRef.current) {
          await exportElementToA4Pdf(
            hiddenPdfRef.current,
            `Orcamento-${quote.quoteNumber}-${quote.clientName}`
          );
        }
      } finally {
        setIsExportingId(null);
      }
    }, 80);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-slate-400">Orçamentos Salvos</div>
          <div className="text-2xl font-mono font-bold text-white mt-1 tabular-nums">
            {metrics.totalQuotes}
          </div>
        </div>
        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-slate-400">Aprovados / Concluídos</div>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1 tabular-nums">
            {metrics.approvedCount}
          </div>
        </div>
        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-slate-400">Receita Aprovada (À Vista)</div>
          <div className="text-2xl font-mono font-bold text-accent mt-1 tabular-nums">
            {formatCurrency(metrics.approvedValueCash)}
          </div>
        </div>
        <div className="bg-card border border-line rounded-xl p-4">
          <div className="text-xs text-slate-400">Total Orçado em m²</div>
          <div className="text-2xl font-mono font-bold text-white mt-1 tabular-nums">
            {formatM2(metrics.totalM2)}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-card border border-line rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente, bairro ou número..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-canvas border border-line text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-accent text-accent-fg font-semibold'
                : 'bg-canvas text-slate-400 hover:text-white border border-line'
            }`}
          >
            Todos
          </button>
          {(Object.keys(QUOTE_STATUS_META) as QuoteStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-accent text-accent-fg font-semibold'
                  : 'bg-canvas text-slate-400 hover:text-white border border-line'
              }`}
            >
              {QUOTE_STATUS_META[st].label}
            </button>
          ))}
        </div>
      </div>

      {/* Quotes Table */}
      {filtered.length === 0 ? (
        <div className="bg-card border border-line rounded-xl p-12 text-center space-y-3">
          <p className="text-sm text-slate-400">
            {quotes.length === 0
              ? 'Você ainda não salvou nenhum orçamento no banco de dados.'
              : 'Nenhum orçamento encontrado para o filtro atual.'}
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent text-accent-fg text-xs font-bold hover:bg-accent-hover transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar Primeiro Orçamento
          </button>
        </div>
      ) : (
        <div className="bg-card border border-line rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-canvas border-b border-line text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4 font-semibold">Nº / Data</th>
                  <th className="py-3.5 px-4 font-semibold">Cliente / Bairro</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Área</th>
                  <th className="py-3.5 px-4 font-semibold text-right">À Vista</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Cartão</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/80 text-sm">
                {filtered.map((q) => {
                  const statusMeta = QUOTE_STATUS_META[q.status];
                  const isCompleted = q.status === 'concluido';
                  return (
                    <tr key={q.id} className="hover:bg-elevated/60 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-accent">
                          {q.quoteNumber}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDateBR(q.createdAt)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{q.clientName}</div>
                        <div className="text-xs text-slate-400">
                          {[q.clientNeighborhood, q.clientPhone].filter(Boolean).join(' · ') || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-200 whitespace-nowrap tabular-nums">
                        {formatM2(q.totalAreaM2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm font-bold text-accent whitespace-nowrap tabular-nums">
                        {formatCurrency(q.grandTotalCash)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-white tabular-nums">
                          {formatCurrency(q.grandTotalCard)}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {q.installments}x {formatCurrency(q.installmentValue)}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          disabled={isCompleted}
                          value={q.status}
                          onChange={(e) =>
                            void onStatusChange(q.id, e.target.value as QuoteStatus)
                          }
                          aria-label={`Alterar status de ${q.quoteNumber}`}
                          className={`px-2.5 py-1.5 rounded-lg bg-canvas border border-line text-xs font-semibold ${statusMeta.colorClass} focus:outline-none focus:border-accent disabled:opacity-80`}
                        >
                          {(Object.keys(QUOTE_STATUS_META) as QuoteStatus[]).map((st) => (
                            <option key={st} value={st} className="bg-elevated text-white">
                              {QUOTE_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenQuote(q)}
                            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-elevated-hover transition-colors cursor-pointer"
                            title="Abrir na Calculadora"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleQuickPdf(q)}
                            disabled={isExportingId === q.id}
                            className="p-2 rounded-lg text-accent hover:bg-accent/10 transition-colors cursor-pointer disabled:opacity-50"
                            title="Baixar PDF A4"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateQuote(q)}
                            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-elevated-hover transition-colors cursor-pointer"
                            title="Duplicar orçamento"
                          >
                            <CopyPlus className="w-4 h-4" />
                          </button>
                          {confirmDeleteId === q.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteQuote(q.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 cursor-pointer"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(q.id)}
                              className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
                              title="Excluir orçamento"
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
      )}

      {/* Hidden A4 render target for quick PDF download from history */}
      {pdfTargetQuote && (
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
          <QuoteA4Sheet ref={hiddenPdfRef} quote={pdfTargetQuote} company={company} />
        </div>
      )}
    </div>
  );
};
