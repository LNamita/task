import type { CardSlot } from "../types";

interface LearningCardViewProps {
  slot: CardSlot;
  onRetry: (index: number) => void;
  canRetry: boolean;
}

/** Renders a single card in one of three states: loading, done, or error. */
export function LearningCardView({ slot, onRetry, canRetry }: LearningCardViewProps) {
  const cardNumber = slot.index + 1;

  if (slot.status === "loading") {
    return (
      <article className="card card--loading" aria-busy="true">
        <div className="card__badge">Card {cardNumber}</div>
        <div className="skeleton skeleton--title" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line short" />
        <div className="typing">
          <span></span><span></span><span></span> generating
        </div>
      </article>
    );
  }

  if (slot.status === "error") {
    return (
      <article className="card card--error" role="alert">
        <div className="card__badge card__badge--error">Card {cardNumber}</div>
        <h3 className="card__title">Something went wrong</h3>
        <p className="card__error-text">{slot.error}</p>
        <button
          type="button"
          className="retry-btn"
          onClick={() => onRetry(slot.index)}
          disabled={!canRetry}
        >
          🔄 Retry
        </button>
      </article>
    );
  }

  // status === "done"
  const card = slot.card!;
  return (
    <article className="card card--done">
      <div className="card__badge">Card {cardNumber}</div>
      <h3 className="card__title">{card.title}</h3>

      <div className="card__section">
        <h4>Key Concept</h4>
        <p>{card.keyConcept}</p>
      </div>

      <div className="card__section card__section--fact">
        <h4>💡 Fun Fact</h4>
        <p>{card.funFact}</p>
      </div>
    </article>
  );
}
