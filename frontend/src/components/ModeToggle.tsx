import type { GenerationMode } from "../types";

interface ModeToggleProps {
  mode: GenerationMode;
  disabled: boolean;
  onChange: (mode: GenerationMode) => void;
}

/**
 * Visible switch that lets a reviewer test Success vs Failure mode.
 * - Success: all 3 cards stream successfully.
 * - Failure: card 3 fails on purpose (cards 1 & 2 stay visible).
 */
export function ModeToggle({ mode, disabled, onChange }: ModeToggleProps) {
  return (
    <div className="mode-toggle" role="group" aria-label="Generation mode">
      <button
        type="button"
        className={mode === "success" ? "active" : ""}
        disabled={disabled}
        onClick={() => onChange("success")}
      >
        ✅ Success Mode
      </button>
      <button
        type="button"
        className={mode === "failure" ? "active" : ""}
        disabled={disabled}
        onClick={() => onChange("failure")}
      >
        ⚠️ Failure Mode
      </button>
    </div>
  );
}
