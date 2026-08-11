import React, { useState, useEffect } from 'react';
import {
  Swords,
  Users,
  Bot,
  Zap,
  Flame,
  Grid3X3,
  Bomb,
  Sparkles,
  Play,
  Share2,
  Clock,
  HelpCircle,
  ChevronRight,
  ShieldAlert,
  Dices,
  Info,
  CheckCircle2
} from 'lucide-react';
import { PlayType, GameMode, AIDifficulty, GameSettings } from '../types/game';
import { audioService } from '../services/audioService';

interface LobbyProps {
  playerName: string;
  playerAvatar: string;
  onUpdatePlayer: (name: string, avatar: string) => void;
  onStartGame: (
    playType: PlayType,
    settings: GameSettings,
    roomCode?: string,
    aiDifficulty?: AIDifficulty
  ) => void;
  initialRoomCode?: string;
  initialMode?: GameMode;
  initialTimer?: number;
  isConnecting: boolean;
  errorMessage?: string;
}

const AVATARS = ['⚡', '🌸', '🤖', '🐉', '🐱', '🦊', '👑', '💀', '🔥', '🚀'];

const GAME_MODES: {
  id: GameMode;
  name: string;
  tag: string;
  icon: React.ReactNode;
  desc: string;
  color: string;
}[] = [
  {
    id: 'vanishing3x3',
    name: 'Vanishing XO 3x3 (Vô Tận)',
    tag: '🔥 3x3 VÔ TẬN',
    icon: <Flame className="w-5 h-5 text-amber-400" />,
    desc: 'Bàn 3x3, tối đa 3 quân/người. Đánh quân thứ 4 thì quân #1 biến mất. Không bao giờ hòa!',
    color: 'border-amber-500 bg-amber-950/40 text-amber-300 ring-2 ring-amber-500/50'
  },
  {
    id: 'vanishing5x5',
    name: 'Vanishing XO 5x5 (Vô Tận Mở Rộng)',
    tag: '🔥 5x5 VÔ TẬN',
    icon: <Flame className="w-5 h-5 text-orange-400" />,
    desc: 'Bàn 5x5 rộng lớn, tối đa 4 quân/người, ăn 4 quân thẳng hàng. Cân não xoay vòng quân!',
    color: 'border-orange-500 bg-orange-950/40 text-orange-300 ring-2 ring-orange-500/50'
  },
  {
    id: 'caro15x15',
    name: 'Caro Gomoku 15x15',
    tag: '🌌 15x15 THI ĐẤU',
    icon: <Swords className="w-5 h-5 text-emerald-400" />,
    desc: 'Bàn cờ lớn 15x15, ăn 5 quân liên tiếp. Đỉnh cao đấu trí Caro chuẩn quốc tế!',
    color: 'border-emerald-500 bg-emerald-950/40 text-emerald-300 ring-2 ring-emerald-500/50'
  },
  {
    id: 'caro10x10',
    name: 'Caro Thu Gọn 10x10',
    tag: '🌌 10x10 NHANH',
    icon: <Zap className="w-5 h-5 text-blue-400" />,
    desc: 'Bàn cờ 10x10 thu gọn, đánh nhanh, ăn 5 quân liên tiếp.',
    color: 'border-blue-500 bg-blue-950/40 text-blue-300 ring-2 ring-blue-500/50'
  },
  {
    id: 'caro_vanishing',
    name: 'Caro Vô Tận 10x10',
    tag: '🔥 CARO VÔ TẬN',
    icon: <Flame className="w-5 h-5 text-red-400" />,
    desc: 'Bàn 10x10, mỗi bên tối đa 6 quân. Đánh quân thứ 7 thì quân #1 tự xóa. Không lo kín bàn!',
    color: 'border-red-500 bg-red-950/40 text-red-300 ring-2 ring-red-500/50'
  },
  {
    id: 'powerup3x3',
    name: 'Power-Up Battle 3x3',
    tag: '💥 KỸ NĂNG',
    icon: <Bomb className="w-5 h-5 text-purple-400" />,
    desc: 'Trang bị 3 chiêu: Bom hủy ô cờ, Đóng băng lượt đối thủ, Tráo quân cờ!',
    color: 'border-purple-500 bg-purple-950/40 text-purple-300 ring-2 ring-purple-500/50'
  },
  {
    id: 'classic3x3',
    name: 'Classic 3x3',
    tag: '⚡ CỔ ĐIỂN',
    icon: <Grid3X3 className="w-5 h-5 text-cyan-400" />,
    desc: 'Luật XO truyền thống, 3 ô thẳng hàng là thắng. Ván cờ chớp nhoáng!',
    color: 'border-cyan-500 bg-cyan-950/40 text-cyan-300 ring-2 ring-cyan-500/50'
  }
];

