import { describe, expect, it } from 'vitest';

import {
   createDriverAdapter,
   driverCapabilities,
   guidepupSetupCommand,
   isVoiceOverRunning,
} from './index.js';
import { assertVirtualChord, normalizeDriverKeys } from './key-aliases.js';
import { buildStateSnapshot } from './adapter-shared.js';

describe('reader observation failures', () => {
   it('propagates a failed speech log instead of reporting silence', async () => {
      const reader = {
         lastSpokenPhrase: async (): Promise<string> => 'Save',
         itemText: async (): Promise<string> => 'Save',
         spokenPhraseLog: async (): Promise<string[]> => {
            throw new Error('Reader disconnected');
         },
         itemTextLog: async (): Promise<string[]> => ['Save'],
      };

      await expect(buildStateSnapshot(reader, [])).rejects.toThrow('Reader disconnected');
   });
});

describe('guidepup driver adapter capabilities', () => {
   it('advertises supported actions for each target', () => {
      expect(createDriverAdapter('virtual').capabilities).not.toContain('screenshot');
      expect(createDriverAdapter('virtual').capabilities).not.toContain('focus');
      expect(
         createDriverAdapter('voiceover', { nativeInput: 'require-binding' })
            .capabilities,
      ).not.toContain('type');
      expect(
         createDriverAdapter('voiceover', { nativeInput: 'require-binding' })
            .capabilities,
      ).not.toContain('perform');
      expect(
         createDriverAdapter('voiceover', { nativeInput: 'development' }).capabilities,
      ).toEqual(driverCapabilities);
      expect(createDriverAdapter('voiceover').capabilities).toEqual(driverCapabilities);
      expect(createDriverAdapter('nvda').capabilities).not.toContain('screenshot');
   });
});

describe('guidepup driver adapter readiness', () => {
   it('reports readiness clearly for the virtual target', async () => {
      const readiness = await createDriverAdapter('virtual').checkReadiness();

      expect(readiness.target).toBe('virtual');
      expect(readiness.status).toBe('ready');
   });

   it('reports unsupported real targets on the wrong host platform', async () => {
      if (process.platform !== 'darwin') {
         const readiness = await createDriverAdapter('voiceover').checkReadiness();
         expect(readiness.status).toBe('unsupported');
         expect(readiness.summary).toContain('macOS');
      }

      if (process.platform !== 'win32') {
         const readiness = await createDriverAdapter('nvda').checkReadiness();
         expect(readiness.status).toBe('unsupported');
         expect(readiness.summary).toContain('Windows');
      }
   });
});

describe('guidepup virtual driver adapter', () => {
   it('can start a virtual adapter and read normalized state', async () => {
      const adapter = createDriverAdapter('virtual');
      await adapter.start();

      const state = await adapter.readState([]);
      expect(state.logCursor).toBeGreaterThan(0);
      expect(state.spokenPhraseLog[0]).toBe('document');

      await adapter.stop();
   });

   it('runs every portable verb, including top and bottom, on the virtual target', async () => {
      const adapter = createDriverAdapter('virtual');
      await adapter.start();

      await adapter.performPortable('next');
      await adapter.performPortable('next');
      await adapter.performPortable('bottom');
      const bottom = await adapter.readState([]);
      await adapter.performPortable('top');
      const top = await adapter.readState([]);

      expect(bottom.lastSpokenPhrase).toBe('end of document');
      expect(top.lastSpokenPhrase).toBe('document');

      await adapter.stop();
   });

   it('moves the cursor to the start of the page when its dialog is hidden', async () => {
      const adapter = createDriverAdapter('virtual');
      await adapter.attachDocument({
         html: '<h1>Team</h1><div role="dialog" aria-modal="true" aria-label="Invite"><button>Send</button></div>',
         url: 'about:dialog',
      });
      await adapter.navigate({ kind: 'button', direction: 'next' });
      const inDialog = await adapter.readState([]);
      const dialog = document.querySelector('[role="dialog"]');

      dialog?.setAttribute('hidden', '');
      await adapter.performPortable('next');
      const after = await adapter.readState([]);

      expect(inDialog.lastSpokenPhrase).toBe('button, Send');
      expect(after.lastSpokenPhrase).toBe('heading, Team, level 1');

      await adapter.stop();
   });

   it('accepts the interaction verbs on the virtual target', async () => {
      const adapter = createDriverAdapter('virtual');
      await adapter.start();

      await adapter.performPortable('escape');
      await adapter.performPortable('activate');
      await adapter.performPortable('interact');
      await adapter.performPortable('stop-interacting');
      await adapter.performPortable('previous');
      const state = await adapter.readState([]);

      expect(state.spokenPhraseLog.length).toBeGreaterThan(0);

      await adapter.stop();
   });
});

