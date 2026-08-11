import { CellPosition, PlayerSymbol, GameMode, AIDifficulty, VanishingPiece } from '../types/game';

export class AIService {
  // Main entry point to get best AI move
  public getBestMove(
    board: (PlayerSymbol | null)[][],
    mode: GameMode,
    aiSymbol: PlayerSymbol,
    difficulty: AIDifficulty = 'hard_unbeatable',
    vanishingPieces: VanishingPiece[] = []
  ): CellPosition {
    const size = board.length;

    // Handle easy / medium random chance
    if (difficulty === 'easy' && Math.random() < 0.7) {
      return this.getRandomMove(board);
    }
    if (difficulty === 'medium' && Math.random() < 0.4) {
      return this.getRandomMove(board);
    }

    if (mode === 'classic3x3' || mode === 'powerup3x3') {
      return this.getMinimax3x3Move(board, aiSymbol);
    }

    if (mode === 'vanishing3x3') {
      return this.getVanishingMove(board, aiSymbol, vanishingPieces);
    }

    // For Caro 10x10 / 15x15
    return this.getCaroMove(board, aiSymbol);
  }

  private getRandomMove(board: (PlayerSymbol | null)[][]): CellPosition {
    const emptyCells: CellPosition[] = [];
    const size = board.length;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!board[r][c]) {
          emptyCells.push({ row: r, col: c });
        }
      }
    }
    if (emptyCells.length === 0) return { row: 0, col: 0 };
    return emptyCells[Math.floor(Math.random() * emptyCells.length)];
  }

  // --- 3x3 Minimax Logic (Unbeatable) ---
  private getMinimax3x3Move(board: (PlayerSymbol | null)[][], aiSymbol: PlayerSymbol): CellPosition {
    const humanSymbol: PlayerSymbol = aiSymbol === 'X' ? 'O' : 'X';
    let bestScore = -Infinity;
    let bestMove: CellPosition = { row: 1, col: 1 };

    // Center preference if empty
    if (!board[1][1] && Math.random() < 0.8) {
      return { row: 1, col: 1 };
    }

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (!board[r][c]) {
          board[r][c] = aiSymbol;
          const score = this.minimax(board, 0, false, aiSymbol, humanSymbol, -Infinity, Infinity);
          board[r][c] = null;

          if (score > bestScore) {
            bestScore = score;
            bestMove = { row: r, col: c };
          }
        }
      }
    }

    return bestMove;
  }

  private minimax(
    board: (PlayerSymbol | null)[][],
    depth: number,
    isMaximizing: boolean,
    aiSymbol: PlayerSymbol,
    humanSymbol: PlayerSymbol,
    alpha: number,
    beta: number
  ): number {
    const winner = this.check3x3Winner(board);
    if (winner === aiSymbol) return 10 - depth;
    if (winner === humanSymbol) return depth - 10;
    if (this.isBoardFull(board) || depth >= 6) return 0;

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (!board[r][c]) {
            board[r][c] = aiSymbol;
            const evalScore = this.minimax(board, depth + 1, false, aiSymbol, humanSymbol, alpha, beta);
            board[r][c] = null;
            maxEval = Math.max(maxEval, evalScore);
            alpha = Math.max(alpha, evalScore);
            if (beta <= alpha) break;
          }
        }
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (!board[r][c]) {
            board[r][c] = humanSymbol;
            const evalScore = this.minimax(board, depth + 1, true, aiSymbol, humanSymbol, alpha, beta);
            board[r][c] = null;
            minEval = Math.min(minEval, evalScore);
            beta = Math.min(beta, evalScore);
            if (beta <= alpha) break;
          }
        }
      }
      return minEval;
    }
  }

  private check3x3Winner(board: (PlayerSymbol | null)[][]): PlayerSymbol | null {
    // Rows & Cols
    for (let i = 0; i < 3; i++) {
      if (board[i][0] && board[i][0] === board[i][1] && board[i][1] === board[i][2]) return board[i][0];
      if (board[0][i] && board[0][i] === board[1][i] && board[1][i] === board[2][i]) return board[0][i];
    }
    // Diagonals
    if (board[0][0] && board[0][0] === board[1][1] && board[1][1] === board[2][2]) return board[0][0];
    if (board[0][2] && board[0][2] === board[1][1] && board[1][1] === board[2][0]) return board[0][2];

    return null;
  }

  private isBoardFull(board: (PlayerSymbol | null)[][]): boolean {
    return board.every(row => row.every(cell => cell !== null));
  }

  // --- Vanishing 3x3 AI Logic ---
  private getVanishingMove(
    board: (PlayerSymbol | null)[][],
    aiSymbol: PlayerSymbol,
    vanishingPieces: VanishingPiece[]
  ): CellPosition {
    const humanSymbol = aiSymbol === 'X' ? 'O' : 'X';
    
    // Check if AI can win immediately
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (!board[r][c]) {
          board[r][c] = aiSymbol;
          const win = this.check3x3Winner(board);
          board[r][c] = null;
          if (win === aiSymbol) return { row: r, col: c };
        }
      }
    }

    // Check if Human is about to win and block
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (!board[r][c]) {
          board[r][c] = humanSymbol;
          const win = this.check3x3Winner(board);
          board[r][c] = null;
          if (win === humanSymbol) return { row: r, col: c };
        }
      }
    }

    // Prefer center, then corners, then edges
    if (!board[1][1]) return { row: 1, col: 1 };

    const corners: CellPosition[] = [
      { row: 0, col: 0 }, { row: 0, col: 2 },
      { row: 2, col: 0 }, { row: 2, col: 2 }
    ].filter(p => !board[p.row][p.col]);

    if (corners.length > 0) {
      return corners[Math.floor(Math.random() * corners.length)];
    }

    return this.getRandomMove(board);
  }

  // --- Caro 10x10 / 15x15 Fast Tactical Heuristic AI ---
  private getCaroMove(board: (PlayerSymbol | null)[][], aiSymbol: PlayerSymbol): CellPosition {
    const size = board.length;
    const humanSymbol: PlayerSymbol = aiSymbol === 'X' ? 'O' : 'X';
    let maxScore = -1;
    let bestMoves: CellPosition[] = [];

    // If board is empty, play center
    const center = Math.floor(size / 2);
    if (!board[center][center]) {
      return { row: center, col: center };
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!board[r][c]) {
          // Check if there is any neighbour within 2 distance to prune empty board space
          if (!this.hasNeighbor(board, r, c, 2)) continue;

          // Score offensive (AI attack) and defensive (block opponent)
          const attackScore = this.evaluateCaroPoint(board, r, c, aiSymbol);
          const defenseScore = this.evaluateCaroPoint(board, r, c, humanSymbol);

          // Combined tactical score: prioritize defense slightly if opponent has critical line
          const totalScore = attackScore >= 10000 ? attackScore * 2 : attackScore + Math.floor(defenseScore * 1.15);

          if (totalScore > maxScore) {
            maxScore = totalScore;
            bestMoves = [{ row: r, col: c }];
          } else if (totalScore === maxScore) {
            bestMoves.push({ row: r, col: c });
          }
        }
      }
    }

    if (bestMoves.length > 0) {
      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    return this.getRandomMove(board);
  }

  private hasNeighbor(board: (PlayerSymbol | null)[][], row: number, col: number, dist: number): boolean {
    const size = board.length;
    for (let dr = -dist; dr <= dist; dr++) {
      for (let dc = -dist; dc <= dist; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && board[nr][nc] !== null) {
          return true;
        }
      }
    }
    return false;
  }

  private evaluateCaroPoint(board: (PlayerSymbol | null)[][], row: number, col: number, player: PlayerSymbol): number {
    const size = board.length;
    const directions = [
      [0, 1],  // Horizontal
      [1, 0],  // Vertical
      [1, 1],  // Diagonal \
      [1, -1]  // Diagonal /
    ];

    let totalPoint = 0;

    for (const [dr, dc] of directions) {
      let count = 1;
      let openEnds = 0;

      // Forward direction
      let r = row + dr;
      let c = col + dc;
      while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === player) {
        count++;
        r += dr;
        c += dc;
      }
      if (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === null) {
        openEnds++;
      }

      // Backward direction
      r = row - dr;
      c = col - dc;
      while (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === player) {
        count++;
        r -= dr;
        c -= dc;
      }
      if (r >= 0 && r < size && c >= 0 && c < size && board[r][c] === null) {
        openEnds++;
      }

      // Scoring table
      if (count >= 5) {
        totalPoint += 100000; // Winning move!
      } else if (count === 4) {
        if (openEnds === 2) totalPoint += 10000; // Open 4 (unstoppable)
        else if (openEnds === 1) totalPoint += 2500; // Blocked 4
      } else if (count === 3) {
        if (openEnds === 2) totalPoint += 3000; // Open 3 (dangerous)
        else if (openEnds === 1) totalPoint += 500;
      } else if (count === 2) {
        if (openEnds === 2) totalPoint += 200;
        else if (openEnds === 1) totalPoint += 50;
      } else if (count === 1) {
        if (openEnds === 2) totalPoint += 10;
      }
    }

    return totalPoint;
  }
}

export const aiService = new AIService();
