import { useState, type FormEvent } from "react";

interface TopicInputProps {
  disabled: boolean;
  onGenerate: (topic: string) => void;
}

const SUGGESTIONS = ["Photosynthesis", "Newton's Laws", "Artificial Intelligence"];

export function TopicInput({ disabled, onGenerate }: TopicInputProps) {
  const [topic, setTopic] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (topic.trim()) onGenerate(topic);
  };

  return (
    <form className="topic-input" onSubmit={submit}>
      <div className="input-row">
        <input
          type="text"
          value={topic}
          placeholder="Enter a topic, e.g. Photosynthesis"
          onChange={(e) => setTopic(e.target.value)}
          aria-label="Learning topic"
        />
        <button type="submit" disabled={disabled || !topic.trim()}>
          {disabled ? "Generating…" : "Generate"}
        </button>
      </div>

      <div className="suggestions">
        <span>Try:</span>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="chip"
            disabled={disabled}
            onClick={() => setTopic(s)}
          >
            {s}
          </button>
        ))}
      </div>
    </form>
  );
}
