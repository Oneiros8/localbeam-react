;(window as any).global = window;
import React, { useEffect, useState } from "react";
import { PeerManager, SignalingClient } from "localbeam";

function App() {
  const [clientId] = useState(
    "react-client-" + Math.floor(Math.random() * 1000)
  );
  const [peerManager, setPeerManager] = useState<PeerManager | null>(null);
  const [connectedPeers, setConnectedPeers] = useState<string[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const signaling = new SignalingClient(clientId, {
      baseUrl: "http://localhost:3001",
    });
    const manager = new PeerManager(signaling, clientId);
    setPeerManager(manager);

    signaling.connect();
    signaling.on("open", () => setIsConnected(true));
    signaling.on("close", () => setIsConnected(false));

    manager.on("peer-list", (peers: string[]) => {
      const others = peers.filter((p) => p !== clientId);
      setConnectedPeers(others);

      // Only smaller ID initiates the connection
      others.forEach((peerId) => {
        if (clientId < peerId && !(manager as any).connectedPeers?.has(peerId)) {
          console.log(`[AutoConnect] ${clientId} initiating connection to ${peerId}`);
          manager.createConnection(peerId);
        } else {
          console.log(`[AutoConnect] ${clientId} waiting for ${peerId} to initiate`);
        }
      });
    });

    manager.on("peer-connected", (peerId: string) => {
      console.log(`[DataChannel] Connected to ${peerId}`);
      setMessages((prev) => [...prev, `Connected to ${peerId}`]);
    });

    //Handle incoming data (text, JSON file payloads, binary)
    manager.on("data", async (_peerId: string, data: any) => {
      try {
        // Case 1: structured file payload (JSON)
        if (data && typeof data === "object" && data.type === "file" && data.data) {
          const arrayBuffer =
            data.data instanceof ArrayBuffer
              ? data.data
              : new TextEncoder().encode(data.data).buffer;

          const blob = new Blob([arrayBuffer], { type: data.mime || "application/octet-stream" });
          const url = URL.createObjectURL(blob);
          console.log(`[DataChannel] Received file: ${data.name}`);

          setMessages((prev) => [
            ...prev,
            `Received file "${data.name}" (${data.size} bytes)`,
          ]);

          // ✅ Auto-download file
          const a = document.createElement("a");
          a.href = url;
          a.download = data.name || `received-${Date.now()}.bin`;
          a.click();
          return;
        }

        // Case 2: plain text
        if (typeof data === "string") {
          console.log(`[DataChannel] 📩 Received text: ${data}`);
          setMessages((prev) => [...prev, `${data}`]);
          return;
        }

        // Case 3: raw ArrayBuffer (binary or UTF-8 text)
        if (data instanceof ArrayBuffer) {
          const text = new TextDecoder().decode(data);
          const looksLikeText = /^[\x09\x0A\x0D\x20-\x7E]*$/.test(text.slice(0, 50));

          if (looksLikeText) {
            console.log(`[DataChannel] Received text buffer: ${text}`);
            setMessages((prev) => [...prev, `${text}`]);
          } else {
            const blob = new Blob([data]);
            const url = URL.createObjectURL(blob);
            const filename = `received-${Date.now()}.bin`;
            console.log(`[DataChannel] Received binary data (saved as ${filename})`);
            setMessages((prev) => [...prev, `Received binary data → ${filename}`]);

            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            a.click();
          }
          return;
        }

        // Case 4: Blob (direct)
        if (data instanceof Blob) {
          const url = URL.createObjectURL(data);
          const name = `received-${Date.now()}.bin`;
          console.log(`[DataChannel] Received Blob`);
          setMessages((prev) => [...prev, `Received Blob → ${name}`]);

          const a = document.createElement("a");
          a.href = url;
          a.download = name;
          a.click();
          return;
        }

        console.log(`[DataChannel] Unknown data type`, data);
        setMessages((prev) => [...prev, `[Unknown data type]`]);
      } catch (err) {
        console.error("Error processing incoming data:", err);
      }
    });

    return () => manager.closeAll();
  }, [clientId]);

  /** Send Text Message */
  const sendMessage = () => {
    if (!peerManager || connectedPeers.length === 0 || !input.trim()) return;
    const msg = `${clientId}: ${input}`;
    console.log(`[DataChannel] Sending: ${msg}`);
    setMessages((prev) => [...prev, `${msg}`]);
    connectedPeers.forEach((p) => peerManager.send(p, msg));
    setInput("");
  };

    /** Send File with Metadata */
  const sendFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!peerManager || connectedPeers.length === 0) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const arrayBuffer = await file.arrayBuffer();
    const payload = {
      type: "file",
      name: file.name,
      mime: file.type,
      size: file.size,
      data: Array.from(new Uint8Array(arrayBuffer)),
    };

    console.log(`[DataChannel] Sending file: ${file.name} (${file.size} bytes)`);
    setMessages((prev) => [
      ...prev,
      `Sending file "${file.name}" (${file.size} bytes)`,
    ]);

    connectedPeers.forEach((p) => peerManager.send(p, payload as any));

    e.target.value = "";
  };


  return (
    <div style={{ padding: 20, fontFamily: "sans-serif" }}>
      <h2>
        📡 LocalBeam React Demo{" "}
        <span
          style={{
            color: isConnected ? "green" : "red",
            fontSize: "0.8em",
            marginLeft: 10,
          }}
        >
          {isConnected ? "Connected" : "Disconnected"}
        </span>
      </h2>

      <p>
        Client ID: <strong>{clientId}</strong>
      </p>
      <p>Connected Peers: {connectedPeers.join(", ") || "None"}</p>

      <div style={{ marginTop: 20 }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          style={{ padding: 5, width: "60%" }}
        />
        <button onClick={sendMessage} style={{ marginLeft: 10, padding: 5 }}>
          Send
        </button>
        <input type="file" onChange={sendFile} style={{ marginLeft: 10 }} />
      </div>

      <div style={{ marginTop: 30 }}>
        <h4>Messages & Files</h4>
        <pre
          style={{
            background: "#111",
            color: "#0f0",
            padding: 10,
            borderRadius: 5,
            height: 250,
            overflowY: "auto",
            whiteSpace: "pre-wrap",
          }}
        >
          {messages.join("\n")}
        </pre>
      </div>
    </div>
  );
}

export default App;
