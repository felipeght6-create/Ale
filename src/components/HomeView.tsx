import React from 'react';
import {
  ArrowRight,
  FileText,
  Home,
  PaintRoller,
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
    <div className="max-w-5xl mx-auto space-y-5 pb-20 lg:pb-8">
      {/* Main Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-line bg-card shadow-2xl">
        {/* Atmospheric Painter Wall Gradient & Decorative Brand Artwork on Right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 38%, rgba(30, 64, 175, 0.42) 0%, rgba(15, 23, 42, 0.15) 48%, transparent 74%), linear-gradient(105deg, rgba(6, 12, 26, 0.92) 38%, rgba(17, 34, 68, 0.55) 75%, rgba(11, 20, 38, 0.9) 100%)',
          }}
        />

        {/* Subtle Architectural & Paint Roller Backdrop on the Right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 hidden sm:flex items-center justify-end pr-8 lg:pr-12 overflow-hidden"
        >
          <div className="relative flex flex-col items-end justify-center gap-4 opacity-25">
            <PaintRoller className="w-28 h-28 lg:w-36 lg:h-36 text-accent -rotate-12" strokeWidth={1.3} />
            <img
              src={logoSrc}
              alt=""
              referrerPolicy="no-referrer"
              className="h-14 lg:h-16 w-auto object-contain opacity-80"
            />
          </div>
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 p-6 sm:p-8 lg:p-10 space-y-6">
          <div className="max-w-xl space-y-3">
            <h2
              className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-[1.12] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Transforme seu espaço
              <br />
              com <span className="text-accent italic">qualidade e confiança!</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 font-medium">
              Seu projeto de pintura, agora na palma da sua mão.
            </p>
            <div className="w-16 h-0.5 bg-accent rounded-full" />
          </div>

          {/* Primary Animated CTA Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={onStartPaintingQuote}
              className="btn-paint-hero w-full sm:w-auto sm:min-w-[300px] rounded-2xl bg-accent text-accent-fg pl-3.5 pr-6 py-3 flex items-center justify-between sm:justify-center gap-4 cursor-pointer border border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shadow-xl"
            >
              <span className="w-11 h-11 rounded-xl bg-canvas text-accent flex items-center justify-center shrink-0 shadow-sm">
                <PaintRoller className="w-6 h-6 hero-roller-float" />
              </span>
              <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight whitespace-nowrap">
                Novo Orçamento
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* 3 Quick-Access Cards with Counters, Bottom Accent Line & House Watermark */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={onOpenQuotes}
          className="btn-custom-tile group relative overflow-hidden bg-card/95 border border-line border-b-2 border-b-accent/80 hover:border-accent hover:bg-elevated rounded-2xl p-5 text-left flex flex-col justify-between gap-5 min-h-[138px] cursor-pointer shadow-lg"
        >
          <Home
            className="w-24 h-24 text-white/[0.04] pointer-events-none absolute -bottom-3 -right-2"
            strokeWidth={1.25}
          />
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-13 h-13 rounded-xl bg-canvas/90 border border-line-strong text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-accent-fg transition-colors shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <span className="font-mono text-3xl font-bold text-white tabular-nums">
              {quotesCount}
            </span>
          </div>
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-white">
              Orçamentos Salvos
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-accent shrink-0 transition-colors" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenClients}
          className="btn-custom-tile group relative overflow-hidden bg-card/95 border border-line border-b-2 border-b-accent/80 hover:border-accent hover:bg-elevated rounded-2xl p-5 text-left flex flex-col justify-between gap-5 min-h-[138px] cursor-pointer shadow-lg"
        >
          <Home
            className="w-24 h-24 text-white/[0.04] pointer-events-none absolute -bottom-3 -right-2"
            strokeWidth={1.25}
          />
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-13 h-13 rounded-xl bg-canvas/90 border border-line-strong text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-accent-fg transition-colors shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <span className="font-mono text-3xl font-bold text-white tabular-nums">
              {clientsCount}
            </span>
          </div>
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-white">
              Clientes
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-accent shrink-0 transition-colors" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="btn-custom-tile group relative overflow-hidden bg-card/95 border border-line border-b-2 border-b-accent/80 hover:border-accent hover:bg-elevated rounded-2xl p-5 text-left flex flex-col justify-between gap-5 min-h-[138px] cursor-pointer shadow-lg"
        >
          <Home
            className="w-24 h-24 text-white/[0.04] pointer-events-none absolute -bottom-3 -right-2"
            strokeWidth={1.25}
          />
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-13 h-13 rounded-xl bg-canvas/90 border border-line-strong text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-accent-fg transition-colors shrink-0">
              <Settings className="w-6 h-6" />
            </div>
          </div>
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="font-display text-base font-bold text-white">
              Configurações
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-accent shrink-0 transition-colors" />
          </div>
        </button>
      </section>
    </div>
  );
};
