import React from 'react';
import { PlayerSymbol, CellPosition, VanishingPiece, PowerUpType, GameMode } from '../types/game';
import { Bomb, RefreshCw, Flame, Sparkles } from 'lucide-react';

interface BoardGridProps {
  board: (PlayerSymbol | null)[][];
  mode: GameMode;
  winningLine: CellPosition[] | null;
  vanishingPieces: VanishingPiece[];
  activePowerUp: PowerUpType | null;
  isMyTurn: boolean;
  disabled: boolean;
  mySymbol: PlayerSymbol;
  onCellClick: (row: number, col: number) => void;
}

export const Board3x3: React.FC<BoardGridProps> = ({
  board,
  mode,
  winningLine,
  vanishingPieces,
  activePowerUp,
  isMyTurn,
  disabled,
  mySymbol,
  onCellClick
}) => {
  const size = board.length;
  const isVanishing = mode.includes('vanishing');
  const maxPieces = mode === 'vanishing5x5' ? 4 : mode === 'caro_vanishing' ? 6 : 3;

  const isCellInWinningLine = (r: number, c: number): boolean => {
    if (!winningLine) return false;
    return winningLine.some(pos => pos.row === r && pos.col === c);
  };

  const getVanishingInfo = (r: number, c: number) => {
    if (!isVanishing) return null;
    const piece = vanishingPieces.find(p => p.row === r && p.col === c);
    if (!piece) return null;

    const playerPieces = vanishingPieces.filter(p => p.player === piece.player);
    const isOldest = playerPieces.length >= maxPieces && piece.order === 1;

    return {
      order: piece.order,
      isOldest,
      player: piece.player
    };
  };

  const xPieces = vanishingPieces.filter(p => p.player === 'X');
  const oPieces = vanishingPieces.filter(p => p.player === 'O');

  const getModeLabel = () => {
    switch (mode) {
      case 'vanishing3x3':
        return '🔥 XO VÔ TẬN 3x3 (Tối đa 3 quân - Ăn 3)';
      case 'vanishing5x5':
        return '🔥 XO VÔ TẬN 5x5 (Tối đa 4 quân - Ăn 4)';
      case 'caro_vanishing':
        return '🔥 CARO VÔ TẬN 10x10 (Tối đa 6 quân - Ăn 5)';
      case 'caro15x15':
        return '🌌 CARO GOMOKU 15x15 (Ăn 5 quân)';
      case 'caro10x10':
        return '🌌 CARO THU GỌN 10x10 (Ăn 5 quân)';
      case 'powerup3x3':
        return '💥 POWER-UP BATTLE (Kỹ năng Bom, Băng, Tráo)';
      case 'classic3x3':
      default:
        return '⚡ CỔ ĐIỂN 3x3 (3 ô thẳng hàng)';
    }
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {/* Mode Header Banner */}
      <div className="flex items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-white/15 text-xs font-display font-bold shadow-lg text-center">
        <span className={isVanishing ? 'text-amber-400' : 'text-cyan-400'}>
          {getModeLabel()}
        </span>
      </div>

      {/* Vanishing Tracker (Only in Vanishing Modes) */}
      {isVanishing && (
        <div className="w-full max-w-sm grid grid-cols-2 gap-2 text-center text-xs">
          {/* X tracker */}
          <div className="p-2 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-between px-3">
            <span className="font-bold text-cyan-400">X ({xPieces.length}/{maxPieces}):</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: maxPieces }, (_, i) => i + 1).map((num) => {
                const hasPiece = xPieces.some(p => p.order === num);
                const isWillVanish = xPieces.length >= maxPieces && num === 1;
                return (
                  <span
                    key={num}
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center font-mono font-bold text-[9px] sm:text-[10px] ${
                      isWillVanish
                        ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/50'
                        : hasPiece
                        ? 'bg-cyan-500 text-black font-black'
                        : 'bg-white/10 text-slate-500'
                    }`}
                    title={isWillVanish ? 'Quân #1 sẽ biến mất ở nước tiếp theo!' : `Quân #${num}`}
                  >
                    {num}
                  </span>
                );
              })}
            </div>
          </div>

          {/* O tracker */}
          <div className="p-2 rounded-xl bg-pink-950/40 border border-pink-500/30 flex items-center justify-between px-3">
            <span className="font-bold text-pink-400">O ({oPieces.length}/{maxPieces}):</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: maxPieces }, (_, i) => i + 1).map((num) => {
                const hasPiece = oPieces.some(p => p.order === num);
                const isWillVanish = oPieces.length >= maxPieces && num === 1;
                return (
                  <span
                    key={num}
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center font-mono font-bold text-[9px] sm:text-[10px] ${
                      isWillVanish
                        ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/50'
                        : hasPiece
                        ? 'bg-pink-500 text-white font-black'
                        : 'bg-white/10 text-slate-500'
                    }`}
                    title={isWillVanish ? 'Quân #1 sẽ biến mất ở nước tiếp theo!' : `Quân #${num}`}
                  >
                    {num}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Board Grid (3x3 or 5x5) */}
      <div
        className="relative w-full aspect-square p-3 sm:p-4 rounded-3xl glass-panel border border-white/15 bg-slate-950/80 shadow-2xl shadow-cyan-950/30"
        style={{
          maxWidth: size === 5 ? 'min(92vw, 460px)' : 'min(92vw, 400px)'
        }}
      >
        <div
          className="grid gap-2 sm:gap-3 w-full h-full"
          style={{
            gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`
          }}
        >
          {board.map((row, rIdx) =>
            row.map((cell, cIdx) => {
              const isWinning = isCellInWinningLine(rIdx, cIdx);
              const vanishInfo = getVanishingInfo(rIdx, cIdx);

              const isBombTarget = activePowerUp === 'bomb' && cell !== null;
              const isSwapTarget = activePowerUp === 'swap' && cell !== null && cell !== mySymbol;

              return (
                <button
                  key={`${rIdx}-${cIdx}`}
                  id={`cell-${rIdx}-${cIdx}`}
                  disabled={disabled || (cell !== null && !activePowerUp) || (activePowerUp === 'swap' && (cell === null || cell === mySymbol))}
                  onClick={() => onCellClick(rIdx, cIdx)}
                  style={{
                    fontSize: size === 5 ? 'clamp(1.5rem, 5vw, 2.5rem)' : 'clamp(2.5rem, 9vw, 4.5rem)'
                  }}
                  className={`cell-3x3 ${
                    isWinning ? 'cell-winning' : ''
                  } ${
                    vanishInfo?.isOldest ? 'piece-fading ring-4 ring-red-500/90 shadow-lg shadow-red-500/40' : ''
                  } ${
                    isBombTarget ? 'hover:bg-red-950/60 hover:border-red-500 hover:ring-2 hover:ring-red-500/50 cursor-crosshair' : ''
                  } ${
                    isSwapTarget ? 'hover:bg-purple-950/60 hover:border-purple-500 hover:ring-2 hover:ring-purple-500/50 cursor-pointer' : ''
                  }`}
                >
                  {cell === 'X' && (
                    <span className="text-neon-cyan drop-shadow-[0_0_15px_rgba(0,240,255,0.8)] transform transition-transform duration-200 scale-100 animate-in fade-in zoom-in-75">
                      X
                    </span>
                  )}

                  {cell === 'O' && (
                    <span className="text-neon-pink drop-shadow-[0_0_15px_rgba(255,0,119,0.8)] transform transition-transform duration-200 scale-100 animate-in fade-in zoom-in-75">
                      O
                    </span>
                  )}

                  {/* Vanishing piece order indicator badge */}
                  {isVanishing && cell && vanishInfo && (
                    <div
                      className={`absolute bottom-1 right-1 flex items-center gap-0.5 font-mono font-black px-1.5 py-0.2 rounded-md ${
                        size === 5 ? 'text-[8px]' : 'text-[10px]'
                      } ${
                        vanishInfo.isOldest
                          ? 'bg-red-500 text-white animate-pulse shadow-md'
                          : 'bg-slate-900/90 text-slate-300 border border-white/20'
                      }`}
                    >
                      <span>#{vanishInfo.order}</span>
                      {vanishInfo.isOldest && <span className="hidden sm:inline text-[7px] ml-0.5">MẤT</span>}
                    </div>
                  )}

                  {/* Power-up overlays */}
                  {isBombTarget && (
                    <div className="absolute inset-0 flex items-center justify-center bg-red-950/50 backdrop-blur-[1px] opacity-0 hover:opacity-100 transition-opacity">
                      <Bomb className="w-6 h-6 text-red-400 animate-bounce" />
                    </div>
                  )}

                  {isSwapTarget && (
                    <div className="absolute inset-0 flex items-center justify-center bg-purple-950/50 backdrop-blur-[1px] opacity-0 hover:opacity-100 transition-opacity">
                      <RefreshCw className="w-6 h-6 text-purple-300 animate-spin" />
                    </div>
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
