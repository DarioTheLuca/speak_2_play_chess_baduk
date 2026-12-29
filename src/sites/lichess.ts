import { handleChessTranscript } from "../common";

export const lichessHostnames = new Set(["lichess.org", "www.lichess.org"]);

export function handleLichessTranscript(transcript: string, setMessage: (message: string) => void): string {
  return handleChessTranscript(transcript, "cg-board", setMessage);
}
