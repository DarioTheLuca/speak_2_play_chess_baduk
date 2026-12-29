import { parseGoPoint } from "../common";
import type { SpeechLanguage } from "../language";

export const ogsHostnames = new Set(["online-go.com", "www.online-go.com"]);

type Board = { target: HTMLElement; rect: DOMRect; grid?: { left: number; top: number; right: number; bottom: number } };

function findBoard(): Board | null {
  const marked = Array.from(document.querySelectorAll<HTMLElement>('[data-pointers-bound="true"]'));
  const rendered = Array.from(document.querySelectorAll<HTMLElement>("canvas, svg"))
    .map((element) => element.parentElement ?? element);
  const candidates = [...new Set([...marked, ...rendered])]
    .map((target) => ({ target, rect: target.getBoundingClientRect() }))
    .filter(({ rect }) => rect.width >= 180 && rect.height >= 180 && rect.width / rect.height > 0.72 && rect.width / rect.height < 1.38)
    .sort((a, b) => b.rect.width * b.rect.height - a.rect.width * a.rect.height);
  const board = candidates[0];
  if (!board) return null;

  const svgElement = board.target.matches("svg") ? board.target : board.target.querySelector("svg");
  const svg = svgElement as SVGSVGElement | null;
  if (!svg) return board;
  const verticalXs: number[] = [];
  const horizontalYs: number[] = [];
  for (const line of Array.from(svg.querySelectorAll("line"))) {
    const x1 = Number(line.getAttribute("x1"));
    const x2 = Number(line.getAttribute("x2"));
    const y1 = Number(line.getAttribute("y1"));
    const y2 = Number(line.getAttribute("y2"));
    if (![x1, x2, y1, y2].every(Number.isFinite)) continue;
    if (Math.abs(x1 - x2) < 0.01) verticalXs.push(x1);
    if (Math.abs(y1 - y2) < 0.01) horizontalYs.push(y1);
  }
  if (verticalXs.length < 15 || horizontalYs.length < 15) return board;
  const viewBox = svg.viewBox.baseVal;
  if (!viewBox.width || !viewBox.height) return board;
  const svgRect = svg.getBoundingClientRect();
  const left = svgRect.left + ((Math.min(...verticalXs) - viewBox.x) / viewBox.width) * svgRect.width;
  const right = svgRect.left + ((Math.max(...verticalXs) - viewBox.x) / viewBox.width) * svgRect.width;
  const top = svgRect.top + ((Math.min(...horizontalYs) - viewBox.y) / viewBox.height) * svgRect.height;
  const bottom = svgRect.top + ((Math.max(...horizontalYs) - viewBox.y) / viewBox.height) * svgRect.height;
  return { ...board, grid: { left, top, right, bottom } };
}

function clickPoint(file: string, rank: number): boolean {
  const board = findBoard();
  if (!board) return false;
  const fileIndex = "ABCDEFGHJKLMNOPQRST".toLowerCase().indexOf(file);
  const boardSize = 19;
  if (fileIndex < 0 || fileIndex >= boardSize || rank < 1 || rank > boardSize) return false;
  const inset = board.rect.width * 0.05;
  const left = board.grid?.left ?? board.rect.left + inset;
  const right = board.grid?.right ?? board.rect.right - inset;
  const top = board.grid?.top ?? board.rect.top + inset;
  const bottom = board.grid?.bottom ?? board.rect.bottom - inset;
  const x = left + (fileIndex / (boardSize - 1)) * (right - left);
  const y = top + ((boardSize - rank) / (boardSize - 1)) * (bottom - top);
  const target = board.target;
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

export function handleOgsTranscript(transcript: string, language: SpeechLanguage): string {
  const point = parseGoPoint(transcript, language);
  if (!point) return `Ho sentito “${transcript}”, ma non riconosco un’intersezione Go. Prova “acca otto” o “H8”.`;
  if (!clickPoint(point.file, point.rank)) return `Ho riconosciuto ${point.file.toUpperCase()}${point.rank}, ma non trovo la scacchiera di OGS.`;
  return `Ho sentito “${transcript}”: comando inviato ${point.file.toUpperCase()}${point.rank}.`;
}
