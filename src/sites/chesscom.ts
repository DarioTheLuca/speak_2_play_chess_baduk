import { handleChessTranscript } from "../common";
import type { SpeechLanguage } from "../language";

export const chessComHostnames = new Set(["chess.com", "www.chess.com"]);

export function handleChessComTranscript(transcript: string, language: SpeechLanguage, setMessage: (message: string) => void): string {
  return handleChessTranscript(transcript, "wc-chess-board", language, setMessage);
}
