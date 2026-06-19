import { useEffect, useState } from "react";
import { TopicInput } from "./components/TopicInput";
import { ModeToggle } from "./components/ModeToggle";
import { LearningCardView } from "./components/LearningCardView";
import { useCardSocket } from "./hooks/useCardSocket";
import type { GenerationMode } from "./types";

export default function App() {
  const { connection, cards, isGenerating, completeMessage, generate, retry } =
    useCardSocket();

  const [mode, setMode] = useState<GenerationMode>("success");
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  // Apply the theme to <html> so CSS variables can switch.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const connected = connection === "open";
  const hasCards = cards.length > 0;

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <h1>🧠 AI Learning Card Generator</h1>
          <p className="subtitle">
            Enter a topic and watch 3 learning cards stream in, one by one.
          </p>
        </div>
        <button
          type="button"
          className="theme-btn"
          onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          aria-label="Toggle dark mode"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </header>

      <div className={`connection connection--${connection}`}>
        <span className="dot" />
        {connection === "open" && "Connected"}
        {connection === "connecting" && "Connecting to server…"}
        {connection === "closed" && "Disconnected — reconnecting…"}
      </div>

      <section className="controls">
        <ModeToggle mode={mode} disabled={isGenerating} onChange={setMode} />
        <TopicInput
          disabled={isGenerating || !connected}
          onGenerate={(topic) => generate(topic, mode)}
        />
      </section>

      {completeMessage && (
        <div className="banner banner--success" role="status">
          {completeMessage}
        </div>
      )}

      <section className="cards-grid">
        {cards.map((slot) => (
          <LearningCardView
            key={slot.index}
            slot={slot}
            onRetry={retry}
            canRetry={connected && !isGenerating}
          />
        ))}
      </section>

      {!hasCards && !isGenerating && (
        <div className="empty-state">
          <p>No cards yet. Pick a mode, enter a topic, and hit Generate ✨</p>
        </div>
      )}
    </div>
  );
}
