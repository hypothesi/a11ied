import { describe, expect, it, vi } from 'vitest';

import { buildArtifactKey, crawlSameOrigin } from './crawl.js';

const browser = vi.hoisted(() => ({
   close: vi.fn(async () => globalThis.undefined),
   newContext: vi.fn(async () => {
      throw new Error('storage state file is missing');
   }),
}));

vi.mock('../browser/policy.js', () => ({
   launchAutomationBrowser: async (): Promise<{ browser: typeof browser }> => ({
      browser,
   }),
}));

describe('buildArtifactKey', () => {
   it('distinguishes URLs with a long shared prefix', () => {
      const first = buildArtifactKey('https://classifieds.fyi/privacy-policy'),
         second = buildArtifactKey('https://classifieds.fyi/terms-of-use');

      expect(first).not.toBe(second);
   });
});

describe('crawlSameOrigin', () => {
   it('closes the browser when the browser context cannot be created', async () => {
      const crawl = crawlSameOrigin('https://classifieds.fyi/', {
         storageStatePath: '/missing/storage-state.json',
      });

      await expect(crawl).rejects.toThrow('storage state file is missing');
      expect(browser.close).toHaveBeenCalledOnce();
   });
});
