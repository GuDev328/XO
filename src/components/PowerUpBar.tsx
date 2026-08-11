import React from 'react';
import { PowerUpInventory, PowerUpType } from '../types/game';
import { Bomb, Snowflake, RefreshCw } from 'lucide-react';
import { audioService } from '../services/audioService';

interface PowerUpBarProps {
  inventory: PowerUpInventory;
  activePowerUp: PowerUpType | null;
  isMyTurn: boolean;
  onSelectPowerUp: (type: PowerUpType | null) => void;
  onUseInstantPowerUp: (type: PowerUpType) => void;
}

export const PowerUpBar: React.FC<PowerUpBarProps> = ({
  inventory,
  activePowerUp,
  isMyTurn,
  onSelectPowerUp,
  onUseInstantPowerUp
}) => {
  const handlePowerUpClick = (type: PowerUpType) => {
    if (!isMyTurn || inventory[type] <= 0) return;

    if (type === 'freeze') {
      audioService.playPowerUp('freeze');
      onUseInstantPowerUp('freeze');
    } else {
      audioService.playClick();
      if (activePowerUp === type) {
        onSelectPowerUp(null); // toggle off
      } else {
        onSelectPowerUp(type);
      }
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-3 rounded-2xl glass-panel border border-amber-500/30 bg-slate-950/80 shadow-lg shadow-amber-500/10">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-display font-bold text-amber-400 flex items-center gap-1.5">
          <span>⚡</span> KỸ NĂNG ĐẶC BIỆT
        </span>
        <span className="text-[11px] text-slate-400">
          {activePowerUp
            ? `Đã chọn: ${activePowerUp.toUpperCase()} (chọn ô trên bàn cờ)`
            : isMyTurn
            ? 'Bấm kỹ năng để kích hoạt'
            : 'Đợi đến lượt của bạn'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {/* Bomb */}
        <button
          disabled={!isMyTurn || inventory.bomb <= 0}
          onClick={() => handlePowerUpClick('bomb')}
          className={`flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all ${
            activePowerUp === 'bomb'
              ? 'bg-red-500 text-white border-red-400 ring-2 ring-red-400 scale-105 shadow-lg shadow-red-500/40'
              : inventory.bomb > 0 && isMyTurn
              ? 'bg-red-950/40 border-red-500/40 text-red-300 hover:bg-red-900/50 hover:border-red-400'
              : 'bg-slate-900/50 border-white/5 text-slate-600 cursor-not-allowed opacity-50'
          }`}
        >
          <Bomb className="w-4 h-4 text-red-400" />
          <span>BOM ({inventory.bomb})</span>
        </button>

        {/* Freeze */}
        <button
          disabled={!isMyTurn || inventory.freeze <= 0}
          onClick={() => handlePowerUpClick('freeze')}
          className={`flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all ${
            inventory.freeze > 0 && isMyTurn
              ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/50 hover:border-cyan-400 active:scale-95'
              : 'bg-slate-900/50 border-white/5 text-slate-600 cursor-not-allowed opacity-50'
          }`}
          title="Đóng băng đối thủ, giành thêm 1 lượt đi"
        >
          <Snowflake className="w-4 h-4 text-cyan-400" />
          <span>BĂNG ({inventory.freeze})</span>
        </button>

        {/* Swap */}
        <button
          disabled={!isMyTurn || inventory.swap <= 0}
          onClick={() => handlePowerUpClick('swap')}
          className={`flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all ${
            activePowerUp === 'swap'
              ? 'bg-purple-500 text-white border-purple-400 ring-2 ring-purple-400 scale-105 shadow-lg shadow-purple-500/40'
              : inventory.swap > 0 && isMyTurn
              ? 'bg-purple-950/40 border-purple-500/40 text-purple-300 hover:bg-purple-900/50 hover:border-purple-400'
              : 'bg-slate-900/50 border-white/5 text-slate-600 cursor-not-allowed opacity-50'
          }`}
          title="Đổi 1 quân của đối thủ thành quân của bạn"
        >
          <RefreshCw className="w-4 h-4 text-purple-400" />
          <span>TRÁO ({inventory.swap})</span>
        </button>
      </div>
    </div>
  );
};
