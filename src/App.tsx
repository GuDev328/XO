import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  GameMode,
  PlayType,
  PlayerSymbol,
  CellPosition,
  VanishingPiece,
  PlayerInfo,
  GameSettings,
  FloatingEmoji,
  ChatMessage,
  WinState,
  PowerUpType,
  AIDifficulty,
  NetworkMessage
} from './types/game';
import { peerService } from './services/peerService';
import { audioService } from './services/audioService';
import { aiService } from './services/aiService';

import { Navbar } from './components/Navbar';
import { Lobby } from './components/Lobby';
import { PlayerCard } from './components/PlayerCard';
import { Board3x3 } from './components/Board3x3';
import { BoardCaro } from './components/BoardCaro';
import { PowerUpBar } from './components/PowerUpBar';
import { EmojiPicker } from './components/EmojiPicker';
import { ChatDrawer } from './components/ChatDrawer';
import { VictoryModal } from './components/VictoryModal';
import { QRCodeModal } from './components/QRCodeModal';

import { Share2, QrCode, Flag, RefreshCw, Copy, Check } from 'lucide-react';
import { copyToClipboard, getInviteUrl, shareInvite, canNativeShare } from './utils/clipboard';

const INITIAL_POWER_UPS = { bomb: 1, freeze: 1, swap: 1 };

