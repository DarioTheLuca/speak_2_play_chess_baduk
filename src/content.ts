import { handleChessComTranscript, chessComHostnames } from "./sites/chesscom";
import { handleLichessTranscript, lichessHostnames } from "./sites/lichess";
import { handleOgsTranscript, ogsHostnames } from "./sites/ogs";
import { handle101WeiqiTranscript, install101WeiqiBridge, weiqi101Hostnames } from "./sites/101weiqi";
import { getSpeechLanguage, speechRecognitionLocale, type SpeechLanguage } from "./language";

type RecognitionResult = { results: { [index: number]: { [index: number]: { transcript: string } }; length: number } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResult) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
type RecognitionConstructor = new () => Recognition;

const speechWindow = window as Window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
const SpeechRecognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
let recognition: Recognition | undefined;
let listening = false;
let message = "Pronto.";
let audioStream: MediaStream | undefined;
let audioContext: AudioContext | undefined;
let audioDevice = "non verificato";
let audioLevel = 0;
let audioError = "";
let audioFrame = 0;
let speechLanguage: SpeechLanguage = "it";

const hostname = location.hostname;
const site = lichessHostnames.has(hostname)
  ? "lichess"
  : chessComHostnames.has(hostname)
    ? "chesscom"
    : ogsHostnames.has(hostname)
      ? "ogs"
      : weiqi101Hostnames.has(hostname)
        ? "101weiqi"
        : "unknown";
const gameMode = site === "ogs" || site === "101weiqi" ? "go" : "chess";

if (site === "101weiqi") install101WeiqiBridge();

function applySpeechLanguage(value: unknown): void {
  const nextLanguage = getSpeechLanguage(value);
  if (nextLanguage === speechLanguage) return;
  const shouldResume = listening;
  if (shouldResume) {
    listening = false;
    recognition?.stop();
  }
  speechLanguage = nextLanguage;
  if (shouldResume) start();
}

void chrome.storage.local.get({ speechLanguage: "it" }).then((stored) => {
  applySpeechLanguage(stored.speechLanguage);
});
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.speechLanguage) applySpeechLanguage(changes.speechLanguage.newValue);
});

function handleTranscript(transcript: string): void {
  switch (site) {
    case "lichess":
      message = handleLichessTranscript(transcript, speechLanguage, (nextMessage) => { message = nextMessage; });
      return;
    case "chesscom":
      message = handleChessComTranscript(transcript, speechLanguage, (nextMessage) => { message = nextMessage; });
      return;
    case "ogs":
      message = handleOgsTranscript(transcript, speechLanguage);
      return;
    case "101weiqi":
      message = handle101WeiqiTranscript(transcript, speechLanguage);
      return;
    default:
      message = "Apri una partita su Lichess, Chess.com, OGS o 101weiqi.";
  }
}

function start(): void {
  if (!SpeechRecognition) {
    message = "Il riconoscimento vocale non è disponibile. Usa Chrome o Edge.";
    return;
  }
  recognition = new SpeechRecognition();
  recognition.lang = speechRecognitionLocale[speechLanguage];
  recognition.continuous = true;
  recognition.interimResults = false;
  const activeRecognition = recognition;
  activeRecognition.onresult = (event) => {
    const result = event.results[event.results.length - 1];
    const transcript = result?.[0]?.transcript?.trim() ?? "";
    if (!transcript) {
      message = "Non ho riconosciuto parole dalla voce. Prova a dire “di uno in e uno” più vicino al microfono.";
      return;
    }
    handleTranscript(transcript);
  };
  activeRecognition.onerror = (event) => {
    if (event.error === "not-allowed") message = "Consenti l’accesso al microfono nel browser.";
    else if (event.error === "no-speech") message = "Non ho rilevato voce. Prova a dire “di uno in e uno”.";
    else message = `Errore audio: ${event.error}.`;
  };
  activeRecognition.onend = () => {
    if (listening && recognition === activeRecognition) {
      try { activeRecognition.start(); } catch { /* Il browser può rifiutare un riavvio ravvicinato. */ }
    }
  };
  listening = true;
  message = "In ascolto…";
  try { activeRecognition.start(); } catch {
    listening = false;
    message = "Impossibile avviare il microfono. Riprova.";
  }
}

chrome.runtime.onMessage.addListener((request: { type: string; language?: unknown }, _sender, sendResponse) => {
  if (request.type === "set-language") {
    applySpeechLanguage(request.language);
    sendResponse({ language: speechLanguage });
    return;
  }
  if (request.type === "status") {
    sendResponse({ listening, message, mode: gameMode, audioDevice, audioLevel, audioError });
    return;
  }
  if (request.type === "audio-start") {
    void (async () => {
      try {
        audioError = "";
        audioStream?.getTracks().forEach((track) => track.stop());
        audioContext?.close();
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const track = audioStream.getAudioTracks()[0];
        const devices = await navigator.mediaDevices.enumerateDevices();
        const device = devices.find((item) => item.kind === "audioinput" && item.deviceId === track?.getSettings().deviceId);
        audioDevice = device?.label || track?.label || "dispositivo predefinito";
        audioContext = new AudioContext();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 512;
        audioContext.createMediaStreamSource(audioStream).connect(analyser);
        const samples = new Uint8Array(analyser.fftSize);
        const measure = () => {
          if (!audioStream?.active) return;
          analyser.getByteTimeDomainData(samples);
          let sum = 0;
          for (const sample of samples) {
            const centered = (sample - 128) / 128;
            sum += centered * centered;
          }
          audioLevel = Math.min(100, Math.round(Math.sqrt(sum / samples.length) * 250));
          audioFrame = requestAnimationFrame(measure);
        };
        measure();
      } catch (error) {
        audioDevice = "non disponibile";
        audioError = error instanceof Error && error.name === "NotAllowedError"
          ? "Edge ha negato l’accesso al microfono per questo sito."
          : error instanceof Error ? error.message : String(error);
      }
      sendResponse({ audioDevice, audioLevel, audioError });
    })();
    return true;
  }
  if (request.type === "audio-stop") {
    cancelAnimationFrame(audioFrame);
    audioStream?.getTracks().forEach((track) => track.stop());
    audioStream = undefined;
    void audioContext?.close();
    audioContext = undefined;
    audioLevel = 0;
    audioDevice = "non verificato";
    audioError = "";
    sendResponse({ audioDevice, audioLevel, audioError });
    return;
  }
  if (request.type === "toggle") {
    if (listening) {
      listening = false;
      recognition?.stop();
      message = "Ascolto fermato.";
    } else start();
    sendResponse({ listening, message, mode: gameMode });
  }
});
