"use client";

import { useCallback, useRef, useState } from "react";

export interface UseHistoryResult<T> {
  state: T;
  set: (updater: T | ((prev: T) => T), recordHistory?: boolean) => void;
  undo: () => void;
  redo: () => void;
  reset: (newState: T) => void;
  canUndo: boolean;
  canRedo: boolean;
  historyLength: number;
}

const MAX_HISTORY = 100;

export function useHistory<T>(initialState: T): UseHistoryResult<T> {
  const [state, setState] = useState<T>(initialState);
  const pastRef = useRef<T[]>([]);
  const futureRef = useRef<T[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const set = useCallback(
    (updater: T | ((prev: T) => T), recordHistory = true) => {
      setState((prev) => {
        const next =
          typeof updater === "function"
            ? (updater as (prev: T) => T)(prev)
            : updater;

        if (recordHistory) {
          pastRef.current.push(prev);
          if (pastRef.current.length > MAX_HISTORY) {
            pastRef.current.shift();
          }
          futureRef.current = [];
          setCanUndo(true);
          setCanRedo(false);
        }
        return next;
      });
    },
    []
  );

  const undo = useCallback(() => {
    setState((prev) => {
      if (pastRef.current.length === 0) return prev;
      const previous = pastRef.current.pop() as T;
      futureRef.current.push(prev);
      setCanUndo(pastRef.current.length > 0);
      setCanRedo(true);
      return previous;
    });
  }, []);

  const redo = useCallback(() => {
    setState((prev) => {
      if (futureRef.current.length === 0) return prev;
      const nextState = futureRef.current.pop() as T;
      pastRef.current.push(prev);
      setCanRedo(futureRef.current.length > 0);
      setCanUndo(true);
      return nextState;
    });
  }, []);

  const reset = useCallback((newState: T) => {
    pastRef.current = [];
    futureRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    setState(newState);
  }, []);

  return {
    state,
    set,
    undo,
    redo,
    reset,
    canUndo,
    canRedo,
    historyLength: pastRef.current.length,
  };
}
