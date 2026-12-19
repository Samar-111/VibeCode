import { useState, useCallback } from "react";
import { toast } from "sonner";

interface AISuggestionsState {
  suggestion: string | null;
  isLoading: boolean;
  position: { line: number; column: number } | null;
  decoration: string[];
  isEnabled: boolean;
}

interface EditorLike {
  getModel: () => { getValue: () => string } | null;
  getPosition: () => { lineNumber: number; column: number } | null;
  deltaDecorations: (oldDecorations: string[], newDecorations: unknown[]) => string[];
}

interface UseAISuggestionsReturn extends AISuggestionsState {
  toggleEnabled: () => void;
  setEnabled: (value: boolean) => void;
  fetchSuggestion: (type: string, editor: EditorLike, fileName?: string) => Promise<void>;
  acceptSuggestion: (editor: EditorLike, monaco: unknown) => void;
  rejectSuggestion: (editor: EditorLike) => void;
  clearSuggestion: (editor: EditorLike) => void;
}

export const useAISuggestions = (): UseAISuggestionsReturn => {
  const [state, setState] = useState<AISuggestionsState>({
    suggestion: null,
    isLoading: false,
    position: null,
    decoration: [],
    isEnabled: true,
  });

  const toggleEnabled = useCallback(() => {
    setState((prev) => ({ ...prev, isEnabled: !prev.isEnabled }));
  }, []);

  const setEnabled = useCallback((value: boolean) => {
    setState((prev) => ({ ...prev, isEnabled: value }));
  }, []);

  const fetchSuggestion = useCallback(
    async (type: string, editor: EditorLike, fileName?: string) => {
      let shouldFetch = false;
      let payload: {
        fileContent: string;
        cursorLine: number;
        cursorColumn: number;
        suggestionType: string;
        fileName?: string;
      } | null = null;
      let cursorPosSnapshot: { lineNumber: number; column: number } | null = null;

      setState((currentState) => {
        if (!currentState.isEnabled || currentState.isLoading || !editor) {
          return currentState;
        }

        const model = editor.getModel();
        const cursorPosition = editor.getPosition();

        if (!model || !cursorPosition) {
          return currentState;
        }

        shouldFetch = true;
        cursorPosSnapshot = cursorPosition;
        payload = {
          fileContent: model.getValue(),
          cursorLine: cursorPosition.lineNumber - 1,
          cursorColumn: cursorPosition.column - 1,
          suggestionType: type,
          fileName,
        };

        return { ...currentState, isLoading: true };
      });

      if (!shouldFetch || !payload || !cursorPosSnapshot) {
        return;
      }

      const targetLine = (cursorPosSnapshot as { lineNumber: number; column: number }).lineNumber;
      const targetColumn = (cursorPosSnapshot as { lineNumber: number; column: number }).column;

      try {
        const response = await fetch("/api/code-completion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          if (response.status === 429) {
            toast.error(errData.error || "Guest AI rate limit reached. Sign up to continue.");
            setState((prev) => ({ ...prev, isLoading: false, isEnabled: false }));
            return;
          }
          if (errData.code === "AI_NOT_CONFIGURED") {
            setState((prev) => ({ ...prev, isLoading: false }));
            return;
          }
          throw new Error(`API responded with status ${response.status}`);
        }

        const data = await response.json();

        if (data.suggestion) {
          const suggestionText = String(data.suggestion).trim();
          setState((prev) => ({
            ...prev,
            suggestion: suggestionText,
            position: {
              line: targetLine,
              column: targetColumn,
            },
            isLoading: false,
          }));
        } else {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      } catch (error) {
        console.error("Error fetching code suggestion:", error);
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    []
  );

  const acceptSuggestion = useCallback((editor: EditorLike, _monaco: unknown) => {
    void _monaco;
    setState((currentState) => {
      if (editor && currentState.decoration.length > 0) {
        editor.deltaDecorations(currentState.decoration, []);
      }

      return {
        ...currentState,
        suggestion: null,
        position: null,
        decoration: [],
      };
    });
  }, []);

  const rejectSuggestion = useCallback((editor: EditorLike) => {
    setState((currentState) => {
      if (editor && currentState.decoration.length > 0) {
        editor.deltaDecorations(currentState.decoration, []);
      }

      return {
        ...currentState,
        suggestion: null,
        position: null,
        decoration: [],
      };
    });
  }, []);

  const clearSuggestion = useCallback((editor: EditorLike) => {
    setState((currentState) => {
      if (editor && currentState.decoration.length > 0) {
        editor.deltaDecorations(currentState.decoration, []);
      }
      return {
        ...currentState,
        suggestion: null,
        position: null,
        decoration: [],
      };
    });
  }, []);

  return {
    ...state,
    toggleEnabled,
    setEnabled,
    fetchSuggestion,
    acceptSuggestion,
    rejectSuggestion,
    clearSuggestion,
  };
};
