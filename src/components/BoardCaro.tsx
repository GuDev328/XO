import React from 'react';
import { PlayerSymbol, CellPosition } from '../types/game';

interface BoardCaroProps {
  board: (PlayerSymbol | null)[][];
  size: number;
  lastMove: CellPosition | null;
  winningLine: CellPosition[] | null;
  disabled: boolean;
  onCellClick: (row: number, col: number) => void;
}

export const BoardCaro: React.FC<BoardCaroProps> = ({
  board,
  size,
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

  return (
    <div className="w-full max-w-2xl mx-auto overflow-x-auto p-2 sm:p-4 rounded-3xl glass-panel border border-white/10 bg-slate-950/70 shadow-2xl flex justify-center">
      <div
        className="caro-grid-container"
        style={{
          gridTemplateColumns: `repeat(${size}, minmax(${size === 15 ? '22px' : '32px'}, 1fr))`,
          width: size === 15 ? 'min(94vw, 560px)' : 'min(92vw, 480px)'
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
  );
};