export const Lobby: React.FC<LobbyProps> = ({
  playerName,
  playerAvatar,
  onUpdatePlayer,
  onStartGame,
  initialRoomCode,
  initialMode,
  initialTimer,
  isConnecting,
  errorMessage
}) => {
  const [playType, setPlayType] = useState<PlayType>('online_p2p');
  const [selectedMode, setSelectedMode] = useState<GameMode>(initialMode || 'vanishing3x3');
  const [timerSeconds, setTimerSeconds] = useState<number>(initialTimer !== undefined ? initialTimer : 10);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('hard_unbeatable');

  const [createRoomCode, setCreateRoomCode] = useState<string>(() =>
    Math.floor(10000 + Math.random() * 90000).toString()
  );
  const [joinRoomCode, setJoinRoomCode] = useState<string>(initialRoomCode || '');
  const [showGuide, setShowGuide] = useState<boolean>(false);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinRoomCode(initialRoomCode);
      setPlayType('online_p2p');
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (initialMode) {
      setSelectedMode(initialMode);
    }
  }, [initialMode]);

  const generateNewRoomCode = () => {
    audioService.playClick();
    const code = Math.floor(10000 + Math.random() * 90000).toString();
    setCreateRoomCode(code);
  };

  const handleHostCreateRoom = () => {
    audioService.playClick();
    const code = createRoomCode.trim() || Math.floor(10000 + Math.random() * 90000).toString();
    onStartGame('online_p2p', { mode: selectedMode, timerSeconds, firstMove: 'X' }, code);
  };

  const handleGuestJoinRoom = () => {
    if (!joinRoomCode.trim()) return;
    audioService.playClick();
    onStartGame('online_p2p', { mode: selectedMode, timerSeconds, firstMove: 'X' }, joinRoomCode.trim());
  };

  const handleStartSoloOrPassPlay = () => {
    audioService.playClick();
    onStartGame(
      playType,
      { mode: selectedMode, timerSeconds, firstMove: 'X' },
      undefined,
      aiDifficulty
    );
  };

  const getActiveModeObj = () => GAME_MODES.find(m => m.id === selectedMode) || GAME_MODES[0];

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6 flex flex-col items-center">
      {/* Hero Header Banner */}
      <div className="w-full text-center relative p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/30 bg-gradient-to-b from-cyan-950/40 via-slate-900/90 to-slate-950/90 shadow-2xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold mb-3">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>WebRTC P2P Realtime • Không Cần Backend Server • Độ Trễ 0ms</span>
        </div>

        <h1 className="font-display font-black text-3xl sm:text-5xl tracking-wider bg-gradient-to-r from-cyan-400 via-teal-300 to-pink-500 bg-clip-text text-transparent mb-2">
          CYBER XO ARENA
        </h1>

        <p className="text-slate-300 text-xs sm:text-sm max-w-xl mx-auto">
          Tạo phòng đấu cờ 2 người chơi qua mã phòng siêu tốc, tích hợp luật XO Vô Tận, Caro 15x15 và kỹ năng đặc biệt!
        </p>
      </div>

      {/* Error Alert if any */}
      {errorMessage && (
        <div className="w-full p-4 rounded-2xl bg-red-950/80 border border-red-500/60 text-red-200 text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-lg">
          <ShieldAlert className="w-5 h-5 text-red-400 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Player Profile Bar */}
      <div className="w-full p-4 sm:p-5 rounded-3xl glass-panel border border-white/10 bg-slate-900/70">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
            <span className="text-xs font-display font-bold text-slate-400 uppercase mr-1 whitespace-nowrap">
              Avatar:
            </span>
            {AVATARS.map((av) => (
              <button
                key={av}
                onClick={() => {
                  audioService.playClick();
                  onUpdatePlayer(playerName, av);
                }}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center text-lg sm:text-xl transition-all ${
                  playerAvatar === av
                    ? 'bg-cyan-500/30 border-2 border-cyan-400 scale-110 shadow-lg shadow-cyan-500/30'
                    : 'bg-white/5 border border-white/10 hover:bg-white/10'
                }`}
              >
                {av}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-64">
            <input
              type="text"
              maxLength={18}
              placeholder="Tên của bạn..."
              value={playerName}
              onChange={(e) => onUpdatePlayer(e.target.value, playerAvatar)}
              className="w-full px-4 py-2 bg-slate-950/90 border border-white/15 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-cyan-400 text-center sm:text-left"
            />
          </div>
        </div>
      </div>

      {/* Main Play Type Tabs */}
      <div className="w-full grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-950/80 border border-white/10">
        <button
          onClick={() => {
            audioService.playClick();
            setPlayType('online_p2p');
          }}
          className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl font-display font-bold text-xs sm:text-sm transition-all ${
            playType === 'online_p2p'
              ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/30 font-black'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>PHÒNG ONLINE (P2P)</span>
        </button>

        <button
          onClick={() => {
            audioService.playClick();
            setPlayType('ai');
          }}
          className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl font-display font-bold text-xs sm:text-sm transition-all ${
            playType === 'ai'
              ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-lg shadow-purple-500/30 font-black'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>ĐẤU VỚI MÁY (AI)</span>
        </button>

        <button
          onClick={() => {
            audioService.playClick();
            setPlayType('local_pass_play');
          }}
          className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl font-display font-bold text-xs sm:text-sm transition-all ${
            playType === 'local_pass_play'
              ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30 font-black'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>CHƠI CÙNG MÁY</span>
        </button>
      </div>

      {/* Active Selection Banner Alert */}
      <div className="w-full p-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/40 flex items-center justify-between px-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-semibold">Chế độ đang chọn:</span>
          <span className="font-display font-black text-cyan-300 text-sm flex items-center gap-1.5">
            {getActiveModeObj().icon}
            {getActiveModeObj().name}
          </span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-white/10 font-mono font-bold text-slate-300">
          ⏱️ {timerSeconds > 0 ? `${timerSeconds}s/lượt` : 'Vô hạn'}
        </span>
      </div>

      {/* ONLINE P2P ROOM SECTION */}
      {playType === 'online_p2p' && (
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CREATE ROOM CARD (HOST) */}
          <div className="lg:col-span-7 p-6 rounded-3xl glass-panel border border-cyan-500/40 bg-slate-900/80 shadow-2xl flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-display font-black text-sm">
                    1
                  </div>
                  <h3 className="font-display font-black text-base text-cyan-300 uppercase tracking-wide">
                    TẠO PHÒNG MỚI (CHỦ PHÒNG)
                  </h3>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-bold">
                  Host
                </span>
              </div>

              {/* Step 1: Select Game Mode */}
              <div className="space-y-2 mb-4">
                <label className="text-xs font-display font-bold text-slate-300 uppercase flex items-center justify-between">
                  <span>🎮 Chọn Chế Độ Chơi:</span>
                  <button
                    onClick={() => setShowGuide(!showGuide)}
                    className="text-cyan-400 hover:underline flex items-center gap-1 font-semibold normal-case text-[11px]"
                  >
                    <HelpCircle className="w-3 h-3" />
                    <span>{showGuide ? 'Ẩn luật' : 'Xem luật'}</span>
                  </button>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GAME_MODES.map((mode) => {
                    const isSelected = selectedMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          audioService.playClick();
                          setSelectedMode(mode.id);
                        }}
                        className={`p-3 rounded-2xl text-left border transition-all relative ${
                          isSelected
                            ? mode.color
                            : 'border-white/10 bg-slate-950/50 hover:bg-slate-950/80'
                        }`}
                      >
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-cyan-400 absolute top-2.5 right-2.5" />
                        )}
                        <div className="flex items-center justify-between mb-1 pr-5">
                          <div className="flex items-center gap-1.5">
                            {mode.icon}
                            <span className="font-display font-bold text-xs text-white">
                              {mode.name}
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                          {mode.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Select Timer */}
              <div className="space-y-2 mb-4">
                <label className="text-xs font-display font-bold text-slate-300 uppercase flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Thời Gian Mỗi Lượt:</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { sec: 5, label: '5s Blitz' },
                    { sec: 10, label: '10s Nhanh' },
                    { sec: 15, label: '15s Tiêu chuẩn' },
                    { sec: 0, label: 'Vô Hạn' }
                  ].map((t) => (
                    <button
                      key={t.sec}
                      type="button"
                      onClick={() => {
                        audioService.playClick();
                        setTimerSeconds(t.sec);
                      }}
                      className={`py-2 rounded-xl text-xs font-bold transition-all ${
                        timerSeconds === t.sec
                          ? 'bg-cyan-500 text-slate-950 font-black shadow-md shadow-cyan-500/30'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3: Room Code Customization */}
              <div className="space-y-2">
                <label className="text-xs font-display font-bold text-slate-300 uppercase">
                  Mã Phòng Của Bạn:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={10}
                    value={createRoomCode}
                    onChange={(e) => setCreateRoomCode(e.target.value.toUpperCase())}
                    className="flex-1 px-4 py-2.5 bg-slate-950 border border-cyan-500/40 rounded-xl text-base font-mono font-black text-cyan-300 tracking-widest focus:outline-none focus:border-cyan-400 text-center uppercase"
                  />
                  <button
                    type="button"
                    onClick={generateNewRoomCode}
                    className="px-3 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-slate-300 flex items-center gap-1"
                    title="Đổi mã ngẫu nhiên"
                  >
                    <Dices className="w-4 h-4 text-cyan-400" />
                    <span>Đổi mã</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Create Room Button */}
            <button
              disabled={isConnecting}
              onClick={handleHostCreateRoom}
              className="btn-cyber btn-cyber-primary w-full py-3.5 text-sm sm:text-base flex items-center justify-center gap-2"
            >
              <Play className="w-5 h-5" />
              <span>{isConnecting ? 'ĐANG KHỞI TẠO PHÒNG...' : 'TẠO PHÒNG & LẤY LINK MỜI'}</span>
            </button>
          </div>

          {/* JOIN ROOM CARD (GUEST) */}
          <div className="lg:col-span-5 p-6 rounded-3xl glass-panel border border-pink-500/40 bg-slate-900/80 shadow-2xl flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-pink-500/20 text-pink-400 flex items-center justify-center font-display font-black text-sm">
                    2
                  </div>
                  <h3 className="font-display font-black text-base text-pink-300 uppercase tracking-wide">
                    VÀO PHÒNG CÓ SẴN (GUEST)
                  </h3>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/30 font-bold">
                  Guest
                </span>
              </div>

              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                Nhập mã phòng 5 ký tự do bạn bè của bạn tạo để vào thi đấu trực tiếp ngay lập tức!
              </p>

              <div className="space-y-3">
                <label className="text-xs font-display font-bold text-slate-300 uppercase">
                  Nhập Mã Phòng:
                </label>
                <input
                  type="text"
                  maxLength={100}
                  placeholder="VD: 89412 hoặc dán link mời..."
                  value={joinRoomCode}
                  onChange={(e) => {
                    const val = e.target.value.trim();
                    if (val.includes('room=')) {
                      try {
                        const url = new URL(val);
                        const r = url.searchParams.get('room');
                        if (r) {
                          setJoinRoomCode(r.toUpperCase());
                          return;
                        }
                      } catch {
                        const match = val.match(/room=([A-Za-z0-9]+)/i);
                        if (match && match[1]) {
                          setJoinRoomCode(match[1].toUpperCase());
                          return;
                        }
                      }
                    }
                    setJoinRoomCode(val.toUpperCase());
                  }}
                  className="w-full px-4 py-3 bg-slate-950 border border-pink-500/40 rounded-xl text-lg font-mono font-black text-pink-300 tracking-widest focus:outline-none focus:border-pink-400 text-center uppercase placeholder:text-slate-600 placeholder:text-xs placeholder:font-normal"
                />
              </div>

              <div className="mt-4 p-3 rounded-2xl bg-pink-950/20 border border-pink-500/20 text-[11px] text-pink-300 flex items-center gap-2">
                <Info className="w-4 h-4 flex-shrink-0" />
                <span>Chế độ chơi và thời gian sẽ được tự động đồng bộ theo cài đặt của Chủ phòng.</span>
              </div>
            </div>

            {/* Join Room Button */}
            <button
              disabled={isConnecting || !joinRoomCode.trim()}
              onClick={handleGuestJoinRoom}
              className="btn-cyber btn-cyber-pink w-full py-3.5 text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ChevronRight className="w-5 h-5" />
              <span>{isConnecting ? 'ĐANG KẾT NỐI VÀO PHÒNG...' : 'VÀO PHÒNG CHIẾN NGAY'}</span>
            </button>
          </div>
        </div>
      )}

      {/* SOLO VS AI OR LOCAL PASS & PLAY SECTION */}
      {playType !== 'online_p2p' && (
        <div className="w-full p-6 sm:p-8 rounded-3xl glass-panel border border-purple-500/40 bg-slate-900/80 shadow-2xl space-y-6">
          {/* Select Mode */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-display font-bold text-slate-300 uppercase flex items-center gap-1.5">
                <span>🎮</span> 1. Chọn chế độ chơi sáng tạo:
              </h3>
              <button
                onClick={() => setShowGuide(!showGuide)}
                className="text-xs text-cyan-400 hover:underline flex items-center gap-1 font-semibold"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showGuide ? 'Ẩn luật' : 'Xem luật'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {GAME_MODES.map((mode) => {
                const isSelected = selectedMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => {
                      audioService.playClick();
                      setSelectedMode(mode.id);
                    }}
                    className={`p-4 rounded-2xl text-left border transition-all relative ${
                      isSelected
                        ? mode.color
                        : 'border-white/10 bg-slate-950/50 hover:bg-slate-950/80'
                    }`}
                  >
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-purple-400 absolute top-3 right-3" />
                    )}
                    <div className="flex items-center justify-between mb-2 pr-5">
                      <div className="flex items-center gap-2">
                        {mode.icon}
                        <span className="font-display font-bold text-sm text-white">
                          {mode.name}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{mode.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Settings Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
            {/* Timer Selection */}
            <div>
              <label className="text-xs font-display font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>Thời gian mỗi lượt:</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { sec: 5, label: '5s Blitz' },
                  { sec: 10, label: '10s Nhanh' },
                  { sec: 15, label: '15s Chuẩn' },
                  { sec: 0, label: 'Vô Hạn' }
                ].map((t) => (
                  <button
                    key={t.sec}
                    onClick={() => {
                      audioService.playClick();
                      setTimerSeconds(t.sec);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${
                      timerSeconds === t.sec
                        ? 'bg-purple-500 text-white font-black shadow-md shadow-purple-500/30'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Difficulty */}
            {playType === 'ai' && (
              <div>
                <label className="text-xs font-display font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Bot className="w-4 h-4 text-purple-400" />
                  <span>Độ khó AI:</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'easy', label: 'Dễ' },
                    { id: 'medium', label: 'Vừa' },
                    { id: 'hard_unbeatable', label: 'Bất Bại 🧠' }
                  ].map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        audioService.playClick();
                        setAiDifficulty(d.id as AIDifficulty);
                      }}
                      className={`py-2 rounded-xl text-xs font-bold transition-all ${
                        aiDifficulty === d.id
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black shadow-md shadow-purple-500/30'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Start button */}
          <button
            onClick={handleStartSoloOrPassPlay}
            className="btn-cyber btn-cyber-primary w-full py-4 text-base flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5" />
            <span>BẮT ĐẦU VÁN ĐẤU NGAY</span>
          </button>
        </div>
      )}

      {/* Game Rules Accordion */}
      {showGuide && (
        <div className="w-full p-6 rounded-3xl glass-panel border border-cyan-500/30 bg-slate-950/90 space-y-3 animate-in fade-in text-xs text-slate-300">
          <h3 className="font-display font-bold text-cyan-300 text-sm">
            📖 HƯỚNG DẪN CHI TIẾT CÁC CHẾ ĐỘ SÁNG TẠO:
          </h3>
          <div className="space-y-3 pt-2">
            <div className="p-3 rounded-2xl bg-amber-950/20 border border-amber-500/30">
              <strong className="text-amber-400 block mb-1 text-sm">🔥 1. Vanishing XO (XO Vô Tận)</strong>
              <p className="text-slate-300 leading-relaxed">
                Mỗi người chơi chỉ được phép có tối đa 3 quân cờ trên bàn cờ cùng lúc. Khi bạn đánh quân thứ 4, quân thứ 1 (quân cũ nhất của bạn) sẽ mờ dần và tự động biến mất! Quân cờ sẽ có số thứ tự #1, #2, #3 để bạn dễ ghi nhớ. <em>Đặc điểm: Không bao giờ bị hòa cờ, bắt buộc phải tính toán xoay vòng quân liên tục!</em>
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-purple-950/20 border border-purple-500/30">
              <strong className="text-purple-400 block mb-1 text-sm">💥 2. Power-Up Battle (Đại Chiến Kỹ Năng)</strong>
              <p className="text-slate-300 leading-relaxed mb-2">
                Mỗi người chơi được cấp 3 kỹ năng đặc biệt có thể dùng bất cứ lúc nào trong lượt của mình:
              </p>
              <ul className="list-disc list-inside space-y-1 pl-2 text-slate-300">
                <li><strong className="text-red-400">💣 Bom:</strong> Click kích hoạt rồi chọn 1 ô cờ bất kỳ trên bàn để phá hủy hoàn toàn.</li>
                <li><strong className="text-cyan-400">❄️ Đóng Băng:</strong> Đóng băng lượt tiếp theo của đối thủ, bạn được đánh tiếp 2 lần liên tiếp.</li>
                <li><strong className="text-purple-400">🔄 Tráo Quân:</strong> Click kích hoạt rồi chọn 1 quân cờ của đối thủ để biến nó thành quân của mình!</li>
              </ul>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-950/20 border border-emerald-500/30">
              <strong className="text-emerald-400 block mb-1 text-sm">🌌 3. Caro Gomoku (15x15 & 10x10)</strong>
              <p className="text-slate-300 leading-relaxed">
                Người đầu tiên đạt đủ 5 quân cờ thẳng hàng (ngang, dọc, chéo) sẽ giành chiến thắng chung cuộc.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
