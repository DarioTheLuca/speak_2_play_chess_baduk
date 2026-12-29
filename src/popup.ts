const button = document.querySelector<HTMLButtonElement>("#toggle")!;
const statusText = document.querySelector<HTMLElement>("#status")!;
const exampleText = document.querySelector<HTMLElement>("#example")!;
const languageSelect = document.querySelector<HTMLSelectElement>("#language")!;
const checkAudioButton = document.querySelector<HTMLButtonElement>("#check-audio")!;
const audioDeviceText = document.querySelector<HTMLElement>("#audio-device")!;
const audioStateText = document.querySelector<HTMLElement>("#audio-state")!;
const audioLevelBar = document.querySelector<HTMLElement>("#audio-level")!;
const audioMeter = document.querySelector<HTMLElement>("#audio-meter")!;
let monitoringAudio = false;
let selectedLanguage: "it" | "en" = "it";
let currentMode: "chess" | "go" = "chess";

function renderExample(): void {
  if (currentMode === "go") {
    exampleText.innerHTML = selectedLanguage === "en"
      ? 'Say one intersection, for example <kbd>H8</kbd> or <kbd>aitch eight</kbd>.'
      : 'Di’ una sola intersezione, per esempio <kbd>H8</kbd> o <kbd>acca otto</kbd>.';
  } else {
    exampleText.innerHTML = selectedLanguage === "en"
      ? 'Say the starting square and destination, for example <kbd>e4 to e5</kbd>.'
      : 'Di’ la casa di partenza e quella di arrivo, per esempio <kbd>e4 in e5</kbd>.';
  }
}

void chrome.storage.local.get({ speechLanguage: "it" }).then((stored) => {
  selectedLanguage = stored.speechLanguage === "en" ? "en" : "it";
  languageSelect.value = selectedLanguage;
  renderExample();
});

languageSelect.addEventListener("change", async () => {
  selectedLanguage = languageSelect.value === "en" ? "en" : "it";
  languageSelect.value = selectedLanguage;
  await chrome.storage.local.set({ speechLanguage: selectedLanguage });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "set-language", language: selectedLanguage });
    } catch { /* The selected language is stored for the next supported page load. */ }
  }
  renderExample();
});

function renderAudio(result: { audioDevice?: string; audioLevel?: number; audioError?: string }) {
  const level = result.audioLevel ?? 0;
  audioDeviceText.textContent = `Microfono: ${result.audioDevice ?? "non verificato"}`;
  audioLevelBar.style.width = `${level}%`;
  audioMeter.setAttribute("aria-valuenow", String(level));
  audioStateText.textContent = result.audioError
    ? result.audioError
    : result.audioDevice === "non verificato"
      ? 'Premi “Verifica microfono” per controllare l’ingresso audio.'
      : level > 2 ? `Ingresso audio attivo · livello ${level}%` : "Microfono collegato · in attesa di audio";
}

checkAudioButton.addEventListener("click", async () => {
  checkAudioButton.disabled = true;
  audioStateText.textContent = "Richiesta accesso al microfono…";
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("Nessuna scheda attiva.");
    const result = await chrome.tabs.sendMessage(tab.id, { type: monitoringAudio ? "audio-stop" : "audio-start" });
    monitoringAudio = !monitoringAudio;
    renderAudio(result);
    checkAudioButton.textContent = "Riprova microfono";
  } catch (error) {
    audioDeviceText.textContent = "Microfono: non verificato";
    audioStateText.textContent = `Impossibile avviare la verifica: ${error instanceof Error ? error.message : String(error)}`;
  } finally {
    checkAudioButton.disabled = false;
  }
});

async function update() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    statusText.textContent = "Apri una partita su Lichess, Chess.com, OGS o 101weiqi.";
    button.disabled = true;
    return;
  }
  try {
    const result = await chrome.tabs.sendMessage(tab.id, { type: "status" });
    renderAudio(result);
    currentMode = result.mode === "go" ? "go" : "chess";
    renderExample();
    button.textContent = result.listening ? "Ferma ascolto" : "Avvia ascolto";
    button.setAttribute("aria-pressed", String(result.listening));
    statusText.textContent = result.message || (result.listening ? "In ascolto…" : "Pronto.");
  } catch {
    statusText.textContent = "Apri e ricarica una pagina di Lichess, Chess.com, OGS o 101weiqi.";
    button.disabled = true;
  }
}

button.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  button.disabled = true;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "set-language", language: selectedLanguage });
    const result = await chrome.tabs.sendMessage(tab.id, { type: "toggle" });
    currentMode = result.mode === "go" ? "go" : "chess";
    renderExample();
    button.textContent = result.listening ? "Ferma ascolto" : "Avvia ascolto";
    button.setAttribute("aria-pressed", String(result.listening));
    statusText.textContent = result.message;
  } catch {
    statusText.textContent = "Ricarica la pagina del gioco e riprova.";
  } finally {
    button.disabled = false;
  }
});

void update();
window.setInterval(() => void update(), 500);
