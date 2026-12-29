(() => {
  if (window.__voiceGo101weiqiBridge) return;
  window.__voiceGo101weiqiBridge = true;

  window.addEventListener("voice-go-101weiqi-put", (event) => {
    const { requestId, fileIndex, rank, action } = event.detail || {};
    let response = { requestId, ok: false, error: "API 101weiqi non disponibile" };
    try {
      const board = document.querySelector("#qipan");
      const appRoot = board?.closest("[x-data]");
      const stack = appRoot?._x_dataStack;
      const app = stack?.[0];
      if (action === "play") {
        const boardRect = board?.getBoundingClientRect();
        const playControl = Array.from(document.querySelectorAll("button, [role='button'], a, [tabindex], [onclick], div, span"))
          .filter((element) => {
            const label = (element.getAttribute("aria-label") || element.textContent || "").trim().toLowerCase();
            if (label !== "play" || element.getClientRects().length === 0) return false;
            const rect = element.getBoundingClientRect();
            const link = element.closest("a");
            // Ignore the global navigation link; keep the Play control beside the problem board.
            return (!boardRect || rect.left >= boardRect.left - 12) &&
              !(link && /\/play\/room\/?(?:[?#].*)?$/.test(link.href));
          })
          .map((element) => element.closest("button, [role='button'], [tabindex], [onclick]") || element)
          .sort((a, b) => {
            const rectA = a.getBoundingClientRect();
            const rectB = b.getBoundingClientRect();
            const actionableA = a.matches("button, [role='button'], [tabindex], [onclick]") ? 0 : 1;
            const actionableB = b.matches("button, [role='button'], [tabindex], [onclick]") ? 0 : 1;
            return actionableA - actionableB || rectA.width * rectA.height - rectB.width * rectB.height;
          })[0];
        if (playControl instanceof HTMLElement) {
          playControl.click();
          response = { requestId, ok: true };
        } else {
          response = { requestId, ok: false, error: "Pulsante Play visibile non trovato nel controllo del problema" };
        }
        window.dispatchEvent(new CustomEvent("voice-go-101weiqi-result", { detail: response }));
        return;
      }
      if (action === "next") {
        const nextControl = Array.from(document.querySelectorAll("a, button, [role='button']"))
          .find((element) => {
            const label = (element.getAttribute("aria-label") || element.textContent || "").trim().toLowerCase();
            return label === "next" && element.getClientRects().length > 0;
          });
        if (nextControl instanceof HTMLElement) {
          nextControl.click();
          response = { requestId, ok: true };
        } else {
          response = { requestId, ok: false, error: "Link Next visibile non trovato" };
        }
        window.dispatchEvent(new CustomEvent("voice-go-101weiqi-result", { detail: response }));
        return;
      }
      let controller = app?.doTimuCtrl;
      if ((!controller || controller.isActive === false) && typeof app?.startDoTimu === "function") {
        app.startDoTimu();
        controller = app.doTimuCtrl;
      }
      const qipan = app?.game?.wqp?.qipan;
      if (qipan?.tryPlayAt && Number.isInteger(fileIndex) && Number.isInteger(rank)) {
        // adjust() only moves the candidate by one arrow. tryPlayAt() is the
        // page's actual coordinate entry point and runs its puzzle callback.
        const size = Number(qipan.state?.config?.size) || Number(window.qqdata?.lu) || 19;
        // tryPlayAt consumes logical goban coordinates. 101weiqi applies its
        // own current display rotation when rendering the point, so rotating
        // these coordinates here would move the stone to a different cell.
        const x = fileIndex;
        const y = size - rank;
        if (fileIndex < 0 || fileIndex >= size || rank < 1 || rank > size) {
          response = { requestId, ok: false, error: `Coordinate fuori griglia (${fileIndex + 1},${rank}; ${size}×${size})` };
        } else {
          qipan.tryPlayAt({ x, y, idx: y * size + x });
          response = { requestId, ok: true };
        }
      }
      if (!response.ok && response.error === "API 101weiqi non disponibile") {
        response.error = !board
          ? "Scacchiera #qipan non trovata"
          : !app
            ? "Componente Alpine del gioco non trovato"
            : !controller
              ? "Controller del problema non avviato"
              : `API mossa non disponibile (tryPlayAt: ${typeof qipan?.tryPlayAt})`;
      }
    } catch (error) {
      response.error = error instanceof Error ? error.message : String(error);
    }
    window.dispatchEvent(new CustomEvent("voice-go-101weiqi-result", { detail: response }));
  });
})();
