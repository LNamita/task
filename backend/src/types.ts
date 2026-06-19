/**
 * Shared message contracts for the WebSocket protocol.
 *
 * The frontend mirrors these types in `frontend/src/types.ts`. Keeping a single
 * documented protocol here makes the client/server contract easy to reason about.
 */

export type GenerationMode = "success" | "failure";

/** A single learning card returned to the client. */
export interface LearningCard {
  /** Zero-based position in the deck (0, 1, 2). */
  index: number;
  title: string;
  /** 2-3 sentence explanation of the core idea. */
  keyConcept: string;
  funFact: string;
}

/* ------------------------------------------------------------------ */
/* Client -> Server                                                    */
/* ------------------------------------------------------------------ */

export type ClientMessage =
  | {
      type: "generate";
      topic: string;
      /** "success" streams all 3 cards; "failure" makes card 3 fail on purpose. */
      mode: GenerationMode;
    }
  | {
      type: "retry";
      topic: string;
      /** Index of the single card to regenerate (used by the Retry button). */
      index: number;
    };

/* ------------------------------------------------------------------ */
/* Server -> Client                                                    */
/* ------------------------------------------------------------------ */

export type ServerMessage =
  /** A card is being generated; the UI shows a loading placeholder. */
  | { type: "status"; index: number; total: number; message: string }
  /** A card finished generating and is ready to display. */
  | { type: "card"; card: LearningCard }
  /** A card failed to generate; cards already shown stay visible. */
  | { type: "error"; index: number; message: string }
  /** The whole deck finished successfully. */
  | { type: "complete"; message: string };
