import { describe, expect, it } from 'vitest';

import type { AxeRunResult } from '@a11ied/contracts';

import type { CheckCriterion } from './criteria-rollup.js';
import { buildNextCommands } from './next-commands.js';

function buildAxeResult(violationRuleIds: string[]): AxeRunResult {
   return {
      url: 'https://example.com',
      wcagVersion: '2.2',
      selection: { kind: 'all', resolvedRuleIds: violationRuleIds },
      ruleIds: violationRuleIds,
      violations: violationRuleIds.map((id) => ({
         id,
         impact: 'serious',
         description: id,
         help: id,
         helpUrl: 'https://example.com/rule',
         tags: [],
         nodes: [{ target: ['div'], html: '<div></div>' }],
      })),
      passes: [],
      incomplete: [],
      inapplicable: [],
   };
}

function buildCriterion(overrides: Partial<CheckCriterion>): CheckCriterion {
   return {
      id: '1.1.1',
      title: 'Criterion',
      level: 'A',
      axeVerdict: 'not-covered',
      relevance: 'not-detected',
      testMethod: 'unknown',
      needsJudgment: true,
      ...overrides,
   };
}

describe('buildNextCommands', () => {
   it('lists one wcag rule command per unique failing axe rule', () => {
      const commands = buildNextCommands({
         axe: buildAxeResult(['button-name', 'button-name', 'link-name']),
         criteria: [],
         target: 'https://example.com',
      });

      expect(commands).toEqual(['a1 wcag rule button-name', 'a1 wcag rule link-name']);
   });

   it('adds a walk command when a relevant criterion needs a person', () => {
      const commands = buildNextCommands({
         axe: buildAxeResult([]),
         criteria: [buildCriterion({ relevance: 'relevant', testMethod: 'manual' })],
         target: 'https://example.com',
      });

      expect(commands).toContain('a1 sr walk https://example.com --sr virtual');
   });

   it('quotes a URL the shell would otherwise split at &', () => {
      const commands = buildNextCommands({
         axe: buildAxeResult([]),
         criteria: [buildCriterion({ relevance: 'relevant', testMethod: 'manual' })],
         target: 'https://example.com/search?q=shoes&page=2',
      });

      expect(commands).toContain(
         "a1 sr walk 'https://example.com/search?q=shoes&page=2' --sr virtual",
      );
   });

   it('skips the walk command for a target that sr walk cannot open', () => {
      const commands = buildNextCommands({
         axe: buildAxeResult([]),
         criteria: [buildCriterion({ relevance: 'relevant', testMethod: 'manual' })],
         target: 'inline-html',
      });

      expect(commands).toEqual([]);
   });

   it('skips the walk command when no relevant criterion needs a person', () => {
      const commands = buildNextCommands({
         axe: buildAxeResult([]),
         criteria: [
            buildCriterion({ relevance: 'relevant', testMethod: 'automated' }),
            buildCriterion({ relevance: 'not-detected', testMethod: 'manual' }),
         ],
         target: 'https://example.com',
      });

      expect(commands).toEqual([]);
   });

   it('suggests the ARIA pattern for a role the page actually uses', () => {
      const commands = buildNextCommands({
         axe: buildAxeResult([]),
         criteria: [],
         target: 'https://example.test',
         roles: ['combobox', 'generic', 'listbox'],
      });

      expect(commands).toContain('a1 pattern role combobox');
      expect(commands).not.toContain('a1 pattern role generic');
   });

   it('suggests nothing about patterns when the page has no roles the APG documents', () => {
      const commands = buildNextCommands({
         axe: buildAxeResult([]),
         criteria: [],
         target: 'https://example.test',
         roles: ['generic', 'paragraph'],
      });

      expect(commands.filter((command) => command.startsWith('a1 pattern'))).toEqual([]);
   });
});
