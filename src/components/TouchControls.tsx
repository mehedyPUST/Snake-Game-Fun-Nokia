import React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { Direction, GameMode } from '../types/game';

interface TouchControlsProps {
  mode: GameMode;
  onTurn: (player: 1 | 2, dir: Direction) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ mode, onTurn }) => {
  if (mode === '2P') {
    return (
      <div className="md:hidden w-full grid grid-cols-2 gap-4 pt-2">
        <Pad player={1} label="P1" colorClass="border-amber-500/40 text-amber-300" onTurn={onTurn} />
        <Pad player={2} label="P2" colorClass="border-emerald-500/40 text-emerald-300" onTurn={onTurn} />
      </div>
    );
  }

  return (
    <div className="md:hidden w-full flex justify-center pt-2">
      <Pad player={1} label="Controls" colorClass="border-amber-500/40 text-amber-300" onTurn={onTurn} />
    </div>
  );
};

interface PadProps {
  player: 1 | 2;
  label: string;
  colorClass: string;
  onTurn: (player: 1 | 2, dir: Direction) => void;
}

const Pad: React.FC<PadProps> = ({ player, label, colorClass, onTurn }) => {
  const btnClass =
    'w-12 h-11 flex items-center justify-center bg-[#151A26] active:bg-[#232B3F] border border-[#283146] rounded text-slate-200 select-none touch-manipulation';

  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className={`text-[11px] font-mono ${colorClass}`}>{label}</span>
      <div className="grid grid-cols-3 gap-1.5">
        <div />
        <button
          type="button"
          aria-label={`${label} Up`}
          onPointerDown={(e) => {
            e.preventDefault();
            onTurn(player, 'UP');
          }}
          className={btnClass}
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <div />
        <button
          type="button"
          aria-label={`${label} Left`}
          onPointerDown={(e) => {
            e.preventDefault();
            onTurn(player, 'LEFT');
          }}
          className={btnClass}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label={`${label} Down`}
          onPointerDown={(e) => {
            e.preventDefault();
            onTurn(player, 'DOWN');
          }}
          className={btnClass}
        >
          <ChevronDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label={`${label} Right`}
          onPointerDown={(e) => {
            e.preventDefault();
            onTurn(player, 'RIGHT');
          }}
          className={btnClass}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
