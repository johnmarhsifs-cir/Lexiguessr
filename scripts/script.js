import { fetchWords, fetchHints } from "./api.js";
import { wordbook, saveWord, clearWordbook, renderWordbook } from "./wordbook.js";

const wordbookOpenBtn = document.getElementById("wordbook-open-btn");
const scoreDisplay = document.getElementById("score-display");
const streakDisplay = document.getElementById("streak-display");
const livesDisplay = document.getElementById("lives-display");
const gameBoard = document.querySelector(".game-board");
const wordLengthInfo = document.getElementById("word-length-info");
const guessedInfo = document.getElementById("guessed-info");
const wordDisplay = document.getElementById("word-display");
const difficulty = document.getElementById("difficulty-select");
const guessForm = document.getElementById("guess-form");
const guessInput = document.getElementById("guess-input");
const submitBtn = document.getElementById("submit-btn");
const giveUpBtn = document.getElementById("give-up-btn");
const resetBtn = document.getElementById("reset-btn");
const outputMessage = document.getElementById("output-message");
const hintCounter = document.getElementById("hint-counter");
const hintBox = document.getElementById("hint-box");
const saveWordBtn = document.getElementById("save-word-btn");
const hintBtn = document.getElementById("hint-btn");
const nextWordBtn = document.getElementById("next-word-btn");
const modal = document.getElementById("game-modal");
const modalDescription = document.getElementById("modal-description");
const modalWordReveal = document.getElementById("modal-word-reveal");
const modalSaveBtn = document.getElementById("modal-save-btn");
const modalRestartBtn = document.getElementById("modal-restart-btn");
const wordbookModal = document.getElementById("wordbook-modal");
const wordbookClearBtn = document.getElementById("wordbook-clear-btn");
const wordbookCloseBtn = document.getElementById("wordbook-close-btn");

let words = [];
let currentWordIndex = 0;
let currentWord = "";
let revealedLetters = [];
let missedIndexes = [];
let guesses = [];
let hints = [];
let revealedHints = 0;
let score = 0;
let streak = 0;
let lives = 6;
let activeDifficulty = difficulty.value;
let isLoading = false;
let isWordSolved = false;
let isGameOver = false;

function resetGame() {
  score = 0;
  streak = 0;
  lives = 6;
  isGameOver = false;
  loadWords();
}

function clearRound() {
  currentWord = "";
  revealedLetters = [];
  missedIndexes = [];
  guesses = [];
  hints = [];
  revealedHints = 0;
  isWordSolved = false;
  guessInput.value = "";
}

async function loadWords() {
  isLoading = true;
  clearRound();
  setMessage("Loading word...");
  updateBoard();

  try {
    words = await fetchWords(difficulty.value);
    currentWordIndex = 0;
    await startWord();
  } catch {
    isLoading = false;
    setMessage("Error fetching words!", "error");
    updateBoard();
  }
}

async function startWord() {
  clearRound();
  currentWord = (words[currentWordIndex] || "").toLowerCase();
  revealedLetters = Array(currentWord.length).fill("");

  if (!currentWord) {
    isLoading = false;
    setMessage("No words available.", "error");
    updateBoard();
    return;
  }

  isLoading = true;
  setMessage("Loading hints...");
  updateBoard();

  try {
    hints = await fetchHints(currentWord);
  } finally {
    isLoading = false;
  }

  setMessage("Ready!");
  updateBoard();
  if (!modal.open && !wordbookModal.open) {
    guessInput.focus();
  }
}

