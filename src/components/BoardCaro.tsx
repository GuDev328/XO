import React from 'react';
import { PlayerSymbol, CellPosition, GameMode, VanishingPiece } from '../types/game';
import { Swords, Flame, Zap } from 'lucide-react';

interface BoardCaroProps {
  board: (PlayerSymbol | null)[][];
  size: number;
  mode?: GameMode;
  vanishingPieces?: VanishingPiece[];
  lastMove: CellPosition | null;
  winningLine: CellPosition[] | null;
  disabled: boolean;
  onCellClick: (row: number, col: number) => void;
}

export const BoardCaro: React.FC<BoardCaroProps> = ({
  board,
  size,
  mode = 'caro15x15',
  vanishingPieces = [],
  lastMove,
  winningLine,
  disabled,
  onCellClick
}) => {
  const isCellInWinningLine = (r: number, c: number): boolean => {
    if (!winningLine) return false;
    return winningLine.some(pos => pos.row === r && pos.col === c);
  };

  const isLastMove = (r: number, c: number): boolean => {
    return Boolean(lastMove && lastMove.row === r && lastMove.col === c);
  };

  const isVanishing = mode === 'caro_vanishing';
  const xPieces = vanishingPieces.filter(p => p.player === 'X');
  const oPieces = vanishingPieces.filter(p => p.player === 'O');
  const maxPieces = 6;

  const getModeTitle = () => {
    if (mode === 'caro_vanishing') return '🔥 CARO VÔ TẬN 10x10 (Tối đa 6 quân - Ăn 5)';
    if (mode === 'caro10x10') return '🌌 CARO THU GỌN 10x10 (Ăn 5 quân)';
    return '🌌 CARO GOMOKU 15x15 (Ăn 5 quân)';
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {/* Mode Banner */}
      <div className="flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-white/15 text-xs font-display font-bold shadow-lg text-center">
        {mode === 'caro_vanishing' ? (
          <span className="text-red-400 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-red-400 animate-pulse" />
            <span>{getModeTitle()}</span>
          </span>
        ) : (
          <span className="text-emerald-400 flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-emerald-400" />
            <span>{getModeTitle()}</span>
          </span>
        )}
      </div>

      {/* Vanishing Tracker for Caro Vanishing */}
      {isVanishing && (
        <div className="w-full max-w-sm grid grid-cols-2 gap-2 text-center text-xs">
          <div className="p-2 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-between px-3">
            <span className="font-bold text-cyan-400">X ({xPieces.length}/{maxPieces}):</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: maxPieces }, (_, i) => i + 1).map((num) => {
                const hasPiece = xPieces.some(p => p.order === num);
                const isWillVanish = xPieces.length >= maxPieces && num === 1;
                return (
                  <span
                    key={num}
                    className={`w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold text-[9px] ${
                      isWillVanish
                        ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/50'
                        : hasPiece
                        ? 'bg-cyan-500 text-black font-black'
                        : 'bg-white/10 text-slate-500'
                    }`}
                  >
                    {num}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="p-2 rounded-xl bg-pink-950/40 border border-pink-500/30 flex items-center justify-between px-3">
            <span className="font-bold text-pink-400">O ({oPieces.length}/{maxPieces}):</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: maxPieces }, (_, i) => i + 1).map((num) => {
                const hasPiece = oPieces.some(p => p.order === num);
                const isWillVanish = oPieces.length >= maxPieces && num === 1;
                return (
                  <span
                    key={num}
                    className={`w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold text-[9px] ${
                      isWillVanish
                        ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/50'
                        : hasPiece
                        ? 'bg-pink-500 text-white font-black'
                        : 'bg-white/10 text-slate-500'
                    }`}
                  >
                    {num}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Caro Grid */}
      <div className="w-full max-w-2xl mx-auto overflow-x-auto p-2 sm:p-4 rounded-3xl glass-panel border border-white/10 bg-slate-950/80 shadow-2xl flex justify-center">
        <div
          className="caro-grid-container"
          style={{
            gridTemplateColumns: `repeat(${size}, minmax(${size === 15 ? '22px' : '32px'}, 1fr))`,
            width: size === 15 ? 'min(94vw, 560px)' : 'min(92vw, 460px)'
          }}
        >
          {board.map((row, rIdx) =>
            row.map((cell, cIdx) => {
              const isWin = isCellInWinningLine(rIdx, cIdx);
              const isLast = isLastMove(rIdx, cIdx);

              return (
                <button
                  key={`${rIdx}-${cIdx}`}
                  id={`caro-cell-${rIdx}-${cIdx}`}
                  disabled={disabled || cell !== null}
                  onClick={() => onCellClick(rIdx, cIdx)}
                  className={`caro-cell rounded-[4px] relative ${
                    isWin ? 'caro-cell-win' : ''
                  } ${
                    isLast ? 'caro-cell-last-move' : ''
                  }`}
                >
                  {cell === 'X' && (
                    <span className="text-cyan-400 drop-shadow-[0_0_8px_rgba(0,240,255,0.7)]">
                      X
                    </span>
                  )}
                  {cell === 'O' && (
                    <span className="text-pink-500 drop-shadow-[0_0_8px_rgba(255,0,119,0.7)]">
                      O
                    </span>
                  )}
                  {isLast && (
                    <div className="absolute inset-0 border border-cyan-400 rounded-[3px] pointer-events-none animate-ping opacity-75" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
