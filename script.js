const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const PLAYER = 'X';
const AI = 'O';
const SCORE_KEY = 'tictactoe_score_v1';

const state = {
  board: Array(9).fill(null),
  difficulty: 'easy',
  gameOver: false,
  aiThinking: false,
  score: loadScore(),
};

const els = {
  board: document.getElementById('board'),
  cells: Array.from(document.querySelectorAll('.cell')),
  status: document.getElementById('status'),
  restart: document.getElementById('restart'),
  diffBtns: Array.from(document.querySelectorAll('.diff-btn')),
  scoreWins: document.getElementById('score-wins'),
  scoreLosses: document.getElementById('score-losses'),
  scoreDraws: document.getElementById('score-draws'),
};

function loadScore() {
  try {
    const raw = localStorage.getItem(SCORE_KEY);
    if (!raw) return { wins: 0, losses: 0, draws: 0 };
    const parsed = JSON.parse(raw);
    return {
      wins: parsed.wins | 0,
      losses: parsed.losses | 0,
      draws: parsed.draws | 0,
    };
  } catch {
    return { wins: 0, losses: 0, draws: 0 };
  }
}

function saveScore() {
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(state.score));
  } catch {}
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function renderScore() {
  els.scoreWins.textContent = pad(state.score.wins);
  els.scoreLosses.textContent = pad(state.score.losses);
  els.scoreDraws.textContent = pad(state.score.draws);
}

function setStatus(text, kind = '') {
  els.status.className = 'status' + (kind ? ' ' + kind : '');
  els.status.innerHTML = text;
}

function getWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every(Boolean)) return { winner: 'draw', line: null };
  return null;
}

function emptyCells(board) {
  const out = [];
  for (let i = 0; i < 9; i++) if (!board[i]) out.push(i);
  return out;
}

function renderBoard(winLine = null) {
  els.cells.forEach((cell, i) => {
    cell.classList.remove('x', 'o', 'win', 'taken', 'disabled');
    cell.textContent = '';
    const v = state.board[i];
    if (v === PLAYER) {
      cell.classList.add('x', 'taken');
      cell.textContent = 'X';
    } else if (v === AI) {
      cell.classList.add('o', 'taken');
      cell.textContent = 'O';
    }
    if (state.gameOver && !v) cell.classList.add('disabled');
    if (state.aiThinking && !v) cell.classList.add('disabled');
  });
  if (winLine) {
    for (const idx of winLine) els.cells[idx].classList.add('win');
  }
}

function chooseAiMove() {
  if (state.difficulty === 'easy') {
    const empties = emptyCells(state.board);
    return empties[Math.floor(Math.random() * empties.length)];
  }
  return minimaxMove(state.board, AI);
}

function minimaxMove(board, player) {
  let bestScore = -Infinity;
  let bestMove = null;
  for (const i of emptyCells(board)) {
    board[i] = player;
    const score = minimax(board, false, 0);
    board[i] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }
  return bestMove;
}

function minimax(board, isMax, depth) {
  const result = getWinner(board);
  if (result) {
    if (result.winner === AI) return 10 - depth;
    if (result.winner === PLAYER) return depth - 10;
    return 0;
  }
  if (isMax) {
    let best = -Infinity;
    for (const i of emptyCells(board)) {
      board[i] = AI;
      best = Math.max(best, minimax(board, false, depth + 1));
      board[i] = null;
    }
    return best;
  } else {
    let best = Infinity;
    for (const i of emptyCells(board)) {
      board[i] = PLAYER;
      best = Math.min(best, minimax(board, true, depth + 1));
      board[i] = null;
    }
    return best;
  }
}

function handlePlayerMove(idx) {
  if (state.gameOver || state.aiThinking) return;
  if (state.board[idx]) return;

  state.board[idx] = PLAYER;
  renderBoard();

  const result = getWinner(state.board);
  if (result) return finishGame(result);

  state.aiThinking = true;
  setStatus('> AI_THINKING<span class="caret">_</span>');
  renderBoard();

  const delay = 350 + Math.random() * 300;
  setTimeout(() => {
    const aiIdx = chooseAiMove();
    if (aiIdx != null) state.board[aiIdx] = AI;
    state.aiThinking = false;

    const r = getWinner(state.board);
    if (r) {
      renderBoard();
      finishGame(r);
    } else {
      setStatus('> YOUR_TURN<span class="caret">_</span>');
      renderBoard();
    }
  }, delay);
}

function finishGame(result) {
  state.gameOver = true;
  if (result.winner === PLAYER) {
    state.score.wins++;
    setStatus('> YOU_WIN :: SYSTEM_BREACHED', 'win');
    renderBoard(result.line);
  } else if (result.winner === AI) {
    state.score.losses++;
    setStatus('> AI_WINS :: CONNECTION_TERMINATED', 'lose');
    renderBoard(result.line);
  } else {
    state.score.draws++;
    setStatus('> DRAW :: STALEMATE', 'draw');
    renderBoard();
  }
  saveScore();
  renderScore();
}

function resetGame() {
  state.board = Array(9).fill(null);
  state.gameOver = false;
  state.aiThinking = false;
  setStatus('> YOUR_TURN<span class="caret">_</span>');
  renderBoard();
}

function setDifficulty(diff) {
  if (state.difficulty === diff) return;
  state.difficulty = diff;
  els.diffBtns.forEach(b => b.classList.toggle('active', b.dataset.diff === diff));
  resetGame();
}

function init() {
  els.cells.forEach(cell => {
    cell.addEventListener('click', () => handlePlayerMove(Number(cell.dataset.index)));
  });
  els.restart.addEventListener('click', resetGame);
  els.diffBtns.forEach(b => {
    b.addEventListener('click', () => setDifficulty(b.dataset.diff));
  });
  renderScore();
  renderBoard();
}

init();
