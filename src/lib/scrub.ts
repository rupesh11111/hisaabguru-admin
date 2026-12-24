const REDACTED = '[redacted]';

/** Same idea as the API's `common/observability/scrub.ts`: keep what broke, drop whose it was. */
const PATTERNS: readonly (readonly [RegExp, string])[] = [
  [/(\/[^\s'"<>?]*)\?[^\s'"<>]*/g, '$1'],
  [/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, REDACTED],
  [/Expo(nent)?PushToken\[[^\]]*\]/g, `ExpoPushToken[${REDACTED}]`],
  [/upi:\/\/\S+/gi, REDACTED],
  // An email or a UPI ID.
  [/[\w.+-]+@[\w.-]*\w/g, REDACTED],
  [/(^|[^A-Za-z0-9])(?:\+?91[-\s]?|0)?[6-9]\d{4}[-\s]?\d{5}(?![A-Za-z0-9])/g, `$1${REDACTED}`],
];

export function scrubText(text: string): string {
  return PATTERNS.reduce((out, [re, to]) => out.replace(re, to), text);
}
