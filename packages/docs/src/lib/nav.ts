interface DocLink {
   href: string;
   label: string;

   /** A page with its own layout has no previous and next links, so the sequence skips it. */
   standalone?: boolean;
}

interface DocSection {
   title: string;
   links: DocLink[];
}

export const REPOSITORY_URL = 'https://github.com/hypothesi/a11ied';

/** The order here is also the order of the previous and next links on each page. */
export const docsLinks: DocSection[] = [
   {
      title: 'Start',
      links: [
         { href: '/overview', label: 'Overview' },
         { href: '/quickstart', label: 'Quickstart' },
         { href: '/playground', label: 'Playground', standalone: true },
         { href: '/guides/demo', label: 'Practice on a broken page' },
      ],
   },
   {
      title: 'Test from the terminal',
      links: [
         { href: '/guides/screen-reader', label: 'Test with a screen reader' },
         { href: '/guides/violations', label: 'Fix scan failures' },
         { href: '/guides/visual-checks', label: 'Check zoom, reflow, and focus' },
         { href: '/guides/patterns', label: 'Check a widget against its ARIA pattern' },
         { href: '/guides/recording', label: 'Record a screen reader session' },
         { href: '/guides/mobile', label: 'Test a mobile app' },
         { href: '/guides/troubleshooting', label: 'Troubleshooting' },
      ],
   },
   {
      title: 'Automate',
      links: [
         { href: '/guides/vitest', label: 'Test with Vitest' },
         { href: '/guides/testing', label: 'Write screen reader tests' },
         { href: '/guides/scripting', label: 'Script the CLI' },
         { href: '/guides/ci', label: 'Run in CI' },
         {
            href: '/guides/compatibility-api',
            label: 'Check screen reader support in code',
         },
      ],
   },
   {
      title: 'AI agents',
      links: [
         { href: '/guides/agents', label: 'Set up an AI agent' },
         { href: '/guides/audit', label: 'Audit a site with AI agents' },
      ],
   },
   {
      title: 'Concepts',
      links: [
         { href: '/screen-readers', label: 'Screen readers' },
         { href: '/test-methods', label: 'Test methods' },
         { href: '/relevant-criteria', label: 'Relevant criteria' },
      ],
   },
   {
      title: 'Reference',
      links: [
         { href: '/reference/cli', label: 'CLI' },
         { href: '/reference/mcp', label: 'MCP tools' },
         { href: '/reference/api', label: 'TypeScript API' },
         { href: '/reference/wcag-data', label: 'WCAG data' },
         { href: '/compatibility', label: 'Screen reader compatibility' },
         { href: '/glossary', label: 'Glossary' },
      ],
   },
];
