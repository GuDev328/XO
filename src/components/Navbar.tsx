import React, { useState } from 'react';
import { Volume2, VolumeX, Swords, Wifi, ArrowLeft, Share2, QrCode, Check } from 'lucide-react';
import { PlayType, GameMode } from '../types/game';
import { audioService } from '../services/audioService';

interface NavbarProps {
  playType: PlayType;
  gameMode: GameMode;
  roomCode?: string;
  latency: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onLeaveGame?: () => void;
  onOpenQR?: () => void;
  onShareLink?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  playType,
  gameMode,
  roomCode,
  latency,
  isMuted,
  onToggleMute,
  onLeaveGame,
  onOpenQR,
  onShareLink
}) => {
  const [copiedRecently, setCopiedRecently] = useState(false);

  const getModeLabel = (mode: GameMode) => {
    switch (mode) {
      case 'vanishing3x3': return '🔥 XO Vô Tận 3x3';
      case 'vanishing5x5': return '🔥 XO Vô Tận 5x5';
      case 'caro15x15': return '🌌 Caro 15x15';
      case 'caro10x10': return '🌌 Caro 10x10';
      case 'caro_vanishing': return '🔥 Caro Vô Tận 10x10';
      case 'powerup3x3': return '💥 Power-Up Battle';
      case 'classic3x3':
      default: return '⚡ Cổ Điển 3x3';
    }
  };

  const getLatencyColor = (ms: number) => {
    if (ms <= 60) return '#06d6a0'; // green
    if (ms <= 150) return '#ffb703'; // yellow
    return '#ff0077'; // red
  };

  const handleShareClick = () => {
    if (onShareLink) {
      onShareLink();
      setCopiedRecently(true);
      setTimeout(() => setCopiedRecently(false), 2000);
    }
  };

  return (
    <header className="w-full z-40 sticky top-0 px-4 py-3 border-b border-white/10 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Logo or Back Button */}
        <div className="flex items-center gap-3">
          {onLeaveGame && (
            <button
              onClick={() => {
                audioService.playClick();
                onLeaveGame();
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-semibold"
              title="Rời phòng / Về trang chủ"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Rời trận</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-pink-500 p-0.5 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Swords className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <h1 className="font-display font-black text-lg tracking-wider bg-gradient-to-r from-cyan-400 via-teal-300 to-pink-500 bg-clip-text text-transparent">
                CYBER XO
              </h1>
            </div>
          </div>
        </div>

        {/* Center: Mode & Room Code Badge */}
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/15 text-slate-200 shadow-sm hidden sm:inline-flex items-center gap-1.5">
            {getModeLabel(gameMode)}
          </span>

          {playType === 'online_p2p' && roomCode && (
            <div className="flex items-center gap-1.5 bg-cyan-950/60 border border-cyan-500/40 rounded-xl px-2.5 py-1 text-xs text-cyan-300">
              <span className="text-slate-400">Phòng:</span>
              <button
                onClick={handleShareClick}
                className="font-mono font-bold tracking-widest text-cyan-200 hover:text-white transition-colors cursor-pointer"
                title="Click để sao chép link mời"
              >
                {roomCode}
              </button>
              {onShareLink && (
                <button
                  onClick={handleShareClick}
                  className="p-1 hover:text-white hover:bg-cyan-500/20 rounded transition-colors"
                  title="Sao chép link mời"
                >
                  {copiedRecently ? (
                    <Check className="w-3.5 h-3.5 text-green-300" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              {onOpenQR && (
                <button
                  onClick={onOpenQR}
                  className="p-1 hover:text-white hover:bg-cyan-500/20 rounded transition-colors"
                  title="Xem mã QR phòng"
                >
                  <QrCode className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Ping & Sound Settings */}
        <div className="flex items-center gap-2.5">
          {playType === 'online_p2p' && (
            <div 
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/80 border border-white/10 text-xs font-mono"
              title={`Độ trễ P2P: ${latency}ms`}
            >
              <Wifi className="w-3.5 h-3.5" style={{ color: getLatencyColor(latency) }} />
              <span className="font-semibold" style={{ color: getLatencyColor(latency) }}>
                {latency > 0 ? `${latency}ms` : 'Kết nối...'}
              </span>
            </div>
          )}

          <button
            onClick={() => {
              onToggleMute();
              audioService.playClick();
            }}
            className={`p-2 rounded-xl border transition-all ${
              isMuted
                ? 'bg-red-950/40 border-red-500/30 text-red-400'
                : 'bg-slate-900/80 border-white/10 text-cyan-400 hover:border-cyan-500/50'
            }`}
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