function updateBoard() {
  const disabled = !canPlay();
  const guessedLetters = [];
  for (const guess of guesses) {
    if (guess.length === 1) guessedLetters.push(guess);
  }

  scoreDisplay.textContent = score;
  streakDisplay.textContent = streak;
  livesDisplay.textContent = lives;

  if (currentWord) {
    wordLengthInfo.textContent = `${currentWord.length} Letters`;
  } else if (isLoading) {
    wordLengthInfo.textContent = "Loading...";
  } else {
    wordLengthInfo.textContent = "";
  }

  guessedInfo.hidden = guessedLetters.length === 0;
  guessedInfo.textContent = `Guessed: ${guessedLetters.join(", ").toUpperCase()}`;
  wordDisplay.setAttribute("aria-busy", String(isLoading));
  hintBox.setAttribute("aria-busy", String(isLoading));

  renderWord();
  renderHints();

  const isSaved = wordbook.some((item) => item.word === currentWord);
  const saveDisabled = isLoading || !currentWord || isSaved;
  const saveLabel = isSaved ? "Saved" : "Save Word";

  hintBtn.hidden = isWordSolved;
  saveWordBtn.hidden = !isWordSolved;
  nextWordBtn.hidden = !isWordSolved;

  saveWordBtn.disabled = saveDisabled;
  saveWordBtn.textContent = saveLabel;
  modalSaveBtn.disabled = saveDisabled;
  modalSaveBtn.textContent = saveLabel;

  guessInput.disabled = disabled;
  submitBtn.disabled = disabled;
  hintBtn.disabled = disabled;
  giveUpBtn.disabled = disabled;
}

function renderWord() {
  wordDisplay.innerHTML = "";
  wordDisplay.classList.toggle("compact", currentWord.length >= 8);
  for (let i = 0; i < currentWord.length; i++) {
    const tile = document.createElement("span");
    const letter = revealedLetters[i];
    if (letter) {
      tile.className = missedIndexes.includes(i) ? "letter-tile missed" : "letter-tile";
      tile.textContent = letter;
    } else {
      tile.className = "letter-tile empty";
    }
    wordDisplay.appendChild(tile);
  }
}

function renderHints() {
  if (isLoading) {
    hintBox.hidden = false;
    hintCounter.textContent = "Loading...";
    hintBox.innerHTML = `<p class="hint-loading">Loading hints...</p>`;
    return;
  }

  const visibleHints = hints.slice(0, revealedHints + 1);
  hintBox.hidden = visibleHints.length === 0;
  hintCounter.textContent = hints.length ? `${visibleHints.length} / ${hints.length}` : "";

  let html = "";
  for (const hint of visibleHints) {
    html += `<div class="hint-item"><span class="hint-badge">${hint.category}</span><span class="hint-text">${hint.text}</span></div>`;
  }
  hintBox.innerHTML = html;
}

function setMessage(text, type = "") {
  outputMessage.textContent = text;
  outputMessage.className = type ? `output-message ${type}` : "output-message";
}

function canPlay() {
  return !isLoading && currentWord !== "" && !isGameOver && !isWordSolved;
}

function revealLetter(char) {
  let matched = false;
  for (let i = 0; i < currentWord.length; i++) {
    if (currentWord[i] === char) {
      revealedLetters[i] = char;
      matched = true;
    }
  }
  return matched;
}

function handleGuess(event) {
  event.preventDefault();
  if (!canPlay()) return;

  const guess = guessInput.value.trim().toLowerCase();
  guessInput.value = "";

  if (!guess) return;

  if (!/^[a-z]+$/.test(guess)) {
    setMessage("Enter letters A to Z only.", "error");
    guessInput.focus();
    return;
  }

  if (guess.length > 1 && guess.length !== currentWord.length) {
    setMessage(`Guess 1 letter or the full ${currentWord.length}-letter word.`, "error");
    guessInput.focus();
    return;
  }

  if (guesses.includes(guess)) {
    setMessage(`You already guessed "${guess.toUpperCase()}".`, "error");
    guessInput.focus();
    return;
  }

  guesses.push(guess);

  let isCorrect = false;
  if (guess.length === 1) {
    isCorrect = revealLetter(guess);
  } else if (guess === currentWord) {
    isCorrect = true;
    revealedLetters = currentWord.split("");
  }

  if (revealedLetters.join("") === currentWord) {
    score += Math.max(0, 10 - revealedHints);
    streak += 1;
    isWordSolved = true;
    setMessage("Correct! Save this word or continue to the next one.", "success");
    gameBoard.classList.add("correct-flash");
    setTimeout(() => gameBoard.classList.remove("correct-flash"), 650);
    updateBoard();
    nextWordBtn.focus();
    return;
  }

  if (isCorrect) {
    setMessage("Good guess!", "success");
    updateBoard();
    guessInput.focus();
    return;
  }

  lives -= 1;
  streak = 0;

  if (lives <= 0) {
    endGame("You ran out of lives.");
    return;
  }

  setMessage("Wrong guess!", "error");
  updateBoard();
  guessInput.focus();
}

