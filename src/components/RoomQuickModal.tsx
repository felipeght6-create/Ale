import React, { useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { QuoteArea } from '../types';
import { clampNonNegative, formatM2, formatNumberBR, round2 } from '../utils/formatters';

interface RoomQuickModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddAreas: (areas: QuoteArea[]) => void;
}

const ROOM_PRESETS = ['Sala de Estar', 'Quarto Casal', 'Quarto Solteiro', 'Cozinha', 'Banheiro', 'Corredor', 'Escritório'];

export const RoomQuickModal: React.FC<RoomQuickModalProps> = ({
  isOpen,
  onClose,
  onAddAreas,
}) => {
  const [roomName, setRoomName] = useState('Sala de Estar');
  const [length, setLength] = useState<string>('4.5');
  const [width, setWidth] = useState<string>('3.5');
  const [height, setHeight] = useState<string>('2.8');
  const [coats, setCoats] = useState<number>(2);
  const [doorsCount, setDoorsCount] = useState<number>(1);
  const [windowsCount, setWindowsCount] = useState<number>(1);
  const [includeCeiling, setIncludeCeiling] = useState<boolean>(true);

  if (!isOpen) return null;

  const l = clampNonNegative(parseFloat(length.replace(',', '.')) || 0);
  const w = clampNonNegative(parseFloat(width.replace(',', '.')) || 0);
  const h = clampNonNegative(parseFloat(height.replace(',', '.')) || 0);

  const perimeter = round2(2 * (l + w));
  const deductionM2 = round2(doorsCount * 1.68 + windowsCount * 1.5);
  const wallAreaM2 = clampNonNegative(perimeter * h - deductionM2);
  const ceilingAreaM2 = round2(l * w);
  const totalRoomM2 = round2(wallAreaM2 + (includeCeiling ? ceilingAreaM2 : 0));

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const baseName = roomName.trim() || 'Cômodo';
    const ts = Date.now();
    const nextAreas: QuoteArea[] = [];

    if (wallAreaM2 > 0) {
      nextAreas.push({
        id: `area_w_${ts}`,
        name: `${baseName} (Paredes)`,
        surfaceType: 'Parede',
        mode: 'dimensions',
        width: perimeter,
        height: h,
        quantity: 1,
        coats,
        deductionM2,
        areaM2: wallAreaM2,
      });
    }

    if (includeCeiling && ceilingAreaM2 > 0) {
      nextAreas.push({
        id: `area_c_${ts + 1}`,
        name: `${baseName} (Teto)`,
        surfaceType: 'Teto',
        mode: 'dimensions',
        width: l,
        height: w,
        quantity: 1,
        coats,
        deductionM2: 0,
        areaM2: ceilingAreaM2,
      });
    }

    if (nextAreas.length > 0) {
      onAddAreas(nextAreas);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-canvas/85 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
    >
      <div className="bg-card border border-line rounded-xl max-w-lg w-full overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-canvas">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent text-accent-fg flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 id="room-modal-title" className="text-base font-bold text-white">
                Calculadora Rápida de Cômodo
              </h2>
              <p className="text-xs text-slate-400">
                Calcula as 4 paredes, desconta portas/janelas e inclui o teto.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-elevated-hover transition-colors cursor-pointer"
            aria-label="Fechar calculadora de cômodo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Nome do Cômodo
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              maxLength={80}
              placeholder="Ex: Sala de Estar"
              className="w-full px-3.5 py-2.5 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {ROOM_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRoomName(preset)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    roomName === preset
                      ? 'bg-accent text-accent-fg'
                      : 'bg-elevated text-slate-300 hover:bg-elevated-hover border border-line'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Comprimento (m)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={length}
                onChange={(e) => setLength(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Largura (m)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Altura / Pé-direito
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Portas (1,68 m²)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={doorsCount}
                onChange={(e) => setDoorsCount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Janelas (1,50 m²)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={windowsCount}
                onChange={(e) => setWindowsCount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-canvas border border-line text-sm font-mono text-white focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Demãos
              </label>
              <select
                value={coats}
                onChange={(e) => setCoats(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-canvas border border-line text-sm text-white focus:outline-none focus:border-accent"
              >
                <option value={1}>1 demão</option>
                <option value={2}>2 demãos</option>
                <option value={3}>3 demãos</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-3 p-3 rounded-lg bg-canvas border border-line cursor-pointer">
            <input
              type="checkbox"
              checked={includeCeiling}
              onChange={(e) => setIncludeCeiling(e.target.checked)}
              className="w-4 h-4 accent-accent"
            />
            <span className="text-sm text-slate-200 font-medium">
              Incluir pintura do teto ({formatM2(ceilingAreaM2)})
            </span>
          </label>

          <div className="bg-canvas border border-line rounded-lg p-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Perímetro ({formatNumberBR(perimeter)} m × {formatNumberBR(h)} m):</span>
              <span className="font-mono text-slate-200">{formatM2(wallAreaM2)}</span>
            </div>
            {deductionM2 > 0 && (
              <div className="flex justify-between text-slate-400">
                <span>Desconto de portas/janelas:</span>
                <span className="font-mono text-slate-300">-{formatM2(deductionM2)}</span>
              </div>
            )}
            {includeCeiling && (
              <div className="flex justify-between text-slate-400">
                <span>Teto:</span>
                <span className="font-mono text-slate-200">{formatM2(ceilingAreaM2)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-line flex justify-between items-center">
              <span className="text-sm font-semibold text-white">Total do Cômodo</span>
              <span className="text-base font-mono font-bold text-accent">
                {formatM2(totalRoomM2)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-line-strong text-sm font-medium text-slate-300 hover:text-white hover:bg-elevated-hover transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={totalRoomM2 <= 0}
              className="px-5 py-2.5 rounded-lg bg-accent text-accent-fg text-sm font-bold hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              Adicionar ao Orçamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
