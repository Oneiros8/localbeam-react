# LocalBeam React Demo (React + TypeScript + Vite)

This repository is a small demo app that demonstrates peer-to-peer messaging and file transfer using LocalBeam (WebRTC data channels via bonjour). It includes a tiny signaling server (`server.js`) used for local peer discovery.

What this project contains

- A React + TypeScript + Vite client app in `src/` that can send/receive text and files over P2P data channels.
- A simple signaling server `server.js` in the project root used to broker initial peer discovery (required to connect two local clients).

Prerequisites

- Node.js (16+ recommended) and npm installed.
- No special global dependencies are required.

Quick local run (Windows / PowerShell)

1. Install dependencies in the project root:

```powershell
npm install
```

2. Open three terminals (PowerShell) in the project root.

3. In the first terminal start the signaling server:

```powershell
node server.js
```

This starts the local signaling server (the app expects it at `http://localhost:3001`). Keep this running while you test.

4. In the other two terminals start two client instances. You can either run the default dev command twice and accept different ports, or explicitly set ports:

Option A — run twice and accept prompts (Vite will choose different ports):

```powershell
npm run dev
# open a second terminal and run again
npm run dev
```

Option B — run two dev servers on explicit ports:

```powershell
npm run dev -- --port 5173
npm run dev -- --port 5174
```

5. Open both client URLs in your browser (one per dev server). The two clients will discover each other via the signaling server and automatically connect.

What you can do from the UI

- Send and receive text messages between the two clients.
- Send files. Files are sent with metadata (name, mime, size) and reconstructed on the receiver as a Blob. The UI will trigger a download for received files.

Notes and troubleshooting

- The signaling server (`server.js`) must be running before starting the clients, otherwise the peers won't be able to discover each other.
- If a file appears as garbled text in the UI, the receiver may have attempted to display binary data as text. The client code should create a Blob from received binary (ArrayBuffer/Uint8Array) and trigger a file download. See `src/App.tsx` for the file handling and automatic download behavior.
- If the clients don't appear in the peer list, check the server console for errors and ensure nothing else is blocking ports (firewall, other servers). Refreshing the clients work!

Advanced: preserving filenames and MIME types

The demo sends file metadata with the payload (type, name, mime, size) and an array of bytes. The receiver reconstructs a Blob using that MIME and triggers a download using the original filename when available.

Enjoy testing local P2P messaging and file transfers!
