import { describe, expect, it } from 'vitest';
import { cleanGreeting } from '../src/gift/message';

describe('cleanGreeting', () => {
  it('fills missing fields and collapses whitespace', () => {
    expect(cleanGreeting({ to: '  Әжеме\t \n сүйіспеншілікпен  ' })).toEqual({
      to: 'Әжеме сүйіспеншілікпен', from: '', note: '',
    });
  });

  it('removes controls and direction overrides while keeping joined emoji', () => {
    expect(cleanGreeting({
      from: '\u061cА\u0000й\u007fг\u200bү\u009fл\u200f',
      note: '\u202eС праздником!\u202c  \u2066👩‍👧\u2069',
    })).toEqual({ to: '', from: 'Айгүл', note: 'С праздником! 👩‍👧' });
  });

  it('limits normalized fields by Unicode code point', () => {
    expect(cleanGreeting({
      to: '  ' + 'Я'.repeat(31) + '🎁!',
      from: 'Ә'.repeat(33),
      note: '💙'.repeat(161),
    })).toEqual({ to: 'Я'.repeat(31) + '🎁', from: 'Ә'.repeat(32), note: '💙'.repeat(160) });
  });

  it('trims a space left at the cutoff', () => {
    expect(cleanGreeting({ to: 'А'.repeat(31) + ' Б' }).to).toBe('А'.repeat(31));
  });
});
