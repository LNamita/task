/**
 * useCardSocket
 *
 * Owns a single, long-lived WebSocket connection to the backend and exposes
 * a small API for the UI:
 *
 *   - generate(topic, mode) : start streaming a fresh 3-card deck
 *   - retry(index)          : regenerate one failed card on the SAME connection
 *   - reset()               : clear the current deck
 *
 * The connection is opened once on mount and reused for the lifetime of the
 * component. If it drops, it auto-reconnects so Retry keeps working.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CardSlot,
  ClientMessage,
  ConnectionStatus,
  GenerationMode,
  ServerMessage,
} from "../types";

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:4000";
const RECONNECT_DELAY_MS = 1500;

export function useCardSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isUnmounting = useRef(false);

  const [connection, setConnection] = useState<ConnectionStatus>("connecting");
  const [cards, setCards] = useState<CardSlot[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [completeMessage, setCompleteMessage] = useState<string | null>(null);

  // Remember the last topic so Retry can resend it without extra UI state.
  const lastTopic = useRef("");

  /** Upsert a card slot by index, preserving order. */
  const upsertCard = useCallback((slot: CardSlot) => {
    setCards((prev) => {
      const next = prev.filter((c) => c.index !== slot.index);
      next.push(slot);
      return next.sort((a, b) => a.index - b.index);
    });
  }, []);

  const handleMessage = useCallback(
    (message: ServerMessage) => {
      switch (message.type) {
        case "status":
          upsertCard({ index: message.index, status: "loading" });
          break;
        case "card":
          upsertCard({
            index: message.card.index,
            status: "done",
            card: message.card,
          });
          break;
        case "error":
          // index === -1 means a connection-level error (e.g. empty topic).
          if (message.index >= 0) {
            upsertCard({
              index: message.index,
              status: "error",
              error: message.message,
            });
          }
          setIsGenerating(false);
          break;
        case "complete":
          setCompleteMessage(message.message);
          setIsGenerating(false);
          break;
      }
    },
    [upsertCard],
  );

  const connect = useCallback(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    setConnection("connecting");

    ws.onopen = () => setConnection("open");

    ws.onmessage = (event) => {
      try {
        handleMessage(JSON.parse(event.data) as ServerMessage);
      } catch {
        // Ignore malformed frames rather than crashing the UI.
      }
    };

    ws.onclose = () => {
      setConnection("closed");
      if (!isUnmounting.current) {
        reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY_MS);
      }
    };

    ws.onerror = () => ws.close();
  }, [handleMessage]);

  useEffect(() => {
    isUnmounting.current = false;
    connect();
    return () => {
      isUnmounting.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const sendMessage = useCallback((message: ClientMessage): boolean => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
      return true;
    }
    return false;
  }, []);

  const generate = useCallback(
    (topic: string, mode: GenerationMode) => {
      const trimmed = topic.trim();
      if (!trimmed) return;
      lastTopic.current = trimmed;

      // Reset the deck for a fresh run.
      setCards([]);
      setCompleteMessage(null);
      setIsGenerating(true);

      sendMessage({ type: "generate", topic: trimmed, mode });
    },
    [sendMessage],
  );

  const retry = useCallback(
    (index: number) => {
      if (!lastTopic.current) return;
      setIsGenerating(true);
      // Clear the error so the slot shows a loading state again.
      upsertCard({ index, status: "loading" });
      sendMessage({ type: "retry", topic: lastTopic.current, index });
    },
    [sendMessage, upsertCard],
  );

  const reset = useCallback(() => {
    setCards([]);
    setCompleteMessage(null);
    setIsGenerating(false);
  }, []);

  return {
    connection,
    cards,
    isGenerating,
    completeMessage,
    generate,
    retry,
    reset,
  };
}
