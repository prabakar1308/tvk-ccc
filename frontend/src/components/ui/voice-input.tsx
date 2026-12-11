'use client';

import * as React from 'react';
import { Mic, Square } from 'lucide-react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { useSpeechToText } from '@/hooks/use-speech-to-text';
import { cn } from '@/lib/utils';

export interface VoiceInputProps
  extends Omit<React.ComponentProps<'input'>, 'value' | 'onChange'> {
  value: string;
  onValueChange: (value: string) => void;
  /** BCP-47 speech recognition language (e.g. 'en-IN', 'ta-IN'). */
  speechLang?: string;
  /** Append spoken words to existing input value instead of replacing it. Defaults to true. */
  appendMode?: boolean;
  /** Separator inserted between existing value and newly spoken text in appendMode. Defaults to ' '. */
  appendSeparator?: string;
  /** Optional sanitizer/formatter applied to finalized transcript before updating value. */
  transformTranscript?: (transcript: string) => string;
  /** Keep listening after pauses until manually stopped. Defaults to false. */
  continuous?: boolean;
  /** Toggle speech capability (e.g. set false when parent dialog closes to stop recording). */
  enableSpeech?: boolean;
  /** Accessible label for the microphone button. */
  micLabel?: string;
  /** Optional className applied to the inner input element. */
  inputClassName?: string;
}

/**
 * Input field with an integrated Web Speech API microphone button.
 * Gracefully degrades to a standard InputGroupInput in unsupported browsers.
 */
export function VoiceInput({
  value,
  onValueChange,
  speechLang = 'en-IN',
  appendMode = true,
  appendSeparator = ' ',
  transformTranscript,
  continuous = false,
  enableSpeech = true,
  micLabel,
  className,
  inputClassName,
  disabled,
  ...inputProps
}: VoiceInputProps) {
  const latestValueRef = React.useRef(value);
  React.useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  const handleFinalResult = React.useCallback(
    (spokenText: string) => {
      const processed = transformTranscript
        ? transformTranscript(spokenText)
        : spokenText;
      if (!processed) return;

      const current = latestValueRef.current.trim();
      const next =
        appendMode && current ? `${current}${appendSeparator}${processed}` : processed;
      onValueChange(next);
    },
    [appendMode, appendSeparator, onValueChange, transformTranscript],
  );

  const {
    isSupported,
    isListening,
    interimTranscript,
    error,
    toggle,
    stop,
    clearError,
  } = useSpeechToText({
    lang: speechLang,
    continuous,
    interimResults: true,
    onFinalResult: handleFinalResult,
  });

  React.useEffect(() => {
    if ((disabled || !enableSpeech) && isListening) {
      stop();
    }
  }, [disabled, enableSpeech, isListening, stop]);

  const showMic = isSupported && enableSpeech;
  const buttonLabel =
    micLabel ?? (isListening ? 'Stop voice input' : 'Start voice input');

  return (
    <div className="space-y-1">
      <InputGroup
        data-disabled={disabled ? 'true' : undefined}
        className={cn(
          isListening &&
            'border-red-500 ring-3 ring-red-500/20 dark:border-red-400 dark:ring-red-400/20',
          className,
        )}
      >
        <InputGroupInput
          {...inputProps}
          disabled={disabled}
          value={value}
          className={inputClassName}
          onChange={(e) => {
            if (error) clearError();
            onValueChange(e.target.value);
          }}
        />
        {showMic && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              type="button"
              size="icon-xs"
              disabled={disabled}
              onClick={() => toggle()}
              aria-label={buttonLabel}
              aria-pressed={isListening}
              title={buttonLabel}
              className={cn(
                'transition-colors',
                isListening
                  ? 'bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 dark:bg-red-950/60 dark:text-red-400 dark:hover:bg-red-900/60'
                  : 'text-muted-foreground hover:text-primary',
              )}
            >
              {isListening ? (
                <Square className="h-3 w-3 fill-current animate-pulse" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      {isListening && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-1.5 text-[11px] text-red-600 dark:text-red-400 px-0.5"
        >
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-ping shrink-0" />
          <span className="truncate">
            {interimTranscript
              ? interimTranscript
              : speechLang.startsWith('ta')
                ? 'கேட்கிறது... தமிழில் பேசவும்'
                : 'Listening... Speak now'}
          </span>
        </p>
      )}

      {!isListening && error && (
        <p className="text-[11px] text-destructive px-0.5">{error}</p>
      )}
    </div>
  );
}
