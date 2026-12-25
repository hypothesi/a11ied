import type { Command } from 'commander';
import type * as ExecuteModule from '../lib/execute.js';
import type * as RenderModule from '../renderers/drive.js';
import {
   driverFocusMatchSchema,
   portableDriverVerbSchema,
   type DriverFocusTarget,
} from '@a11ied/contracts';
import { getPortableCommand } from '@a11ied/core';
import { addPhraseOption } from '../lib/options.js';
import { parseChoiceOption, parsePositiveCountOption } from '../lib/parse-options.js';
import { getDriveKeyHelp } from './drive-key-help.js';
import { registerDirectionCommand } from './drive-navigate.js';
import {
   addDriveActionOptions,
   addDriveAutoStartOptions,
   addDriveNavigationOptions,
   DRIVE_GROUPS,
   type DriveActionOptions,
   type DriveAutoStartOptions,
} from './drive-options.js';

interface FocusActionOptions extends DriveActionOptions {
   app?: string;
   bundleId?: string;
   process?: string;
   pid?: string;
   windowTitle?: string;
   match?: string;
}

interface DriveRunner {
   executeDriveActionCommand: typeof ExecuteModule.executeDriveActionCommand;
   renderDriveReadText: typeof RenderModule.renderDriveReadText;
}

async function loadDriveRunner(): Promise<DriveRunner> {
   const [{ executeDriveActionCommand }, { renderDriveReadText }] = await Promise.all([
      import('../lib/execute.js'),
      import('../renderers/drive.js'),
   ]);
   return { executeDriveActionCommand, renderDriveReadText };
}

/**
 * The navigate-through-the-page verbs among interact, stop-interacting, activate, top,
 * bottom, and escape; the rest belong to "Interact with controls".
 */
const NAVIGATE_VERBS: ReadonlySet<string> = new Set(['top', 'bottom']);

function groupForVerb(verb: string): string {
   return NAVIGATE_VERBS.has(verb) ? DRIVE_GROUPS.navigate : DRIVE_GROUPS.interact;
}

/**
 * Registers next and previous with their kinds, then top, bottom, interact,
 * stop-interacting, activate, and escape.
 */
export function registerNavigationCommands(driveCommand: Command): void {
   registerDirectionCommand(driveCommand, 'next');
   registerDirectionCommand(driveCommand, 'previous');
   for (const verb of portableDriverVerbSchema.exclude(['next', 'previous']).options) {
      const description = getPortableCommand(verb).description;
      addDriveNavigationOptions(
         driveCommand
            .command(verb)
            .helpGroup(groupForVerb(verb))
            .summary(description)
            .description(description),
      ).action(async (options: DriveActionOptions) => {
         const { executeDriveActionCommand, renderDriveReadText } =
            await loadDriveRunner();
         await executeDriveActionCommand({
            subcommand: verb,
            request: { action: verb },
            options,
            renderText: renderDriveReadText,
         });
      });
   }
}

export function registerReadCommand(driveCommand: Command): void {
   addDriveNavigationOptions(
      driveCommand
         .command('read')
         .helpGroup(DRIVE_GROUPS.navigate)
         .summary('Read the current item without moving.')
         .description(
            'Read the current item without moving: role, name, value, states, and the phrase, with the source of each.',
         ),
   ).action(async (options: DriveActionOptions) => {
      const { executeDriveActionCommand, renderDriveReadText } = await loadDriveRunner();
      await executeDriveActionCommand({
         subcommand: 'read',
         request: { action: 'read' },
         options,
         renderText: renderDriveReadText,
      });
   });
}

export function registerPressCommand(driveCommand: Command): void {
   addPhraseOption(
      addDriveAutoStartOptions(
         driveCommand
            .command('press <chord...>')
            .helpGroup(DRIVE_GROUPS.interact)
            .summary('Press key chords in order, one chord per argument.')
            .description('Press key chords in order, one chord per argument.')
            .addHelpText('after', () => getDriveKeyHelp()),
      ),
   ).action(async (chords: string[], options: DriveAutoStartOptions) => {
      const { executeDriveActionCommand, renderDriveReadText } = await loadDriveRunner();
      await executeDriveActionCommand({
         subcommand: 'press',
         commandLine: `press ${chords.join(' ')}`,
         request: { action: 'press', payload: { keys: chords } },
         autoStart: true,
         options,
         renderText: renderDriveReadText,
      });
   });
}

export function registerTypeCommand(driveCommand: Command): void {
   addPhraseOption(
      addDriveAutoStartOptions(
         driveCommand
            .command('type <text>')
            .helpGroup(DRIVE_GROUPS.interact)
            .summary('Type text through the active target.')
            .description('Type text through the active target.'),
      ),
   ).action(async (text: string, options: DriveAutoStartOptions) => {
      const { executeDriveActionCommand, renderDriveReadText } = await loadDriveRunner();
      await executeDriveActionCommand({
         subcommand: 'type',
         request: { action: 'type', payload: { text } },
         autoStart: true,
         options,
         renderText: renderDriveReadText,
      });
   });
}

function buildFocusPayload(options: FocusActionOptions): DriverFocusTarget | undefined {
   const payload: DriverFocusTarget = {};
   if (options.app) {
      payload.appName = options.app;
   }
   if (options.bundleId) {
      payload.bundleId = options.bundleId;
   }
   if (options.process) {
      payload.processName = options.process;
   }
   if (options.windowTitle) {
      payload.windowTitle = options.windowTitle;
      payload.match =
         parseChoiceOption(driverFocusMatchSchema, options.match, 'match') ?? 'contains';
   }
   const pid = parsePositiveCountOption(options.pid, 'pid');
   if (pid !== undefined) {
      payload.pid = pid;
   }
   return Object.keys(payload).length > 0 ? payload : undefined;
}

export function registerFocusCommand(driveCommand: Command): void {
   addDriveActionOptions(
      driveCommand
         .command('focus')
         .helpGroup(DRIVE_GROUPS.interact)
         .summary('Bring a window to the front.')
         .description(
            'Bring a window to the front. With no options, refocus the app the session opened.',
         )
         .option('--app <name>', 'macOS app name to bring to the front.')
         .option('--bundle-id <id>', 'macOS bundle identifier to focus.')
         .option('--process <name>', 'Windows process name to focus.')
         .option('--pid <pid>', 'Windows process id to focus.')
         .option('--window-title <title>', 'Window title to focus.')
         .option('--match <mode>', 'Window title match: contains or exact.'),
   ).action(async (options: FocusActionOptions) => {
      const { executeDriveActionCommand, renderDriveReadText } = await loadDriveRunner();
      await executeDriveActionCommand({
         subcommand: 'focus',
         request: () => ({ action: 'focus', payload: buildFocusPayload(options) }),
         options,
         renderText: renderDriveReadText,
      });
   });
}

export function registerCheckpointCommand(driveCommand: Command): void {
   addDriveActionOptions(
      driveCommand
         .command('checkpoint <label>')
         .helpGroup(DRIVE_GROUPS.assert)
         .summary('Mark a named point in the transcript for --since.')
         .description('Mark a named point in the transcript for --since.'),
   ).action(async (label: string, options: DriveActionOptions) => {
      const { executeDriveActionCommand, renderDriveReadText } = await loadDriveRunner();
      await executeDriveActionCommand({
         subcommand: 'checkpoint',
         commandLine: `checkpoint ${label}`,
         request: { action: 'checkpoint', payload: { label } },
         options,
         renderText: renderDriveReadText,
      });
   });
}
