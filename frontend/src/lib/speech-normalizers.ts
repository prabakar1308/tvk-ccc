const SPOKEN_DIGITS: Record<string, string> = {
  zero: '0',
  oh: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
};

function expandSpokenTokens(
  transcript: string,
  options: { allowLettersForRepeat: boolean; convertHyphenWords: boolean },
): string {
  const tokens = transcript
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const out: string[] = [];

  const resolveSingleChar = (token: string): string | null => {
    if (token in SPOKEN_DIGITS) return SPOKEN_DIGITS[token];
    if (/^\d$/.test(token)) return token;
    if (options.allowLettersForRepeat && /^[a-z]$/.test(token)) return token;
    return null;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (options.convertHyphenWords && (token === 'dash' || token === 'hyphen')) {
      out.push('-');
      continue;
    }

    if ((token === 'double' || token === 'triple') && i + 1 < tokens.length) {
      const repeatCount = token === 'double' ? 2 : 3;
      const nextChar = resolveSingleChar(tokens[i + 1]);
      if (nextChar) {
        out.push(nextChar.repeat(repeatCount));
        i += 1;
        continue;
      }
    }

    if (token in SPOKEN_DIGITS) {
      out.push(SPOKEN_DIGITS[token]);
      continue;
    }

    out.push(token);
  }

  return out.join('');
}

/**
 * Normalizes spoken phone or Aadhaar digits (e.g. "double nine 840 12345" -> "9984012345").
 */
export function normalizeSpokenDigits(transcript: string): string {
  const expanded = expandSpokenTokens(transcript, {
    allowLettersForRepeat: false,
    convertHyphenWords: false,
  });
  return expanded.replace(/\D/g, '');
}

/**
 * Normalizes spoken alphanumeric IDs such as Voter IDs (e.g. "z z g dash 123 4567" -> "ZZG-1234567").
 */
export function normalizeSpokenAlphanumericCode(transcript: string): string {
  const expanded = expandSpokenTokens(transcript, {
    allowLettersForRepeat: true,
    convertHyphenWords: true,
  });
  return expanded.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
}
