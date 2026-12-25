import type { Platform } from '@a11ied/contracts';

import { DriverCommandError } from './driver-command-error.js';

const commonKeyAliases: Record<string, string[]> = {
   DownArrow: ['ArrowDown'],
   LeftArrow: ['ArrowLeft'],
   RightArrow: ['ArrowRight'],
   UpArrow: ['ArrowUp'],
};

/**
 * The virtual reader presses keys through user-event, which reads a name as a DOM
 * `KeyboardEvent.key` value and a single character as the key that types it. These are
 * the names the key help documents that are not `key` values.
 */
const virtualKeyAliases: Record<string, string> = {
   Backquote: '`',
   Backslash: '\\',
   Backtick: '`',
   Comma: ',',
   Dash: '-',
   Down: 'ArrowDown',
   Equal: '=',
   Equals: '=',
   ForwardDelete: 'Delete',
   FullStop: '.',
   Left: 'ArrowLeft',
   LeftSquareBracket: '[',
   Minus: '-',
   Period: '.',
   Right: 'ArrowRight',
   RightSquareBracket: ']',
   SingleQuote: "'",
   Space: ' ',
   Spacebar: ' ',
   Tilde: '~',
   Up: 'ArrowUp',
};

const KEY_CODE_PATTERN = /^(?:Key|Digit)(?<character>[A-Z0-9])$/u;

function expandVirtualAlias(token: string): string[] | undefined {
   const alias = virtualKeyAliases[token];
   if (alias !== undefined) {
      return [alias];
   }
   const character = KEY_CODE_PATTERN.exec(token)?.groups?.character;
   return character === undefined ? undefined : [character.toLowerCase()];
}

function expandDriverAlias(token: string, target: Platform): string[] | undefined {
   if (target === 'virtual') {
      return expandVirtualAlias(token);
   }
   if (target === 'voiceover' && token === 'VO') {
      return ['Control', 'Option'];
   }
   if (target === 'nvda' && (token === 'NVDA' || token === 'Nvda')) {
      return ['Insert'];
   }
   return undefined;
}

/** Normalizes a11ied key aliases before handing the chord to Guidepup. */
export function normalizeDriverKeys(keys: string, target: Platform): string {
   return keys
      .split('+')
      .flatMap((rawToken) => {
         const token = rawToken.trim();
         return expandDriverAlias(token, target) ?? commonKeyAliases[token] ?? [token];
      })
      .join('+');
}

const FUNCTION_KEY_PATTERN = /^f(?:[1-9]|1\d|2[0-4])$/u;

/**
 * The names the virtual reader presses as that key: the `key` values user-event maps, the
 * modifiers of the virtual reader, and the named keys a page reads from `event.key`.
 * user-event matches a name without regard to case, so these are lowercase.
 */
const virtualKeyNames = new Set([
   'alt',
   'altgraph',
   'altleft',
   'altright',
   'arrowdown',
   'arrowleft',
   'arrowright',
   'arrowup',
   'backspace',
   'capslock',
   'clear',
   'command',
   'commandleft',
   'commandright',
   'contextmenu',
   'control',
   'controlleft',
   'controlright',
   'delete',
   'end',
   'enter',
   'escape',
   'fn',
   'help',
   'home',
   'insert',
   'meta',
   'option',
   'optionleft',
   'optionright',
   'os',
   'pagedown',
   'pageup',
   'shift',
   'shiftleft',
   'shiftright',
   'symbol',
   'tab',
]);

const SINGLE_CHARACTER = 1;

function isVirtualKey(token: string): boolean {
   const name = token.toLowerCase();
   return (
      token.length === SINGLE_CHARACTER ||
      virtualKeyNames.has(name) ||
      FUNCTION_KEY_PATTERN.test(name)
   );
}

/**
 * Rejects a chord with a key name the virtual reader does not know. user-event presses an
 * unknown name as a key with that name, which no page handles, so a misspelled key would
 * report success and do nothing.
 */
export function assertVirtualChord(chord: string): void {
   const unknown = normalizeDriverKeys(chord, 'virtual')
      .split('+')
      .find((token) => !isVirtualKey(token));
   if (unknown === undefined) {
      return;
   }
   throw new DriverCommandError(
      'invalid-key',
      `The simulated screen reader has no key named "${unknown}". Run "a1 sr press --help" for the key names.`,
      { key: unknown, chord },
   );
}
