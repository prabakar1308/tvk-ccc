'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  readonly isFinal: boolean;
  item(index: number): SpeechRecognitionAlternativeLike;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  item(index: number): SpeechRecognitionResultLike;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstanceLike, ev: Event) => unknown) | null;
  onend: ((this: SpeechRecognitionInstanceLike, ev: Event) => unknown) | null;
  onerror: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionErrorEventLike) => unknown) | null;
  onresult: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionEventLike) => unknown) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

const subscribeNoop = () => () => {};
const getClientSpeechSupport = () => Boolean(getSpeechRecognitionConstructor());
const getServerSpeechSupport = () => false;

function formatSpeechError(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Please allow mic access in your browser.';
    case 'no-speech':
      return 'No speech detected. Please try again.';
    case 'audio-capture':
      return 'No microphone was found on this device.';
    case 'network':
      return 'Speech recognition network error. Please check your connection.';
    default:
      return 'Could not recognize speech. Please try again.';
  }
}

// Ensures only one field actively records at a time across the page.
let activeStopHandler: (() => void) | null = null;

export interface UseSpeechToTextOptions {
  /** BCP-47 language tag (e.g. 'en-IN', 'ta-IN'). Defaults to 'en-IN'. */
  lang?: string;
  /** Keep listening after pauses until manually stopped. Defaults to false. */
  continuous?: boolean;
  /** Emit live partial results while speaking. Defaults to true. */
  interimResults?: boolean;
  /** Called with finalized transcript text (clean, trimmed). */
  onFinalResult?: (transcript: string) => void;
  /** Called when speech recognition reports an error. */
  onError?: (errorCode: string, message: string) => void;
}

export interface UseSpeechToTextReturn {
  isSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  error: string | null;
  start: (overrideLang?: string) => void;
  stop: () => void;
  toggle: (overrideLang?: string) => void;
  clearError: () => void;
}

/**
 * React hook wrapping the Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`).
 * Emits `interimTranscript` while speaking and fires `onFinalResult` only on finalized segments.
 */
export function useSpeechToText({
  lang = 'en-IN',
  continuous = false,
  interimResults = true,
  onFinalResult,
  onError,
}: UseSpeechToTextOptions = {}): UseSpeechToTextReturn {
  const isSupported = useSyncExternalStore(
    subscribeNoop,
    getClientSpeechSupport,
    getServerSpeechSupport,
  );
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const onFinalResultRef = useRef(onFinalResult);
  const onErrorRef = useRef(onError);
  const langRef = useRef(lang);

  useEffect(() => {
    onFinalResultRef.current = onFinalResult;
  }, [onFinalResult]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const start = useCallback(
    (overrideLang?: string) => {
      const RecognitionCtor = getSpeechRecognitionConstructor();
      if (!RecognitionCtor) {
        const msg = 'Speech recognition is not supported in this browser.';
        setError(msg);
        onErrorRef.current?.('unsupported', msg);
        return;
      }

      if (activeStopHandler && activeStopHandler !== stop) {
        activeStopHandler();
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }

      setError(null);
      setInterimTranscript('');

      const recognition = new RecognitionCtor();
      recognition.lang = overrideLang || langRef.current;
      recognition.continuous = continuous;
      recognition.interimResults = interimResults;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        activeStopHandler = stop;
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalText = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalText += text;
          } else {
            interim += text;
          }
        }

        setInterimTranscript(interim.trim());

        const cleanedFinal = finalText.replace(/\s+/g, ' ').trim();
        if (cleanedFinal) {
          onFinalResultRef.current?.(cleanedFinal);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted') {
          setIsListening(false);
          setInterimTranscript('');
          return;
        }
        const message = formatSpeechError(event.error);
        setError(message);
        setIsListening(false);
        setInterimTranscript('');
        onErrorRef.current?.(event.error, message);
      };

      recognition.onend = () => {
        if (activeStopHandler === stop) {
          activeStopHandler = null;
        }
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        const message = 'Unable to start speech recognition. Please try again.';
        setError(message);
        onErrorRef.current?.('start-failed', message);
      }
    },
    [continuous, interimResults, stop],
  );

  const toggle = useCallback(
    (overrideLang?: string) => {
      if (isListening) {
        stop();
      } else {
        start(overrideLang);
      }
    },
    [isListening, start, stop],
  );

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      if (activeStopHandler === stop) {
        activeStopHandler = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, [stop]);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    start,
    stop,
    toggle,
    clearError,
  };
}
