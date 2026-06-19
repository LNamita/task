/**
 * Client-side mirror of the backend WebSocket protocol.
 * Keep in sync with `backend/src/types.ts`.
 */

export type GenerationMode = "success" | "failure";

export interface LearningCard {
  index: number;
  title: string;
  keyConcept: string;
  funFact: string;
}

export type ClientMessage =
  | { type: "generate"; topic: string; mode: GenerationMode }
  | { type: "retry"; topic: string; index: number };

export type ServerMessage =
  | { type: "status"; index: number; total: number; message: string }
  | { type: "card"; card: LearningCard }
  | { type: "error"; index: number; message: string }
  | { type: "complete"; message: string };

/** UI-level state for a single card slot. */
export type CardStatus = "loading" | "done" | "error";

export interface CardSlot {
  index: number;
  status: CardStatus;
  card?: LearningCard;
  error?: string;
}

export type ConnectionStatus = "connecting" | "open" | "closed";
