import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { PlayerSymbol, WinState, PlayerInfo, PlayType } from '../types/game';
import { Trophy, RefreshCw, LogOut, Frown, Award } from 'lucide-react';
import { audioService } from '../services/audioService';

interface VictoryModalProps {
  winState: WinState;
  mySymbol: PlayerSymbol;
  playerX: PlayerInfo;
  playerO: PlayerInfo;
  playType: PlayType;
  rematchRequestedByMe: boolean;
  rematchRequestedByOpponent: boolean;
  onRequestRematch: () => void;
  onAcceptRematch: () => void;
  onLeave: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  winState,
  mySymbol,
  playerX,
  playerO,
  playType,
  rematchRequestedByMe,
  rematchRequestedByOpponent,
  onRequestRematch,
  onAcceptRematch,
  onLeave
}) => {
  const isDraw = winState.winner === 'draw';
  const isIWon = winState.winner === mySymbol;
  const winnerPlayer = winState.winner === 'X' ? playerX : winState.winner === 'O' ? playerO : null;

  useEffect(() => {
    if (isIWon || (playType === 'local_pass_play' && winState.winner)) {
      audioService.playWin();
      // Confetti fireworks explosion
      const duration = 2.5 * 1000;
      const animationEnd = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.7 }
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.7 }
        });

        if (Date.now() < animationEnd) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    } else if (isDraw) {
      // Draw sound
    } else {
      audioService.playLose();
    }
  }, [winState, isIWon, isDraw, playType]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in zoom-in-95">
      <div className="relative w-full max-w-sm sm:max-w-md p-6 sm:p-8 rounded-3xl glass-panel border border-white/20 bg-slate-900/95 shadow-2xl text-center">
        {/* Top Trophy or Status Icon */}
        <div className="mx-auto w-20 h-20 mb-4 rounded-3xl flex items-center justify-center relative">
          {isDraw ? (
            <div className="w-full h-full rounded-3xl bg-amber-500/20 border-2 border-amber-500/40 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Award className="w-10 h-10 text-amber-400" />
            </div>
          ) : isIWon || playType === 'local_pass_play' ? (
            <div className="w-full h-full rounded-3xl bg-gradient-to-tr from-cyan-500 to-pink-500 p-0.5 shadow-2xl shadow-cyan-500/40 animate-bounce">
              <div className="w-full h-full bg-slate-950 rounded-[22px] flex items-center justify-center">
                <Trophy className="w-10 h-10 text-yellow-400" />
              </div>
            </div>
          ) : (
            <div className="w-full h-full rounded-3xl bg-red-500/20 border-2 border-red-500/40 flex items-center justify-center shadow-lg shadow-red-500/20">
              <Frown className="w-10 h-10 text-red-400" />
            </div>
          )}
        </div>

        {/* Title */}
        <h2 className="font-display font-black text-2xl sm:text-3xl tracking-wide mb-1">
          {isDraw ? (
            <span className="text-amber-400">HÒA NHAU KỊCH TÍNH!</span>
          ) : playType === 'local_pass_play' ? (
            <span className={winnerPlayer?.symbol === 'X' ? 'text-neon-cyan' : 'text-neon-pink'}>
              {winnerPlayer?.name} CHIẾN THẮNG!
            </span>
          ) : isIWon ? (
            <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-pink-400 bg-clip-text text-transparent">
              CHIẾN THẮNG VANG DỘI! 🎉
            </span>
          ) : (
            <span className="text-red-400">BẠN ĐÃ THẤT BẠI! 💔</span>
          )}
        </h2>

        {/* Reason */}
        <p className="text-xs sm:text-sm text-slate-300 mb-6">
          {winState.reason || (isDraw ? 'Bàn cờ đã kín, không ai thắng!' : `Quân ${winState.winner} đã hoàn thành chiến thuật!`)}
        </p>

        {/* Score Board Comparison */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 mb-6">
          <div className="flex flex-col items-center">
            <span className="text-xs text-slate-400 truncate max-w-[100px]">{playerX.name} (X)</span>
            <span className="font-display font-black text-2xl text-cyan-400">{playerX.score}</span>
          </div>
          <div className="flex flex-col items-center border-l border-white/10">
            <span className="text-xs text-slate-400 truncate max-w-[100px]">{playerO.name} (O)</span>
            <span className="font-display font-black text-2xl text-pink-400">{playerO.score}</span>
          </div>
        </div>

        {/* Rematch Status Notice */}
        {playType === 'online_p2p' && rematchRequestedByOpponent && !rematchRequestedByMe && (
          <div className="mb-4 p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-500/50 text-cyan-300 text-xs font-semibold animate-pulse">
            Đối thủ đang mời bạn tái đấu ngay bây giờ!
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          {rematchRequestedByOpponent ? (
            <button
              onClick={() => {
                audioService.playClick();
                onAcceptRematch();
              }}
              className="btn-cyber btn-cyber-primary w-full py-3 text-sm"
            >
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>CHẤP NHẬN TÁI ĐẤU</span>
            </button>
          ) : (
            <button
              disabled={rematchRequestedByMe}
              onClick={() => {
                audioService.playClick();
                onRequestRematch();
              }}
              className="btn-cyber btn-cyber-primary w-full py-3 text-sm disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" />
              <span>
                {rematchRequestedByMe ? 'ĐÃ GỬI LỜI MỜI (ĐANG CHỜ...)' : 'CHƠI VÁN MỚI / TÁI ĐẤU'}
              </span>
            </button>
          )}

          <button
            onClick={() => {
              audioService.playClick();
              onLeave();
            }}
            className="btn-cyber btn-cyber-outline w-full py-2.5 text-xs text-slate-400 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            <span>RỜI PHÒNG VỀ SẢNH</span>
          </button>
        </div>
      </div>
    </div>
  );
};
