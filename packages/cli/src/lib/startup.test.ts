import { describe, expect, it } from 'vitest';
import { getUnsupportedNodeMessage, shouldShowUpdateNotice, shouldSkipStartupMaintenance } from './startup.js';

describe('startup maintenance preflight', () => {
   it('keeps normal invocations on the full startup path', () => {
      expect(
         shouldSkipStartupMaintenance(['node', 'cli.js', 'wcag', 'show', '4.1.3']),
      ).toBe(false);
   });

   it('skips maintenance for help-like invocations', () => {
      expect(shouldSkipStartupMaintenance(['node', 'cli.js', '--help'])).toBe(true);
      expect(
         shouldSkipStartupMaintenance(['node', 'cli.js', 'run', 'axe', '--help']),
      ).toBe(true);
      expect(shouldSkipStartupMaintenance(['node', 'cli.js', 'help-all'])).toBe(true);
   });

   it('skips maintenance for version output', () => {
      expect(shouldSkipStartupMaintenance(['node', 'cli.js', '--version'])).toBe(true);
   });
});

describe('update notice', () => {
   it('shows on bare a1, help, and doctor', () => {
      expect(shouldShowUpdateNotice(['node', 'cli.js'])).toBe(true);
      expect(shouldShowUpdateNotice(['node', 'cli.js', '--help'])).toBe(true);
      expect(shouldShowUpdateNotice(['node', 'cli.js', 'axe', '--help'])).toBe(true);
      expect(shouldShowUpdateNotice(['node', 'cli.js', 'doctor'])).toBe(true);
   });

   it('never shows on output that scripts read or on working commands', () => {
      expect(shouldShowUpdateNotice(['node', 'cli.js', 'doctor', '--json'])).toBe(false);
      expect(shouldShowUpdateNotice(['node', 'cli.js', '--version'])).toBe(false);
      expect(
         shouldShowUpdateNotice(['node', 'cli.js', 'axe', 'https://example.com']),
      ).toBe(false);
      expect(shouldShowUpdateNotice(['node', 'cli.js', 'update'])).toBe(false);
   });
});


describe('node version guard', () => {
   it('returns no message for supported versions', () => {
      expect(getUnsupportedNodeMessage('v24.0.0')).toBeUndefined();
      expect(getUnsupportedNodeMessage('v25.1.0')).toBeUndefined();
   });

   it('returns a friendly message for old versions', () => {
      expect(getUnsupportedNodeMessage('v22.11.0')).toContain('Node.js 24 or newer');
      expect(getUnsupportedNodeMessage('v22.11.0')).toContain('v22.11.0');
   });

   it('returns a message for invalid version strings', () => {
      expect(getUnsupportedNodeMessage('not-a-version')).toContain('Node.js 24 or newer');
   });
});