export function App() {
  // Game Setup State
  const [gameStatus, setGameStatus] = useState<'lobby' | 'waiting_opponent' | 'playing' | 'ended'>('lobby');
  const [playType, setPlayType] = useState<PlayType>('online_p2p');
  const [settings, setSettings] = useState<GameSettings>({
    mode: 'vanishing3x3',
    timerSeconds: 10,
    firstMove: 'X'
  });
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('hard_unbeatable');

  // Player Profiles
  const [playerName, setPlayerName] = useState<string>(() => localStorage.getItem('xo_player_name') || 'Chiến Binh');
  const [playerAvatar, setPlayerAvatar] = useState<string>(() => localStorage.getItem('xo_player_avatar') || '⚡');

  const [playerX, setPlayerX] = useState<PlayerInfo>({
    id: 'p1',
    name: 'Chủ phòng',
    symbol: 'X',
    avatar: '⚡',
    score: 0,
    isReady: true,
    powerUps: { ...INITIAL_POWER_UPS },
    frozenTurns: 0
  });

  const [playerO, setPlayerO] = useState<PlayerInfo>({
    id: 'p2',
    name: 'Người chơi 2',
    symbol: 'O',
    avatar: '🌸',
    score: 0,
    isReady: true,
    powerUps: { ...INITIAL_POWER_UPS },
    frozenTurns: 0
  });

  const [mySymbol, setMySymbol] = useState<PlayerSymbol>('X');

  // Board & Match State
  const [board, setBoard] = useState<(PlayerSymbol | null)[][]>([]);
  const [currentTurn, setCurrentTurn] = useState<PlayerSymbol>('X');
  const [vanishingPieces, setVanishingPieces] = useState<VanishingPiece[]>([]);
  const [lastMove, setLastMove] = useState<CellPosition | null>(null);
  const [activePowerUp, setActivePowerUp] = useState<PowerUpType | null>(null);
  const [winState, setWinState] = useState<WinState | null>(null);

  // Timer
  const [timeLeft, setTimeLeft] = useState<number>(10);

  // Networking & Social
  const [roomCode, setRoomCode] = useState<string>('');
  const [latency, setLatency] = useState<number>(0);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [rematchRequestedByMe, setRematchRequestedByMe] = useState(false);
  const [rematchRequestedByOpponent, setRematchRequestedByOpponent] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);

  // Synchronized REFS to completely avoid stale closures in P2P event callbacks
  const boardRef = useRef<(PlayerSymbol | null)[][]>([]);
  const currentTurnRef = useRef<PlayerSymbol>('X');
  const vanishingPiecesRef = useRef<VanishingPiece[]>([]);
  const settingsRef = useRef<GameSettings>(settings);
  const mySymbolRef = useRef<PlayerSymbol>('X');
  const playTypeRef = useRef<PlayType>('online_p2p');
  const gameStatusRef = useRef<'lobby' | 'waiting_opponent' | 'playing' | 'ended'>('lobby');
  const winStateRef = useRef<WinState | null>(null);
  const playerXRef = useRef<PlayerInfo>(playerX);
  const playerORef = useRef<PlayerInfo>(playerO);
  const timerRef = useRef<number | null>(null);

  // Keep refs in sync with state
  useEffect(() => { boardRef.current = board; }, [board]);
  useEffect(() => { currentTurnRef.current = currentTurn; }, [currentTurn]);
  useEffect(() => { vanishingPiecesRef.current = vanishingPieces; }, [vanishingPieces]);
  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { mySymbolRef.current = mySymbol; }, [mySymbol]);
  useEffect(() => { playTypeRef.current = playType; }, [playType]);
  useEffect(() => { gameStatusRef.current = gameStatus; }, [gameStatus]);
  useEffect(() => { winStateRef.current = winState; }, [winState]);
  useEffect(() => { playerXRef.current = playerX; }, [playerX]);
  useEffect(() => { playerORef.current = playerO; }, [playerO]);

  // Check URL query for room code, mode, timer on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    const modeParam = params.get('mode') as GameMode | null;
    const timerParam = params.get('timer');

    if (roomParam) {
      setRoomCode(roomParam.toUpperCase());
    }
    const VALID_MODES: GameMode[] = [
      'classic3x3',
      'vanishing3x3',
      'vanishing5x5',
      'caro10x10',
      'caro15x15',
      'caro_vanishing',
      'powerup3x3'
    ];
    if (modeParam && VALID_MODES.includes(modeParam)) {
      const parsedTimer = timerParam ? parseInt(timerParam, 10) : 10;
      setSettings({
        mode: modeParam,
        timerSeconds: isNaN(parsedTimer) ? 10 : parsedTimer,
        firstMove: 'X'
      });
      settingsRef.current = {
        mode: modeParam,
        timerSeconds: isNaN(parsedTimer) ? 10 : parsedTimer,
        firstMove: 'X'
      };
    }
  }, []);

  const saveProfile = (name: string, avatar: string) => {
    setPlayerName(name);
    setPlayerAvatar(avatar);
    localStorage.setItem('xo_player_name', name);
    localStorage.setItem('xo_player_avatar', avatar);
  };

  const getBoardSize = (mode: GameMode): number => {
    if (mode === 'caro15x15') return 15;
    if (mode === 'caro10x10' || mode === 'caro_vanishing') return 10;
    if (mode === 'vanishing5x5') return 5;
    return 3;
  };

  const getMaxPieces = (mode: GameMode): number => {
    if (mode === 'vanishing3x3') return 3;
    if (mode === 'vanishing5x5') return 4;
    if (mode === 'caro_vanishing') return 6;
    return 999;
  };

  const getWinCount = (mode: GameMode): number => {
    if (mode === 'caro15x15' || mode === 'caro10x10' || mode === 'caro_vanishing') return 5;
    if (mode === 'vanishing5x5') return 4;
    return 3;
  };

  const createEmptyBoard = (size: number): (PlayerSymbol | null)[][] => {
    return Array.from({ length: size }, () => Array(size).fill(null));
  };

  // Floating Emoji Spawner
  const triggerFloatingEmoji = (emoji: string, sender: string) => {
    audioService.playEmoji();
    const newEmoji: FloatingEmoji = {
      id: Math.random().toString(),
      emoji,
      sender,
      x: 10 + Math.random() * 80
    };
    setFloatingEmojis(prev => [...prev, newEmoji]);
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== newEmoji.id));
    }, 3200);
  };

  const handleSendEmoji = (emoji: string) => {
    triggerFloatingEmoji(emoji, playerName);
    if (playTypeRef.current === 'online_p2p') {
      peerService.send({
        type: 'EMOJI_REACTION',
        payload: { emoji, sender: playerName }
      });
    }
  };

  const handleSendMessage = (text: string) => {
    const chat: ChatMessage = {
      id: Math.random().toString(),
      senderName: playerName,
      senderSymbol: mySymbolRef.current,
      text,
      timestamp: Date.now()
    };
    setChatMessages(prev => [...prev, chat]);
    if (playTypeRef.current === 'online_p2p') {
      peerService.send({
        type: 'CHAT_MESSAGE',
        payload: chat
      });
    }
  };

  // Check Win logic using matrix across all board sizes
  const checkWinner = (
    currentBoard: (PlayerSymbol | null)[][],
    mode: GameMode,
    r: number,
    c: number,
    player: PlayerSymbol
  ): { winner: PlayerSymbol | 'draw' | null; winningLine: CellPosition[] | null } => {
    const size = currentBoard.length;
    const winTarget = getWinCount(mode);

    const directions = [
      [0, 1],  // horizontal
      [1, 0],  // vertical
      [1, 1],  // diagonal \
      [1, -1]  // diagonal /
    ];

    for (const [dr, dc] of directions) {
      let line: CellPosition[] = [{ row: r, col: c }];

      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < size && nc >= 0 && nc < size && currentBoard[nr][nc] === player) {
        line.push({ row: nr, col: nc });
        nr += dr;
        nc += dc;
      }

      nr = r - dr;
      nc = c - dc;
      while (nr >= 0 && nr < size && nc >= 0 && nc < size && currentBoard[nr][nc] === player) {
        line.push({ row: nr, col: nc });
        nr -= dr;
        nc -= dc;
      }

      if (line.length >= winTarget) {
        return { winner: player, winningLine: line };
      }
    }

    if (!mode.includes('vanishing')) {
      const isFull = currentBoard.every(row => row.every(cell => cell !== null));
      if (isFull) return { winner: 'draw', winningLine: null };
    }

    return { winner: null, winningLine: null };
  };

  // Move Execution Engine - Always reads latest refs!
  const executeMove = (
    row: number,
    col: number,
    player: PlayerSymbol,
    isLocalAction: boolean
  ) => {
    audioService.playMove(player);

    const currentBoardState = boardRef.current;
    const currentMode = settingsRef.current.mode;
    const maxPieces = getMaxPieces(currentMode);

    const newBoard = currentBoardState.map(r => [...r]);
    newBoard[row][col] = player;

    let newVanishing = [...vanishingPiecesRef.current];

    if (maxPieces < 999) {
      const playerPieces = newVanishing.filter(p => p.player === player);

      if (playerPieces.length >= maxPieces) {
        const oldest = playerPieces.find(p => p.order === 1);
        if (oldest) {
          newBoard[oldest.row][oldest.col] = null;
          audioService.playVanishingSound();
          newVanishing = newVanishing.filter(p => p.id !== oldest.id);

          newVanishing = newVanishing.map(p => {
            if (p.player === player) {
              return { ...p, order: p.order - 1 };
            }
            return p;
          });
        }
      }

      const currentCount = newVanishing.filter(p => p.player === player).length;
      newVanishing.push({
        row,
        col,
        player,
        id: Math.random().toString(),
        order: currentCount + 1
      });
    }

    // Update Refs immediately
    boardRef.current = newBoard;
    vanishingPiecesRef.current = newVanishing;

    // Update React States
    setBoard(newBoard);
    setVanishingPieces(newVanishing);
    setLastMove({ row, col });

    // Send P2P network message if local move
    if (isLocalAction && playTypeRef.current === 'online_p2p') {
      peerService.send({
        type: 'MOVE',
        payload: { row, col, player }
      });
    }

    // Check Win
    const result = checkWinner(newBoard, currentMode, row, col, player);
    if (result.winner) {
      handleGameEnd(
        result.winner,
        result.winningLine,
        result.winner === 'draw'
          ? 'Bàn cờ đã đầy!'
          : `Chiến thắng bằng chuỗi ${getWinCount(currentMode)} quân liên tiếp!`
      );
      return;
    }

    // Turn transition & Freeze handling
    const nextPlayer: PlayerSymbol = player === 'X' ? 'O' : 'X';
    const nextPlayerInfo = nextPlayer === 'X' ? playerXRef.current : playerORef.current;

    if (nextPlayerInfo.frozenTurns > 0) {
      if (nextPlayer === 'X') {
        setPlayerX(prev => ({ ...prev, frozenTurns: prev.frozenTurns - 1 }));
      } else {
        setPlayerO(prev => ({ ...prev, frozenTurns: prev.frozenTurns - 1 }));
      }
    } else {
      currentTurnRef.current = nextPlayer;
      setCurrentTurn(nextPlayer);
    }
  };

  // Power Up Execution Engine
  const executePowerUp = (
    type: PowerUpType,
    player: PlayerSymbol,
    targetRow?: number,
    targetCol?: number,
    isLocalAction: boolean = true
  ) => {
    audioService.playPowerUp(type);

    const isX = player === 'X';
    if (isX) {
      setPlayerX(prev => ({
        ...prev,
        powerUps: { ...prev.powerUps, [type]: prev.powerUps[type] - 1 }
      }));
    } else {
      setPlayerO(prev => ({
        ...prev,
        powerUps: { ...prev.powerUps, [type]: prev.powerUps[type] - 1 }
      }));
    }

    if (type === 'freeze') {
      if (isX) {
        setPlayerO(prev => ({ ...prev, frozenTurns: prev.frozenTurns + 1 }));
      } else {
        setPlayerX(prev => ({ ...prev, frozenTurns: prev.frozenTurns + 1 }));
      }
    } else if (type === 'bomb' && targetRow !== undefined && targetCol !== undefined) {
      const next = boardRef.current.map(r => [...r]);
      next[targetRow][targetCol] = null;
      boardRef.current = next;
      setBoard(next);

      const nextV = vanishingPiecesRef.current.filter(p => !(p.row === targetRow && p.col === targetCol));
      vanishingPiecesRef.current = nextV;
      setVanishingPieces(nextV);
    } else if (type === 'swap' && targetRow !== undefined && targetCol !== undefined) {
      const next = boardRef.current.map(r => [...r]);
      next[targetRow][targetCol] = player;
      boardRef.current = next;
      setBoard(next);

      const nextV = vanishingPiecesRef.current.map(p => {
        if (p.row === targetRow && p.col === targetCol) {
          return { ...p, player };
        }
        return p;
      });
      vanishingPiecesRef.current = nextV;
      setVanishingPieces(nextV);
    }

    setActivePowerUp(null);

    if (isLocalAction && playTypeRef.current === 'online_p2p') {
      peerService.send({
        type: 'POWER_UP_USE',
        payload: { type, targetRow, targetCol, player }
      });
    }
  };

  // Handle Game End
  const handleGameEnd = (
    winner: PlayerSymbol | 'draw',
    winningLine: CellPosition[] | null,
    reason: string
  ) => {
    const nextWinState: WinState = { winner, winningLine, reason };
    winStateRef.current = nextWinState;
    gameStatusRef.current = 'ended';
    setWinState(nextWinState);
    setGameStatus('ended');

    if (winner === 'X') {
      setPlayerX(prev => ({ ...prev, score: prev.score + 1 }));
    } else if (winner === 'O') {
      setPlayerO(prev => ({ ...prev, score: prev.score + 1 }));
    }
  };

  const restartMatch = () => {
    const size = getBoardSize(settingsRef.current.mode);
    const emptyB = createEmptyBoard(size);
    boardRef.current = emptyB;
    vanishingPiecesRef.current = [];
    currentTurnRef.current = 'X';
    winStateRef.current = null;
    gameStatusRef.current = 'playing';

    setBoard(emptyB);
    setVanishingPieces([]);
    setLastMove(null);
    setActivePowerUp(null);
    setWinState(null);
    setRematchRequestedByMe(false);
    setRematchRequestedByOpponent(false);
    setCurrentTurn('X');
    setTimeLeft(settingsRef.current.timerSeconds);
    setPlayerX(prev => ({ ...prev, powerUps: { ...INITIAL_POWER_UPS }, frozenTurns: 0 }));
    setPlayerO(prev => ({ ...prev, powerUps: { ...INITIAL_POWER_UPS }, frozenTurns: 0 }));
    setGameStatus('playing');
  };

  // Handle incoming network messages using stable handler
  const handleNetworkMessage = useCallback((msg: NetworkMessage) => {
    console.log('[App Network Handler]:', msg.type, msg.payload);

    switch (msg.type) {
      case 'JOIN_CONFIRM': {
        const { guestName, guestAvatar } = msg.payload;
        setPlayerO(prev => ({
          ...prev,
          name: guestName,
          avatar: guestAvatar
        }));

        peerService.send({
          type: 'SYNC_STATE',
          payload: {
            hostName: playerName,
            hostAvatar: playerAvatar,
            settings: settingsRef.current
          }
        });
        gameStatusRef.current = 'playing';
        setGameStatus('playing');
        break;
      }

      case 'SYNC_STATE': {
        const { hostName, hostAvatar, settings: hostSettings } = msg.payload;
        setPlayerX(prev => ({
          ...prev,
          name: hostName,
          avatar: hostAvatar
        }));
        if (hostSettings) {
          settingsRef.current = hostSettings;
          setSettings(hostSettings);
          const s = getBoardSize(hostSettings.mode);
          const emptyB = createEmptyBoard(s);
          boardRef.current = emptyB;
          setBoard(emptyB);
          setTimeLeft(hostSettings.timerSeconds);
        }
        gameStatusRef.current = 'playing';
        setGameStatus('playing');
        break;
      }

      case 'MOVE': {
        const { row, col, player } = msg.payload;
        executeMove(row, col, player, false);
        break;
      }

      case 'POWER_UP_USE': {
        const { type, targetRow, targetCol, player } = msg.payload;
        executePowerUp(type, player, targetRow, targetCol, false);
        break;
      }

      case 'EMOJI_REACTION': {
        const { emoji, sender } = msg.payload;
        triggerFloatingEmoji(emoji, sender);
        break;
      }

      case 'CHAT_MESSAGE': {
        const chat = msg.payload as ChatMessage;
        setChatMessages(prev => [...prev, chat]);
        break;
      }

      case 'REMATCH_REQUEST': {
        setRematchRequestedByOpponent(true);
        break;
      }

      case 'REMATCH_ACCEPT': {
        restartMatch();
        break;
      }

      case 'SURRENDER': {
        const surrenderingPlayer = msg.payload.player;
        const winner = surrenderingPlayer === 'X' ? 'O' : 'X';
        handleGameEnd(winner, null, 'Đối thủ đã đầu hàng!');
        break;
      }

      case 'TIME_OUT': {
        const timedOutPlayer = msg.payload.player;
        const winner = timedOutPlayer === 'X' ? 'O' : 'X';
        handleGameEnd(winner, null, `Hết thời gian lượt đánh của ${timedOutPlayer}!`);
        break;
      }
    }
  }, [playerName, playerAvatar]);

  // Set callbacks whenever handleNetworkMessage changes
  useEffect(() => {
    peerService.setCallbacks({
      onMessage: handleNetworkMessage,
      onConnect: () => {
        setIsConnecting(false);
        gameStatusRef.current = 'playing';
        setGameStatus('playing');
      },
      onDisconnect: (reason) => {
        setErrorMessage(reason || 'Đối thủ đã ngắt kết nối!');
      },
      onLatencyUpdate: (ms) => {
        setLatency(ms);
      }
    });
  }, [handleNetworkMessage]);

  // Start / Setup Game
  const handleStartGame = async (
    type: PlayType,
    newSettings: GameSettings,
    targetRoomCode?: string,
    difficulty: AIDifficulty = 'hard_unbeatable'
  ) => {
    setErrorMessage('');
    setPlayType(type);
    playTypeRef.current = type;
    setSettings(newSettings);
    settingsRef.current = newSettings;
    setAiDifficulty(difficulty);

    const size = getBoardSize(newSettings.mode);
    const emptyB = createEmptyBoard(size);
    boardRef.current = emptyB;
    vanishingPiecesRef.current = [];
    currentTurnRef.current = 'X';
    winStateRef.current = null;

    setBoard(emptyB);
    setVanishingPieces([]);
    setLastMove(null);
    setActivePowerUp(null);
    setWinState(null);
    setRematchRequestedByMe(false);
    setRematchRequestedByOpponent(false);
    setCurrentTurn('X');
    setTimeLeft(newSettings.timerSeconds);

    if (type === 'ai') {
      mySymbolRef.current = 'X';
      setMySymbol('X');
      setPlayerX({
        id: 'user',
        name: playerName || 'Bạn',
        symbol: 'X',
        avatar: playerAvatar,
        score: 0,
        isReady: true,
        powerUps: { ...INITIAL_POWER_UPS },
        frozenTurns: 0
      });
      setPlayerO({
        id: 'ai',
        name: `Cyber AI (${difficulty === 'hard_unbeatable' ? 'Bất Bại' : difficulty === 'medium' ? 'Vừa' : 'Dễ'})`,
        symbol: 'O',
        avatar: '🤖',
        score: 0,
        isReady: true,
        powerUps: { ...INITIAL_POWER_UPS },
        frozenTurns: 0
      });
      gameStatusRef.current = 'playing';
      setGameStatus('playing');
    } else if (type === 'local_pass_play') {
      mySymbolRef.current = 'X';
      setMySymbol('X');
      setPlayerX({
        id: 'p1',
        name: 'Người chơi 1 (X)',
        symbol: 'X',
        avatar: '⚡',
        score: 0,
        isReady: true,
        powerUps: { ...INITIAL_POWER_UPS },
        frozenTurns: 0
      });
      setPlayerO({
        id: 'p2',
        name: 'Người chơi 2 (O)',
        symbol: 'O',
        avatar: '🌸',
        score: 0,
        isReady: true,
        powerUps: { ...INITIAL_POWER_UPS },
        frozenTurns: 0
      });
      gameStatusRef.current = 'playing';
      setGameStatus('playing');
    } else if (type === 'online_p2p') {
      if (!targetRoomCode) {
        setErrorMessage('Vui lòng nhập hoặc tạo mã phòng!');
        return;
      }

      setIsConnecting(true);
      setRoomCode(targetRoomCode);

      try {
        await peerService.createRoom(targetRoomCode);
        mySymbolRef.current = 'X';
        setMySymbol('X');
        setPlayerX({
          id: 'host',
          name: playerName || 'Chủ phòng',
          symbol: 'X',
          avatar: playerAvatar,
          score: 0,
          isReady: true,
          powerUps: { ...INITIAL_POWER_UPS },
          frozenTurns: 0
        });
        gameStatusRef.current = 'waiting_opponent';
        setGameStatus('waiting_opponent');
      } catch (err: any) {
        try {
          await peerService.joinRoom(targetRoomCode);
          mySymbolRef.current = 'O';
          setMySymbol('O');
          setPlayerO({
            id: 'guest',
            name: playerName || 'Khách',
            symbol: 'O',
            avatar: playerAvatar,
            score: 0,
            isReady: true,
            powerUps: { ...INITIAL_POWER_UPS },
            frozenTurns: 0
          });

          peerService.send({
            type: 'JOIN_CONFIRM',
            payload: {
              guestName: playerName || 'Khách',
              guestAvatar: playerAvatar
            }
          });
          gameStatusRef.current = 'playing';
          setGameStatus('playing');
        } catch (joinErr: any) {
          setIsConnecting(false);
          setErrorMessage(joinErr.message || 'Không thể kết nối phòng. Vui lòng thử lại!');
        }
      }
    }
  };

  // Timer countdown loop
  useEffect(() => {
    if (gameStatus !== 'playing' || settings.timerSeconds === 0) return;

    timerRef.current = window.setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          const winner = currentTurnRef.current === 'X' ? 'O' : 'X';
          handleGameEnd(winner, null, `Hết thời gian lượt đánh của ${currentTurnRef.current}!`);

          if (playTypeRef.current === 'online_p2p' && currentTurnRef.current === mySymbolRef.current) {
            peerService.send({
              type: 'TIME_OUT',
              payload: { player: mySymbolRef.current }
            });
          }
          return 0;
        }

        if (prev <= 4) {
          audioService.playHeartbeat();
        } else if (prev <= 6) {
          audioService.playTimerTick();
        }

        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [gameStatus, settings.timerSeconds]);

  // Reset timer on turn change
  useEffect(() => {
    if (gameStatus === 'playing') {
      setTimeLeft(settings.timerSeconds);
    }
  }, [currentTurn, gameStatus, settings.timerSeconds]);

  // AI Move Trigger
  useEffect(() => {
    if (
      playType === 'ai' &&
      gameStatus === 'playing' &&
      currentTurn === 'O' &&
      !winState
    ) {
      const timer = setTimeout(() => {
        const aiMove = aiService.getBestMove(
          boardRef.current,
          settings.mode,
          'O',
          aiDifficulty,
          vanishingPiecesRef.current
        );
        if (boardRef.current[aiMove.row] && boardRef.current[aiMove.row][aiMove.col] === null) {
          executeMove(aiMove.row, aiMove.col, 'O', true);
        }
      }, 450);

      return () => clearTimeout(timer);
    }
  }, [playType, gameStatus, currentTurn, aiDifficulty, settings.mode, winState]);

  // Cell Click Handler
  const handleCellClick = (row: number, col: number) => {
    const isMyTurn =
      playType === 'local_pass_play' ? true : currentTurn === mySymbol;

    if (!isMyTurn || gameStatus !== 'playing') return;

    if (activePowerUp) {
      if (activePowerUp === 'bomb') {
        executePowerUp('bomb', currentTurn, row, col, true);
        return;
      }
      if (activePowerUp === 'swap' && board[row][col] !== null && board[row][col] !== currentTurn) {
        executePowerUp('swap', currentTurn, row, col, true);
        return;
      }
    }

    if (board[row][col] !== null) return;

    executeMove(row, col, currentTurn, true);
  };

  const handleRequestRematch = () => {
    setRematchRequestedByMe(true);
    if (playType === 'online_p2p') {
      peerService.send({ type: 'REMATCH_REQUEST' });
    } else {
      restartMatch();
    }
  };

  const handleAcceptRematch = () => {
    if (playType === 'online_p2p') {
      peerService.send({ type: 'REMATCH_ACCEPT' });
    }
    restartMatch();
  };

  const handleLeaveGame = () => {
    if (playType === 'online_p2p') {
      peerService.cleanup();
    }
    gameStatusRef.current = 'lobby';
    setGameStatus('lobby');
    setRematchRequestedByMe(false);
    setRematchRequestedByOpponent(false);
    setWinState(null);
  };

  const handleSurrender = () => {
    if (confirm('Bạn có chắc chắn muốn đầu hàng ván này?')) {
      audioService.playLose();
      const winner = mySymbol === 'X' ? 'O' : 'X';
      handleGameEnd(winner, null, 'Bạn đã đầu hàng!');

      if (playType === 'online_p2p') {
        peerService.send({
          type: 'SURRENDER',
          payload: { player: mySymbol }
        });
      }
    }
  };

  const handleCopyShareLink = async () => {
    audioService.playClick();
    const shareUrl = getInviteUrl(roomCode, settings.mode, settings.timerSeconds);
    const success = await copyToClipboard(shareUrl);
    if (success) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCopyRoomCode = async () => {
    if (!roomCode) return;
    audioService.playClick();
    const success = await copyToClipboard(roomCode);
    if (success) {
      setCopiedRoomCode(true);
      setTimeout(() => setCopiedRoomCode(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (!roomCode) return;
    audioService.playClick();
    const shareUrl = getInviteUrl(roomCode, settings.mode, settings.timerSeconds);
    const res = await shareInvite(
      'Vào phòng chơi Cyber XO cùng tôi!',
      `Vào phòng ${roomCode} để cùng đấu cờ với tôi ngay:`,
      shareUrl
    );
    if (res.method === 'copy' && res.success) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between select-none relative pb-8">
      {/* Floating Realtime Emojis */}
      {floatingEmojis.map((e) => (
        <div
          key={e.id}
          className="floating-emoji flex flex-col items-center"
          style={{ left: `${e.x}%` }}
        >
          <span>{e.emoji}</span>
          <span className="text-[10px] bg-black/60 px-1.5 py-0.2 rounded-full text-slate-300 font-bold backdrop-blur-sm -mt-1">
            {e.sender}
          </span>
        </div>
      ))}

      {/* Navigation Top Bar */}
      <Navbar
        playType={playType}
        gameMode={settings.mode}
        roomCode={roomCode}
        latency={latency}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted(audioService.toggleMute())}
        onLeaveGame={gameStatus !== 'lobby' ? handleLeaveGame : undefined}
        onOpenQR={roomCode ? () => setShowQRModal(true) : undefined}
        onShareLink={roomCode ? handleCopyShareLink : undefined}
      />

      {/* Main Content Body */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-4 flex flex-col items-center justify-center">
        {/* LOBBY VIEW */}
        {gameStatus === 'lobby' && (
          <Lobby
            playerName={playerName}
            playerAvatar={playerAvatar}
            onUpdatePlayer={saveProfile}
            onStartGame={handleStartGame}
            initialRoomCode={roomCode}
            initialMode={settings.mode}
            initialTimer={settings.timerSeconds}
            isConnecting={isConnecting}
            errorMessage={errorMessage}
          />
        )}

        {/* WAITING OPPONENT IN P2P VIEW */}
        {gameStatus === 'waiting_opponent' && (
          <div className="w-full max-w-md mx-auto p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/40 bg-slate-900/95 shadow-2xl text-center space-y-6 animate-in fade-in">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 border border-cyan-500/50 flex items-center justify-center mx-auto animate-pulse">
              <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
            </div>

            <div>
              <h2 className="font-display font-black text-2xl text-slate-100 mb-1">
                ĐANG CHỜ ĐỐI THỦ...
              </h2>
              <p className="text-xs text-slate-400">
                Gửi mã phòng hoặc đường link này cho bạn bè để cùng vào chiến ngay!
              </p>
            </div>

            {/* Room Info & Mode Badges */}
            <div className="flex items-center justify-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                {settings.mode === 'vanishing3x3'
                  ? '🔥 XO Vô Tận'
                  : settings.mode === 'powerup3x3'
                  ? '💥 Power-Up Battle'
                  : settings.mode === 'caro15x15'
                  ? '🌌 Caro 15x15'
                  : settings.mode === 'caro10x10'
                  ? '🌌 Caro 10x10'
                  : '⚡ Classic 3x3'}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-slate-300 border border-white/10">
                ⏱️ {settings.timerSeconds > 0 ? `${settings.timerSeconds}s / lượt` : 'Vô hạn'}
              </span>
            </div>

            {/* Room Code Display (Click to copy code) */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-cyan-500/30 space-y-2">
              <span className="text-xs font-semibold text-slate-400">MÃ PHÒNG CỦA BẠN:</span>
              <button
                onClick={handleCopyRoomCode}
                className="w-full flex items-center justify-center gap-2 group cursor-pointer"
                title="Click để sao chép mã phòng"
              >
                <span className="font-mono font-black text-4xl text-cyan-300 tracking-widest group-hover:text-cyan-200 transition-colors">
                  {roomCode}
                </span>
                {copiedRoomCode ? (
                  <Check className="w-5 h-5 text-green-300" />
                ) : (
                  <Copy className="w-5 h-5 text-cyan-400/60 group-hover:text-cyan-300 transition-colors" />
                )}
              </button>
              {copiedRoomCode && (
                <p className="text-[11px] text-green-400 font-bold animate-in fade-in">
                  ✓ Đã sao chép mã phòng!
                </p>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-2.5">
              {canNativeShare() && (
                <button
                  onClick={handleNativeShare}
                  className="btn-cyber btn-cyber-pink w-full py-3 text-sm flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4" />
                  <span>CHIA SẺ QUA ỨNG DỤNG (ZALO, FB...)</span>
                </button>
              )}

              <button
                onClick={handleCopyShareLink}
                className="btn-cyber btn-cyber-primary w-full py-3 text-sm flex items-center justify-center gap-2"
              >
                {copiedLink ? <Check className="w-4 h-4 text-green-300" /> : <Copy className="w-4 h-4" />}
                <span>{copiedLink ? 'ĐÃ SAO CHÉP LINK MỜI!' : 'SAO CHÉP LINK MỜI BẠN BÈ'}</span>
              </button>

              <button
                onClick={() => setShowQRModal(true)}
                className="btn-cyber btn-cyber-outline w-full py-2.5 text-xs flex items-center justify-center gap-2"
              >
                <QrCode className="w-4 h-4 text-cyan-400" />
                <span>HIỆN MÃ QR PHÒNG</span>
              </button>

              <button
                onClick={handleLeaveGame}
                className="text-xs text-slate-500 hover:text-slate-300 py-1"
              >
                Hủy và về sảnh
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE PLAYING / ENDED VIEW */}
        {(gameStatus === 'playing' || gameStatus === 'ended') && (
          <div className="w-full max-w-2xl mx-auto space-y-4">
            {/* Player Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <PlayerCard
                player={playerX}
                isCurrentTurn={currentTurn === 'X'}
                timeLeft={timeLeft}
                maxTime={settings.timerSeconds}
                isAI={playType === 'ai' && mySymbol === 'O'}
              />
              <PlayerCard
                player={playerO}
                isCurrentTurn={currentTurn === 'O'}
                timeLeft={timeLeft}
                maxTime={settings.timerSeconds}
                isAI={playType === 'ai' && mySymbol === 'X'}
              />
            </div>

            {/* Power Up Bar (in Power-Up mode) */}
            {settings.mode === 'powerup3x3' && (
              <PowerUpBar
                inventory={
                  playType === 'local_pass_play'
                    ? currentTurn === 'X'
                      ? playerX.powerUps
                      : playerO.powerUps
                    : mySymbol === 'X'
                    ? playerX.powerUps
                    : playerO.powerUps
                }
                activePowerUp={activePowerUp}
                isMyTurn={playType === 'local_pass_play' ? true : currentTurn === mySymbol}
                onSelectPowerUp={(type) => setActivePowerUp(type)}
                onUseInstantPowerUp={(type) => executePowerUp(type, currentTurn, undefined, undefined, true)}
              />
            )}

            {/* Main Game Board */}
            {settings.mode.includes('caro') ? (
              <BoardCaro
                board={board}
                size={getBoardSize(settings.mode)}
                mode={settings.mode}
                vanishingPieces={vanishingPieces}
                lastMove={lastMove}
                winningLine={winState?.winningLine || null}
                disabled={
                  gameStatus !== 'playing' ||
                  (playType !== 'local_pass_play' && currentTurn !== mySymbol)
                }
                onCellClick={handleCellClick}
              />
            ) : (
              <Board3x3
                board={board}
                mode={settings.mode}
                winningLine={winState?.winningLine || null}
                vanishingPieces={vanishingPieces}
                activePowerUp={activePowerUp}
                isMyTurn={playType === 'local_pass_play' ? true : currentTurn === mySymbol}
                disabled={
                  gameStatus !== 'playing' ||
                  (playType !== 'local_pass_play' && currentTurn !== mySymbol)
                }
                mySymbol={playType === 'local_pass_play' ? currentTurn : mySymbol}
                onCellClick={handleCellClick}
              />
            )}

            {/* In-Game Action Bar: Emojis, Surrender & Chat */}
            <div className="flex items-center justify-between gap-2 pt-2">
              {/* Surrender Button */}
              {playType !== 'local_pass_play' && gameStatus === 'playing' && (
                <button
                  onClick={handleSurrender}
                  className="p-3 rounded-2xl bg-white/5 hover:bg-red-950/40 border border-white/10 hover:border-red-500/40 text-slate-400 hover:text-red-400 text-xs font-bold transition-all flex items-center gap-1.5"
                  title="Đầu hàng"
                >
                  <Flag className="w-4 h-4" />
                  <span className="hidden sm:inline">Đầu hàng</span>
                </button>
              )}

              {/* Emoji Picker */}
              <div className="flex-1 flex justify-center">
                <EmojiPicker onSendEmoji={handleSendEmoji} />
              </div>

              {/* Chat Drawer */}
              {playType === 'online_p2p' && (
                <ChatDrawer
                  messages={chatMessages}
                  mySymbol={mySymbol}
                  onSendMessage={handleSendMessage}
                />
              )}
            </div>
          </div>
        )}
      </main>

      {/* Victory & Game End Modal */}
      {gameStatus === 'ended' && winState && (
        <VictoryModal
          winState={winState}
          mySymbol={mySymbol}
          playerX={playerX}
          playerO={playerO}
          playType={playType}
          rematchRequestedByMe={rematchRequestedByMe}
          rematchRequestedByOpponent={rematchRequestedByOpponent}
          onRequestRematch={handleRequestRematch}
          onAcceptRematch={handleAcceptRematch}
          onLeave={handleLeaveGame}
        />
      )}

      {/* QR Code Modal */}
      {showQRModal && roomCode && (
        <QRCodeModal
          roomCode={roomCode}
          mode={settings.mode}
          timer={settings.timerSeconds}
          onClose={() => setShowQRModal(false)}
        />
      )}
    </div>
  );
}
