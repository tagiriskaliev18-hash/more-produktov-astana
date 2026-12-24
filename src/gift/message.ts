export type Greeting = { to: string; from: string; note: string };

function clean(value = '', limit: number): string {
  const text = value
    .replace(/\s/g, ' ')
    .replace(/(?!\u200d)[\p{Cc}\p{Cf}]/gu, '') // Keep the joiner in emoji sequences.
    .replace(/ +/g, ' ')
    .trim();
  return Array.from(text).slice(0, limit).join('').trimEnd();
}

export function cleanGreeting(input: Partial<Greeting>): Greeting {
  return {
    to: clean(input.to, 32),
    from: clean(input.from, 32),
    note: clean(input.note, 160),
  };
}
