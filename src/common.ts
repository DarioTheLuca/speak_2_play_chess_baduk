import { chessFileNames, goFileNames, numberWords, type SpeechLanguage } from "./language";

export function normalizeSpeechText(text: string): string {
  return text.toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/\p{P}+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseChessSquares(text: string, language: SpeechLanguage): string[] {
  const fileNames = chessFileNames[language];
  const languageNumbers = numberWords[language];
  const normalized = normalizeSpeechText(text);
  const files = Object.keys(fileNames).join("|");
  const rankWords = Object.keys(languageNumbers).filter((word) => languageNumbers[word] <= 8).join("|");
  const ranks = `1|2|3|4|5|6|7|8|${rankWords}`;
  const pattern = new RegExp(`\\b(${files}|[a-h])\\s*(${ranks})\\b`, "g");
  return [...normalized.matchAll(pattern)].map((match) => {
    const file = fileNames[match[1]] ?? match[1];
    const rank = languageNumbers[match[2]]?.toString() ?? match[2];
    return `${file}${rank}`;
  });
}

export type GoPoint = { file: string; rank: number };

export function parseGoPoint(text: string, language: SpeechLanguage): GoPoint | null {
  const fileNames = goFileNames[language];
  const languageNumbers = numberWords[language];
  const normalized = normalizeSpeechText(text);
  const files = Object.keys(fileNames).join("|");
  const ranks = `19|18|17|16|15|14|13|12|11|10|[1-9]|${Object.keys(languageNumbers).join("|")}`;
  const pattern = new RegExp(`\\b(${files}|[a-hj-t])\\s*(${ranks})\\b`, "g");
  for (const match of normalized.matchAll(pattern)) {
    const file = fileNames[match[1]] ?? match[1];
    const rank = languageNumbers[match[2]] ?? Number(match[2]);
    if (rank >= 1 && rank <= 19) return { file, rank };
  }
  return null;
}

function isBlackOrientation(board: Element): boolean {
  return board.classList.contains("orientation-black") ||
    board.classList.contains("flipped") ||
    board.closest(".board")?.classList.contains("flipped") === true ||
    board.getAttribute("orientation") === "black";
}

function clickChessSquare(board: HTMLElement, square: string): boolean {
  const rect = board.getBoundingClientRect();
  if (!rect.width || !rect.height) return false;
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const flipped = isBlackOrientation(board);
  const col = flipped ? 7 - file : file;
  const row = flipped ? rank : 7 - rank;
  const x = rect.left + ((col + 0.5) * rect.width) / 8;
  const y = rect.top + ((row + 0.5) * rect.height) / 8;
  const target = document.elementFromPoint(x, y) ?? board;
  target.dispatchEvent(new PointerEvent("pointerdown", {
    bubbles: true, cancelable: true, view: window, clientX: x, clientY: y,
    button: 0, buttons: 1, pointerId: 1, pointerType: "mouse", isPrimary: true,
  }));
  target.dispatchEvent(new MouseEvent("mousedown", {
    bubbles: true, cancelable: true, view: window, clientX: x, clientY: y,
    button: 0, buttons: 1,
  }));
  target.dispatchEvent(new PointerEvent("pointerup", {
    bubbles: true, cancelable: true, view: window, clientX: x, clientY: y,
    button: 0, buttons: 0, pointerId: 1, pointerType: "mouse", isPrimary: true,
  }));
  target.dispatchEvent(new MouseEvent("mouseup", {
    bubbles: true, cancelable: true, view: window, clientX: x, clientY: y,
    button: 0, buttons: 0,
  }));
  target.dispatchEvent(new MouseEvent("click", {
    bubbles: true, cancelable: true, view: window, clientX: x, clientY: y,
    button: 0, buttons: 0,
  }));
  return true;
}

export function handleChessTranscript(
  transcript: string,
  boardSelector: string,
  language: SpeechLanguage,
  setMessage: (message: string) => void,
): string {
  const squares = parseChessSquares(transcript, language);
  if (squares.length < 2) {
    const found = squares.length === 0
      ? "Non riconosco nessuna casa."
      : `Ho riconosciuto ${squares[0]}, ma manca la seconda casa.`;
    return `Ho sentito “${transcript}”. ${found} Pronuncia lettera e numero, per esempio “di uno in e uno”.`;
  }
  const move = [squares[squares.length - 2], squares[squares.length - 1]] as const;
  const board = document.querySelector<HTMLElement>(boardSelector);
  if (!board) return "Non trovo la scacchiera in questa pagina.";
  clickChessSquare(board, move[0]);
  window.setTimeout(() => {
    clickChessSquare(board, move[1]);
    setMessage(`Ho sentito “${transcript}”: comando inviato ${move[0]} → ${move[1]}.`);
  }, 120);
  return `Ho sentito “${transcript}”: invio ${move[0]} → ${move[1]}…`;
}
