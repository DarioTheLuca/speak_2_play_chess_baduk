import { handleChessTranscript } from "../common";

export const chessComHostnames = new Set(["chess.com", "www.chess.com"]);

export function handleChessComTranscript(transcript: string, setMessage: (message: string) => void): string {
  return handleChessTranscript(transcript, "wc-chess-board", setMessage);
}