describe('guidepup virtual driver commands', () => {
   it('resolves portable names through do and rejects real-target command sets', async () => {
      const adapter = createDriverAdapter('virtual');
      await adapter.start();

      const performed = await adapter.performCommand({ command: 'next' });
      expect(performed.commandSet).toBe('portable');
      await expect(
         adapter.performCommand({ command: 'move-right' }),
      ).rejects.toMatchObject({
         code: 'driver-command-not-found',
      });
      await expect(
         adapter.performCommand({
            command: 'move-right',
            commandSet: 'voiceover-commander',
         }),
      ).rejects.toMatchObject({ code: 'driver-command-target-unsupported' });

      await adapter.stop();
   });

   it('presses one chord per array entry', async () => {
      const adapter = createDriverAdapter('virtual');
      await adapter.start();

      await adapter.press(['Tab', 'Tab']);
      const state = await adapter.readState([]);

      expect(state.spokenPhraseLog.length).toBeGreaterThanOrEqual(1);

      await adapter.stop();
   });
});

describe('guidepup driver setup and keys', () => {
   it('points a reader at a1 setup rather than the Guidepup commands', () => {
      expect(guidepupSetupCommand()).toBe('a1 setup');
   });

   it('normalizes documented driver key aliases before dispatch', () => {
      expect(normalizeDriverKeys('VO+RightArrow', 'voiceover')).toBe(
         'Control+Option+ArrowRight',
      );
      expect(normalizeDriverKeys('VO+Shift+DownArrow', 'voiceover')).toBe(
         'Control+Option+Shift+ArrowDown',
      );
      expect(normalizeDriverKeys('NVDA+N', 'nvda')).toBe('Insert+N');
      expect(normalizeDriverKeys('Nvda+NumPad5', 'nvda')).toBe('Insert+NumPad5');
   });

   it('sends the space bar to the virtual reader as the character it types', () => {
      expect(normalizeDriverKeys('Space', 'virtual')).toBe(' ');
      expect(normalizeDriverKeys('Shift+Spacebar', 'virtual')).toBe('Shift+ ');
      expect(normalizeDriverKeys('Space', 'voiceover')).toBe('Space');
   });

   it('rejects a key name the virtual reader would press as an unknown key', () => {
      const documented = ['Shift+Tab', 'Control+KeyA', 'Up', 'F2', 'Minus', 'Space'];

      expect(() => assertVirtualChord('Entr')).toThrow(/no key named "Entr"/u);
      expect(() => assertVirtualChord('Control+Bogus')).toThrow(/no key named "Bogus"/u);
      expect(() => documented.map((chord) => assertVirtualChord(chord))).not.toThrow();
   });
});

describe('voiceover process liveness', () => {
   it('supports a custom liveness check', async () => {
      const running = await isVoiceOverRunning(async () => true);

      expect(running).toBe(true);

      const stopped = await isVoiceOverRunning(async () => false);

      expect(stopped).toBe(false);
   });

   it('returns false on non-darwin platforms by default', async () => {
      if (process.platform !== 'darwin') {
         expect(await isVoiceOverRunning()).toBe(false);
      }
   });
});
