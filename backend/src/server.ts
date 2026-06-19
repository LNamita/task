/**
 * Entry point: an HTTP server (health check) with a WebSocket server attached.
 *
 * Flow:
 *   - Client opens one WebSocket connection and keeps it open.
 *   - Client sends a "generate" message -> server streams 3 cards one-by-one.
 *   - In "failure" mode, card 3 fails on purpose; cards 1 & 2 stay visible.
 *   - Client sends a "retry" message on the SAME connection -> server
 *     regenerates only the failed card and then completes.
 */

import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import { WebSocketServer, WebSocket } from "ws";

import { generateCard, isUsingGemini } from "./cardGenerator.js";
import type { ClientMessage, ServerMessage } from "./types.js";

const PORT = Number(process.env.PORT) || 4000;
const TOTAL_CARDS = 3;
/** Artificial pause so the one-by-one streaming is visible in the UI. */
const STREAM_DELAY_MS = 900;

const app = express();
app.use(cors());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", aiProvider: isUsingGemini() ? "gemini" : "mock" });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

/** Send a typed, JSON-encoded message if the socket is still open. */
function send(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Stream the given card indices to the client one at a time.
 * Returns early (without a "complete" event) as soon as a card fails.
 */
async function streamCards(
  ws: WebSocket,
  topic: string,
  mode: "success" | "failure",
  indices: number[],
): Promise<void> {
  for (const index of indices) {
    send(ws, {
      type: "status",
      index,
      total: TOTAL_CARDS,
      message: `Generating card ${index + 1} of ${TOTAL_CARDS}…`,
    });

    await delay(STREAM_DELAY_MS);

    // Intentional failure for the final card when testing failure mode.
    if (mode === "failure" && index === TOTAL_CARDS - 1) {
      send(ws, {
        type: "error",
        index,
        message:
          "Card 3 failed to generate (simulated failure). Click Retry to try again.",
      });
      return;
    }

    try {
      const card = await generateCard(topic, index, TOTAL_CARDS);
      send(ws, { type: "card", card });
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown error";
      send(ws, {
        type: "error",
        index,
        message: `Card ${index + 1} failed to generate: ${reason}`,
      });
      return;
    }
  }

  send(ws, {
    type: "complete",
    message: "All 3 cards generated successfully! 🎉",
  });
}

wss.on("connection", (ws) => {
  console.log("Client connected");

  ws.on("message", async (raw) => {
    let message: ClientMessage;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      send(ws, { type: "error", index: -1, message: "Invalid message format." });
      return;
    }

    const topic = "topic" in message ? message.topic?.trim() : "";
    if (!topic) {
      send(ws, { type: "error", index: -1, message: "Please enter a topic." });
      return;
    }

    if (message.type === "generate") {
      await streamCards(ws, topic, message.mode, [0, 1, 2]);
    } else if (message.type === "retry") {
      // Retry regenerates only the requested card, always in success mode.
      await streamCards(ws, topic, "success", [message.index]);
    }
  });

  ws.on("close", () => console.log("Client disconnected"));
  ws.on("error", (err) => console.error("WebSocket error:", err.message));
});

server.listen(PORT, () => {
  const provider = isUsingGemini() ? "Gemini" : "Mock (no GEMINI_API_KEY set)";
  console.log(`🚀 Server listening on http://localhost:${PORT}`);
  console.log(`   WebSocket endpoint: ws://localhost:${PORT}`);
  console.log(`   AI provider: ${provider}`);
});
