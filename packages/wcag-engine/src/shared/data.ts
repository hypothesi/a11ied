import {
   pageSignalCategorySchema,
   relevanceSchema,
   wcagVersionSchema,
   type ActRuleIndexArtifact,
   type PageSignalCategory,
   type Relevance,
   type AxeRuleIndexArtifact,
   type TestMethodSummaryArtifact,
   type DocumentContentStore,
   type ApgPatternsArtifact,
   type MobileGuidanceArtifact,
   type NormalizedCriterion,
   type TechniqueBodyArtifact,
   type TechniqueIndexArtifact,
   type UnderstandingArtifact,
   type WcagLevel,
   type WcagVersion,
   type testMethodArtifactSchema,
   type strategyArtifactSchema,
} from '@a11ied/contracts';

export const supportedVersions = wcagVersionSchema.options;

export const supportedRelevanceStates = [
   ...relevanceSchema.options,
] as readonly Relevance[];

export const supportedPageSignalCategories = [
   ...pageSignalCategorySchema.options,
] as readonly PageSignalCategory[];

export type SearchableField = keyof typeof searchableFieldWeights;

export const searchableFieldWeights = {
   title: 8,
   summary: 6,
   normativeText: 4,
   details: 3,
   technique: 5,
   failure: 5,
   tag: 4,
   guideline: 2,
   principle: 2,
} as const;

export interface EngineArtifacts {
   criteria: Record<string, NormalizedCriterion>;
   criteriaByLevel: Record<WcagLevel, string[]>;
   testMethods: ReturnType<typeof testMethodArtifactSchema.parse>['testMethods'];
   strategies: ReturnType<typeof strategyArtifactSchema.parse>['strategies'];
   slugToId: Record<string, string>;
   techniques: TechniqueIndexArtifact['techniques'];
   failures: TechniqueIndexArtifact['techniques'];
   axeRules: AxeRuleIndexArtifact['rules'];
   actRules: ActRuleIndexArtifact['rules'];
   testMethodSummary: TestMethodSummaryArtifact;
   understanding: UnderstandingArtifact['documents'];
   techniqueBodies: TechniqueBodyArtifact['bodies'];
}

export const artifactsCache = new Map<WcagVersion, EngineArtifacts>();

/**
 * The Understanding document and technique body content store is shared across versions,
 * so it is cached once rather than per version like `artifactsCache`.
 */
export const contentStoreCache: { store: DocumentContentStore | undefined } = {
   store: undefined,
};

/** WCAG2Mobile guidance is not version-scoped either, so it is cached the same way. */
export const mobileGuidanceCache: { artifact: MobileGuidanceArtifact | undefined } = {
   artifact: undefined,
};

/** APG patterns describe ARIA, not WCAG, so one cached artifact serves every version. */
export const apgPatternsCache: { artifact: ApgPatternsArtifact | undefined } = {
   artifact: undefined,
};

export const pageSignalTagHints: Record<PageSignalCategory, string[]> = {
   auth: ['forms', 'logins'],
   dialog: ['modals', 'focus', 'keyboard', 'structure'],
   'drag-and-drop': ['controls', 'events', 'interaction', 'keyboard'],
   form: ['forms', 'controls', 'labels', 'errors', 'auto-complete'],
   heading: ['headings', 'structure', 'content'],
   help: ['forms', 'content', 'text'],
   landmark: ['navigation', 'regions', 'structure', 'layout', 'headings'],
   /*
    * The general tags "content" and "visual-cues" are left out. A live region is a strong
    * signal, so with them one status message made the media, flashing, and reading-level
    * criteria relevant on a page that has none of those.
    */
   'live-region': ['messaging', 'errors', 'forms', 'progress-steps'],
   media: [
      'audio',
      'video',
      'captions',
      'moving-content',
      'streaming',
      'text-alternatives',
   ],
   menu: ['menus', 'navigation', 'focus', 'keyboard'],
   overlay: [
      'fixed',
      'sticky',
      'positioning',
      'focus',
      'keyboard',
      'menus',
      'navigation',
      'modals',
   ],
   'repeated-form': ['forms', 'progress-steps'],
   tablist: ['controls', 'focus', 'keyboard', 'structure'],
   validation: ['errors', 'forms', 'labels', 'messaging'],
   widget: ['controls', 'focus', 'keyboard', 'structure', 'buttons', 'links'],
};

export const strongPageSignalCategories = new Set<PageSignalCategory>([
   'auth',
   'dialog',
   'drag-and-drop',
   'live-region',
   'media',
   'overlay',
]);

export const interactiveFallbackTags = new Set([
   'buttons',
   'controls',
   'focus',
   'forms',
   'keyboard',
   'links',
   'menus',
   'modals',
   'navigation',
   'structure',
   'tab-order',
]);

export const directCriterionCategoryHints: Partial<Record<string, PageSignalCategory[]>> =
   {
      '1.2.1': ['media'],
      '1.2.2': ['media'],
      '1.2.3': ['media'],
      '1.2.5': ['media'],
      '2.1.1': ['widget', 'dialog', 'drag-and-drop', 'form', 'menu', 'tablist', 'media'],
      '2.1.2': ['widget', 'dialog', 'drag-and-drop', 'form', 'menu', 'tablist', 'media'],
      '2.4.3': ['dialog', 'menu', 'tablist', 'overlay', 'form', 'widget'],
      '2.4.11': ['overlay', 'dialog', 'menu'],
      '2.4.12': ['overlay', 'dialog', 'menu'],
      '3.3.8': ['auth'],
      '4.1.2': ['widget', 'dialog', 'menu', 'form'],
      '4.1.3': ['live-region', 'validation', 'form'],
   };

export const categoryReasonLabels: Record<PageSignalCategory, string> = {
   auth: 'authentication-flow',
   dialog: 'dialog structure',
   'drag-and-drop': 'drag-and-drop',
   form: 'form',
   heading: 'heading',
   help: 'help',
   landmark: 'landmark',
   'live-region': 'live region',
   media: 'media',
   menu: 'menu',
   overlay: 'fixed or overlay',
   'repeated-form': 'repeated-form',
   tablist: 'tablist',
   validation: 'validation',
   widget: 'custom widget',
};
