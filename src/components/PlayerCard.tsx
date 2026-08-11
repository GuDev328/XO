import React from 'react';
import { PlayerInfo, PlayerSymbol } from '../types/game';
import { Snowflake, Flame, Bot, User } from 'lucide-react';

interface PlayerCardProps {
  player: PlayerInfo;
  isCurrentTurn: boolean;
  timeLeft: number;
  maxTime: number;
  isHost?: boolean;
  isAI?: boolean;
  customSymbolColor?: string;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  isCurrentTurn,
  timeLeft,
  maxTime,
  isAI
}) => {
  const isX = player.symbol === 'X';
  const progressPercent = maxTime > 0 ? (timeLeft / maxTime) * 100 : 100;
  const isUrgent = maxTime > 0 && timeLeft <= 3 && isCurrentTurn;

  return (
    <div
      className={`relative p-3.5 sm:p-4 rounded-2xl transition-all duration-300 ${
        isCurrentTurn
          ? isX
            ? 'glass-panel glass-panel-glow-cyan bg-cyan-950/20 ring-2 ring-cyan-500/50 scale-[1.02]'
            : 'glass-panel glass-panel-glow-pink bg-pink-950/20 ring-2 ring-pink-500/50 scale-[1.02]'
          : 'glass-panel bg-slate-900/50 opacity-80'
      }`}
    >
      {/* Turn indicator glow pill */}
      {isCurrentTurn && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span
            className={`px-3 py-0.5 rounded-full text-[10px] font-display font-black tracking-widest uppercase shadow-md ${
              isX
                ? 'bg-cyan-500 text-black shadow-cyan-500/50 animate-pulse'
                : 'bg-pink-500 text-white shadow-pink-500/50 animate-pulse'
            }`}
          >
            Đang đánh
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        {/* Left: Avatar & Name */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl border-2 transition-transform ${
                isX
                  ? 'border-cyan-400 bg-cyan-950/60 shadow-lg shadow-cyan-500/20'
                  : 'border-pink-500 bg-pink-950/60 shadow-lg shadow-pink-500/20'
              }`}
            >
              {player.avatar || (isAI ? '🤖' : isX ? '⚡' : '🌸')}
            </div>

            {/* Frozen Icon if Frozen */}
            {player.frozenTurns > 0 && (
              <div className="absolute -bottom-1 -right-1 bg-cyan-400 text-slate-950 p-1 rounded-full animate-bounce shadow-md">
                <Snowflake className="w-3.5 h-3.5" />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm sm:text-base text-slate-100 max-w-[110px] sm:max-w-[150px] truncate">
                {player.name}
              </span>
              {isAI && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono">
                  AI
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-0.5">
              {/* Symbol Badge */}
              <span
                className={`font-display font-black text-xs px-2 py-0.5 rounded-lg ${
                  isX
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                    : 'bg-pink-500/20 text-pink-400 border border-pink-500/40'
                }`}
              >
                QUÂN {player.symbol}
              </span>

              {/* Score */}
              <span className="text-xs font-mono font-bold text-slate-300">
                Thắng: <span className="text-amber-400">{player.score}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Circular Turn Timer */}
        {maxTime > 0 && (
          <div className="relative flex items-center justify-center w-11 h-11">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
              {/* Background circle */}
              <path
                className="text-slate-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              {/* Animated Progress circle */}
              {isCurrentTurn && (
                <path
                  strokeDasharray={`${progressPercent}, 100`}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  stroke={isUrgent ? '#ff0055' : isX ? '#00f0ff' : '#ff0077'}
                  fill="none"
                  className="transition-all duration-300 ease-linear"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              )}
            </svg>
            <span
              className={`absolute font-mono font-black text-xs sm:text-sm ${
                isUrgent
                  ? 'text-red-400 animate-ping'
                  : isCurrentTurn
                  ? 'text-white'
                  : 'text-slate-500'
              }`}
            >
              {isCurrentTurn ? timeLeft : '-'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
