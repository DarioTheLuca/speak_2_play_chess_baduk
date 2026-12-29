# Speak 2 Play: Chess & Baduk

A TypeScript browser extension for controlling chess and Go boards with voice commands. It supports Lichess and Chess.com for chess, plus Online Go Server (OGS) and 101weiqi for Go. The extension runs in Chrome and Microsoft Edge.

## How it works

1. The content script detects which supported site is open and starts browser speech recognition in the language selected in the extension popup. Italian and English are supported; the selection is saved between popup and page sessions.
2. Shared utilities normalize the transcript and use language-specific letter and number mappings to parse chess squares or Go coordinates.
3. A site-specific adapter handles the command for the active site:
   - **Lichess** and **Chess.com**: click the source square and then the destination square, for example, “e4 in e5”.
   - **OGS**: place one stone at the spoken Go coordinate, for example, “H8” or “acca otto”.
   - **101weiqi**: send one Go coordinate to the page's board API. The board size is read from the problem page (9×9, 13×13, or 19×19). The commands “play” and “next” click the corresponding problem controls.
4. The popup reports the latest command result and includes microphone input diagnostics.

Go coordinates use the standard column labels A–T with I omitted, and row numbers beginning at 1. For 101weiqi, the coordinate is converted to the page's zero-based board indices before it is sent to the site API.

The 101weiqi page API lives in the page's JavaScript context, while the extension content script runs in an isolated context. `public/101weiqi-bridge.js` is injected into the page to connect the site adapter to that API.

## Project structure

- `src/content.ts` selects the site adapter and manages speech recognition, extension messages, and audio diagnostics.
- `src/common.ts` contains shared transcript parsing and chess board interaction.
- `src/sites/lichess.ts`, `src/sites/chesscom.ts`, `src/sites/ogs.ts`, and `src/sites/101weiqi.ts` contain site-specific command handling.
- `public/101weiqi-bridge.js` connects the 101weiqi adapter to the page's own board API.
- `dist/` is the generated extension build and is not committed.

## Build

Install Node.js LTS, then run:

```sh
npm install
npm run build
```

## Load the extension

1. Open `chrome://extensions` in Chrome or `edge://extensions` in Microsoft Edge.
2. Enable **Developer mode**.
3. Choose **Load unpacked** and select the project's `dist` folder.
4. Reload the game page after loading or updating the extension, then open the extension popup and start listening.

Speech recognition and microphone access depend on browser support and permissions. Check the board after each voice command.
