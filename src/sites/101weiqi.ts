import { normalizeSpeechText, parseGoPoint } from "../common";
import type { SpeechLanguage } from "../language";

export const weiqi101Hostnames = new Set(["101weiqi.com", "www.101weiqi.com", "101weiqi.cn", "www.101weiqi.cn"]);

type BridgeResponse = { requestId: string; ok: boolean; error?: string };
let lastError: string | undefined;

export function install101WeiqiBridge(): void {
  if (document.querySelector("script[data-voice-go-101weiqi-bridge]")) return;
  const bridge = document.createElement("script");
  bridge.dataset.voiceGo101weiqiBridge = "true";
  bridge.src = chrome.runtime.getURL("101weiqi-bridge.js");
  bridge.onload = () => bridge.remove();
  (document.head ?? document.documentElement).appendChild(bridge);
}

function sendBridgeRequest(detail: Record<string, unknown>): BridgeResponse | undefined {
  const requestId = `${Date.now()}-${Math.random()}`;
  let response: BridgeResponse | undefined;
  const onResponse = (event: Event) => {
    const result = (event as CustomEvent<BridgeResponse>).detail;
    if (result?.requestId === requestId) response = result;
  };
  window.addEventListener("voice-go-101weiqi-result", onResponse);
  window.dispatchEvent(new CustomEvent("voice-go-101weiqi-put", { detail: { ...detail, requestId } }));
  window.setTimeout(() => window.removeEventListener("voice-go-101weiqi-result", onResponse), 300);
  if (!response) lastError = "il ponte della pagina non ha risposto";
  else lastError = response.ok ? undefined : response.error ?? "API non disponibile";
  return response;
}

export function handle101WeiqiTranscript(transcript: string, language: SpeechLanguage): string {
  const normalized = normalizeSpeechText(transcript);
  if (normalized === "play") {
    const response = sendBridgeRequest({ action: "play" });
    return response?.ok
      ? "Avvio Play su 101weiqi."
      : `Non riesco ad avviare Play: ${lastError ?? "pulsante non disponibile"}.`;
  }
  if (/^(next|next problem)$/.test(normalized)) {
    const response = sendBridgeRequest({ action: "next" });
    return response?.ok
      ? "Apro il problema successivo."
      : `Non riesco ad aprire il problema successivo: ${lastError ?? "funzione non disponibile"}.`;
  }

  const point = parseGoPoint(transcript, language);
  if (!point) return `Ho sentito “${transcript}”, ma non riconosco un’intersezione Go. Prova “acca otto” o “H8”.`;
  const fileIndex = "ABCDEFGHJKLMNOPQRST".toLowerCase().indexOf(point.file);
  const page = window as Window & { qqdata?: { lu?: number | string } };
  const parsedSize = Number(page.qqdata?.lu);
  const size = [9, 13, 19].includes(parsedSize) ? parsedSize : 19;
  if (fileIndex < 0 || fileIndex >= size || point.rank < 1 || point.rank > size) {
    return `Ho riconosciuto ${point.file.toUpperCase()}${point.rank}, ma è fuori dalla griglia ${size}×${size}.`;
  }
  const response = sendBridgeRequest({ fileIndex, rank: point.rank });
  return response?.ok
    ? `Ho sentito “${transcript}”: comando inviato ${point.file.toUpperCase()}${point.rank}.`
    : `Ho riconosciuto ${point.file.toUpperCase()}${point.rank}, ma 101weiqi non ha eseguito la mossa: ${lastError ?? "risposta del ponte assente"}.`;
}