function endGame(message) {
  isGameOver = true;
  streak = 0;
  missedIndexes = [];
  for (let i = 0; i < currentWord.length; i++) {
    if (!revealedLetters[i]) missedIndexes.push(i);
  }
  revealedLetters = currentWord.split("");
  setMessage(message, "error");
  modalDescription.textContent = message;
  modalWordReveal.textContent = currentWord;
  updateBoard();
  modal.showModal();
}

function handleSaveWord() {
  saveWord(currentWord, hints);
  setMessage(`Saved "${currentWord}" to your wordbook.`, "success");
  updateBoard();
}

guessForm.addEventListener("submit", handleGuess);

hintBtn.addEventListener("click", () => {
  if (!canPlay() || hints.length === 0) return;

  if (revealedHints >= hints.length - 1) {
    setMessage("All hints revealed!");
    return;
  }

  revealedHints += 1;
  setMessage("");
  updateBoard();
  hintBox.scrollTop = hintBox.scrollHeight;
});

giveUpBtn.addEventListener("click", () => {
  if (!canPlay()) return;
  if (!confirm("Give up on this word? Your streak will reset.")) return;
  endGame("You gave up.");
});

resetBtn.addEventListener("click", resetGame);

difficulty.addEventListener("change", () => {
  const hasProgress = !isGameOver && (score > 0 || guesses.length > 0);
  if (
    hasProgress &&
    !confirm("Changing difficulty starts a new game and resets your score. Continue?")
  ) {
    difficulty.value = activeDifficulty;
    return;
  }
  activeDifficulty = difficulty.value;
  resetGame();
});

saveWordBtn.addEventListener("click", handleSaveWord);

nextWordBtn.addEventListener("click", () => {
  currentWordIndex += 1;
  if (currentWordIndex >= words.length) {
    loadWords();
  } else {
    startWord();
  }
});

modalSaveBtn.addEventListener("click", handleSaveWord);

modalRestartBtn.addEventListener("click", () => {
  modal.close();
  resetGame();
});

wordbookOpenBtn.addEventListener("click", () => {
  renderWordbook();
  wordbookModal.showModal();
});

wordbookClearBtn.addEventListener("click", () => {
  if (!wordbook.length || !confirm("Clear all saved words?")) return;
  clearWordbook();
  updateBoard();
});

wordbookCloseBtn.addEventListener("click", () => wordbookModal.close());

document.addEventListener("keydown", (event) => {
  if (event.key !== "9") return;
  if (event.target.matches("input, select, textarea")) return;

  const gameContainer = document.querySelector(".game-layout .container");
  if (!gameContainer || gameContainer.querySelector(".yuyu-gif")) return;

  const gif = document.createElement("img");
  gif.src = "Images/yuyulick.gif";
  gif.alt = "";
  gif.className = "yuyu-gif";
  gameContainer.appendChild(gif);

  setTimeout(() => gif.remove(), 3000);
});

resetGame();

// "Like I care! I'm the fairy who shall soon lord over Gensokyo! I can go anywhere and do anything I want!" -Cirno (HSiFS).
