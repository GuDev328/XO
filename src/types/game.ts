export type PlayerSymbol = 'X' | 'O';

export type GameMode = 
  | 'vanishing3x3'     // XO Vô tận 3x3 (3 quân)
  | 'vanishing5x5'     // XO Vô tận 5x5 (4 quân ăn 4)
  | 'caro15x15'        // Caro Gomoku 15x15 (5 quân ăn)
  | 'caro10x10'        // Caro 10x10 (5 quân ăn)
  | 'caro_vanishing'   // Caro Vô Tận 10x10 (Mỗi bên 6 quân, 5 quân ăn)
  | 'classic3x3'       // Cổ điển 3x3
  | 'powerup3x3';      // XO có kỹ năng: Bom, Đóng băng, Đổi quân

export type PlayType = 'online_p2p' | 'ai' | 'local_pass_play';

export type AIDifficulty = 'easy' | 'medium' | 'hard_unbeatable';

export type PowerUpType = 'bomb' | 'freeze' | 'swap';

export interface PowerUpInventory {
  bomb: number;
  freeze: number;
  swap: number;
}

export interface CellPosition {
  row: number;
  col: number;
}

export interface VanishingPiece extends CellPosition {
  player: PlayerSymbol;
  id: string;
  order: number; // 1, 2, 3...
}

export interface PlayerInfo {
  id: string;
  name: string;
  symbol: PlayerSymbol;
  avatar: string;
  score: number;
  isReady: boolean;
  powerUps: PowerUpInventory;
  frozenTurns: number;
}

export interface GameSettings {
  mode: GameMode;
  timerSeconds: number; // 0 for unlimited, 5, 10, 15, 30
  firstMove: 'X' | 'O' | 'random' | 'winner';
}

export interface FloatingEmoji {
  id: string;
  emoji: string;
  sender: string;
  x: number;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderSymbol: PlayerSymbol;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface WinState {
  winner: PlayerSymbol | 'draw' | null;
  winningLine: CellPosition[] | null;
  reason?: string;
}

export interface NetworkMessage {
  type: 
    | 'JOIN_CONFIRM'
    | 'START_GAME'
    | 'MOVE'
    | 'POWER_UP_USE'
    | 'SYNC_STATE'
    | 'EMOJI_REACTION'
    | 'CHAT_MESSAGE'
    | 'REMATCH_REQUEST'
    | 'REMATCH_ACCEPT'
    | 'SURRENDER'
    | 'TIME_OUT'
    | 'PING'
    | 'PONG';
  payload?: any;
}
