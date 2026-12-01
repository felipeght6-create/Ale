import React from 'react';
import {
  ArrowRight,
  FileText,
  PaintRoller,
  Ruler,
  Settings,
  Users,
} from 'lucide-react';
import { CompanyProfile } from '../types';

interface HomeViewProps {
  company: Omit<CompanyProfile, 'ownerId'>;
  quotesCount: number;
  clientsCount: number;
  onStartPaintingQuote: () => void;
  onOpenQuotes: () => void;
  onOpenClients: () => void;
  onOpenSettings: () => void;
}

const BRAND_LOGO_PATH = '/src/assets/images/ale_pinturas_logo_transparent.png';

export const HomeView: React.FC<HomeViewProps> = ({
  company,
  quotesCount,
  clientsCount,
  onStartPaintingQuote,
  onOpenQuotes,
  onOpenClients,
  onOpenSettings,
}) => {
  const logoSrc = company.logoDataUrl || BRAND_LOGO_PATH;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 lg:pb-8">
      {/* Start Hero with Transparent Brand Logo + Compact Animated Painting CTA */}
      <section className="bg-card border border-line rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center space-y-6">
        <img
          src={logoSrc}
          alt={company.companyName || 'ALE Pinturas'}
          referrerPolicy="no-referrer"
          className="h-24 sm:h-28 w-auto object-contain"
        />

        <button
          type="button"
          onClick={onStartPaintingQuote}
          className="btn-paint-hero w-full sm:w-auto sm:min-w-[300px] rounded-2xl bg-accent text-accent-fg px-6 py-4 flex items-center justify-center gap-4 cursor-pointer border border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shadow-lg"
        >
          <span className="w-12 h-12 rounded-xl bg-canvas text-accent flex items-center justify-center shrink-0 shadow-sm">
            <PaintRoller className="w-7 h-7 hero-roller-float" />
          </span>
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight whitespace-nowrap">
            Novo Orçamento
          </span>
          <ArrowRight className="w-5 h-5 shrink-0 opacity-85" />
        </button>
      </section>

      {/* Large Custom Icon Tiles for Quick Access (without descriptions) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={onOpenQuotes}
          className="btn-custom-tile group bg-card border border-line hover:border-accent/60 hover:bg-elevated rounded-2xl p-5 text-left flex flex-col justify-between gap-4 min-h-[136px] cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-16 h-16 rounded-2xl bg-canvas border border-line text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-accent-fg transition-colors">
              <FileText className="w-8 h-8" />
            </div>
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {quotesCount}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-white">
              Orçamentos Salvos
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-accent shrink-0 transition-colors" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenClients}
          className="btn-custom-tile group bg-card border border-line hover:border-accent/60 hover:bg-elevated rounded-2xl p-5 text-left flex flex-col justify-between gap-4 min-h-[136px] cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-16 h-16 rounded-2xl bg-canvas border border-line text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-accent-fg transition-colors">
              <Users className="w-8 h-8" />
            </div>
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {clientsCount}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-white">
              Clientes
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-accent shrink-0 transition-colors" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="btn-custom-tile group bg-card border border-line hover:border-accent/60 hover:bg-elevated rounded-2xl p-5 text-left flex flex-col justify-between gap-4 min-h-[136px] cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-16 h-16 rounded-2xl bg-canvas border border-line text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-accent-fg transition-colors">
              <Settings className="w-8 h-8" />
            </div>
            <Ruler className="w-5 h-5 text-slate-500" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-white">
              Configurações
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-accent shrink-0 transition-colors" />
          </div>
        </button>
      </section>
    </div>
  );
};
