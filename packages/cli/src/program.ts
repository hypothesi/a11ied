import { Command, CommanderError, type ParseOptions } from 'commander';
import { cliExitCodes, doctorRequestSchema } from '@a11ied/contracts';
import { registerSessionCommands } from './commands/drive.js';
import { registerAxeCommand } from './commands/axe.js';
import { registerTreeCommand } from './commands/tree.js';
import { registerAuditCommand } from './commands/audit/index.js';
import { toUsageError } from './commands/audit/run.js';
import { registerCaptureCommand } from './commands/capture.js';
import { registerCheckCommand } from './commands/check.js';
import { registerSetupCommand } from './commands/setup.js';
import { registerTalkBackCommand } from './commands/talkback.js';
import { registerUpdateCommand } from './commands/update.js';
import { registerPatternCommands } from './commands/pattern.js';
import { registerSearchCommand } from './commands/search.js';
import { registerWcagCommands } from './commands/wcag.js';
import {
   formatCommanderMessage,
   reportCommanderError,
   reportUncaughtError,
} from './lib/commander-errors.js';
import { CLI_VERSION } from './lib/constants.js';
import { dim, getTerminalWidth, heading } from './lib/format.js';
import type { CommandExecution } from './lib/helpers.js';
import { renderFullHelp, subcommandTerm, TOP_LEVEL_GROUPS } from './lib/help.js';
import { styleCommandText } from './lib/text.js';

/** Process.argv starts with the node binary and the script path. */
const NODE_ARG_COUNT = 2;

const NEXT_STEPS_HELP = dim(
   '\nRun a1 <command> --help for its options. Every command also takes --json.\n',
);

interface DoctorCommandOptions {
   json?: boolean;
   strict?: boolean;
   task?: string;
   sr?: string;
   recording?: boolean;
}

async function executeDoctorCommand(options: DoctorCommandOptions): Promise<void> {
   const [{ executeCommand }, { CliUsageError, createDoctorReport }, renderers] =
      await Promise.all([
         import('./lib/execute.js'),
         import('@a11ied/core'),
         import('./renderers/index.js'),
      ]);

   await executeCommand(
      {
         family: 'doctor',
         subcommand: 'doctor',
         wcagVersion: undefined,
         json: options.json,
      },
      () => {
         const request = doctorRequestSchema.safeParse({
            task: options.task,
            target: options.sr,
            recording: options.recording,
         });
         if (!request.success) {
            const [issue] = request.error.issues;
            throw new CliUsageError(
               'validation-error',
               `${issue?.path.join('.') ?? 'options'}: ${issue?.message ?? 'not valid'}`,
            );
         }
         const report = createDoctorReport(undefined, request.data);
         const execution: CommandExecution = {
            result: report,
         };
         if (options.strict && !report.ready) {
            execution.exitCode = cliExitCodes.environment;
         }
         return execution;
      },
      renderers.renderDoctorEnvelopeText,
   );
}

function registerDoctorCommand(program: Command): void {
   program
      .command('doctor')
      .helpGroup(TOP_LEVEL_GROUPS.setUp)
      .summary('Check the browser and screen reader setup.')
      .description(
         'Check this machine for browser and screen reader readiness, and list the setup steps still needed.',
      )
      .option('--json', 'Print JSON instead of human-readable text.')
      .option('--task <task>', 'Check all, scan, reader, or audit prerequisites.', 'all')
      .option('--sr <reader>', 'Check voiceover, nvda, or virtual.')
      .option(
         '--recording',
         'With --task reader or audit, also check screen recording permission; captures a temporary video on macOS.',
      )
      .option(
         '--strict',
         `Exit with code ${cliExitCodes.environment} when a required setup step is missing.`,
      )
      .action(executeDoctorCommand);
}

function registerMcpCommand(program: Command): void {
   program
      .command('mcp')
      .helpGroup(TOP_LEVEL_GROUPS.other)
      .summary('Serve the MCP tools over stdio.')
      .description('Start the MCP stdio server.')
      .action(async () => {
         const { startMcpServer } = await import('@a11ied/mcp-server');
         await startMcpServer();
      });
}

function registerHelpAllCommand(program: Command): void {
   program
      .command('help-all')
      .helpGroup(TOP_LEVEL_GROUPS.other)
      .summary("Print every command's help.")
      .description('Print help for the full command tree in one shot.')
      .action(async () => {
         const [core, renderers] = await Promise.all([
            import('@a11ied/core'),
            import('./renderers/drive.js'),
         ]);
         const driveCommands = renderers.formatDriveCommands(core.listDriverCommands());
         process.stdout.write(
            `${renderFullHelp(program, {
               extraBlocks: [styleCommandText(driveCommands)],
            })}\n`,
         );
      });
}

/** Registers every top-level command, in the order its group is listed in `a1 --help`. */
function registerAllCommands(program: Command): void {
   registerAuditCommand(program);
   registerCheckCommand(program);
   registerCaptureCommand(program);
   registerAxeCommand(program);
   registerTreeCommand(program);
   registerSessionCommands(program);
   registerTalkBackCommand(program);
   registerWcagCommands(program);
   registerPatternCommands(program);
   registerSearchCommand(program);
   registerDoctorCommand(program);
   registerSetupCommand(program);
   registerUpdateCommand(program);
   registerMcpCommand(program);
   registerHelpAllCommand(program);
}

/** Builds the public a1 CLI command tree. */
export function buildCli(): Command {
   const program = new Command();

   program
      .name('a1')
      .description('CLI-first accessibility automation for VoiceOver, NVDA, and MCP.')
      .version(CLI_VERSION, '-V, --version', 'Print the version number.')
      // Inherited by every command registered below.
      .helpOption('-h, --help', 'Show help for this command.')
      .enablePositionalOptions()
      .configureHelp({
         sortOptions: false,
         sortSubcommands: false,
         subcommandTerm,
         styleTitle: (text: string) => heading(text),
      })
      .configureOutput({
         getOutHelpWidth: () => getTerminalWidth(),
         getErrHelpWidth: () => getTerminalWidth(),
         outputError: (message, write) => {
            write(`Error: ${formatCommanderMessage(message)}`);
         },
      })
      .addHelpText('after', NEXT_STEPS_HELP)
      // Realizes the help command now, so it lands in this group, not "Commands:".
      .commandsGroup(TOP_LEVEL_GROUPS.other)
      .helpCommand('help [command]', 'Show help for a command.')
      // Set before the commands are registered, so each one inherits it.
      .exitOverride();

   registerAllCommands(program);

   return program;
}

/** Parses and runs one command line, turning Commander's own errors into usage errors. */
export async function runProgram(
   argv: readonly string[],
   options?: ParseOptions,
): Promise<void> {
   const userArgs = options?.from === 'user' ? argv : argv.slice(NODE_ARG_COUNT);
   const program = buildCli();
   try {
      await program.parseAsync(argv, options);
   } catch (error) {
      if (error instanceof CommanderError) {
         reportCommanderError(error, { program, userArgs });
         return;
      }
      reportUncaughtError(toUsageError(error), { program, userArgs });
   }
}
