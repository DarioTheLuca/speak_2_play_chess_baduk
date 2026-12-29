import { handleChessTranscript } from "../common";
import type { SpeechLanguage } from "../language";

export const lichessHostnames = new Set(["lichess.org", "www.lichess.org"]);

export function handleLichessTranscript(transcript: string, language: SpeechLanguage, setMessage: (message: string) => void): string {
  return handleChessTranscript(transcript, "cg-board", language, setMessage);
}
