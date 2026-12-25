#!/usr/bin/env node
/**
 * Drives one screen reader session end to end against a local fixture page and fails when
 * the reader never announces the fixture heading. CI runs this on macOS with VoiceOver
 * and on Windows with NVDA. Run it locally with `--sr virtual` to check the script itself
 * without starting a real screen reader.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

const { env: processEnv, execPath, platform } = process;

const CLI_PATH = resolve(import.meta.dirname, '..', 'packages', 'cli', 'dist', 'cli.js');
const HEADING_TEXT = 'a11ied smoke heading';
const INPUT_TEXT = 'native audit';
const NAVIGATION_STEPS = 8;
const FORM_FIELD_ATTEMPTS = 3;
const RETRY_WAIT_MS = 1000;
/**
 * VoiceOver announces the input as "a11ied smoke input edit text", NVDA as "a 11ied smoke
 * input, edit", and the simulated reader as "textbox, a11ied smoke input". The label
 * before the input has the same name and no role.
 */
const INPUT_ITEM = /a\s*11ied smoke input.*edit|textbox.*a\s*11ied smoke input/iu;
const LOCAL_HOST = '127.0.0.1';
const EPHEMERAL_PORT = 0;
const HTTP_OK = 200;
const FAILURE_EXIT_CODE = 1;
const EXIT_DRAIN_DELAY_MS = 250;
const SMOKE_BROKER_TIMEOUT_MS = 180_000;
const FIXTURE_HTML = readFileSync(
   resolve(import.meta.dirname, 'smoke-fixture.html'),
   'utf8',
);

function log(message) {
   process.stdout.write(`${message}\n`);
}

function resolveScreenReader() {
   const requested = process.argv.indexOf('--sr');
   if (requested !== -1) {
      return process.argv[requested + 1];
   }
   if (platform === 'darwin') {
      return 'voiceover';
   }
   if (platform === 'win32') {
      return 'nvda';
   }
   return 'virtual';
}

function closeServer(server) {
   return new Promise((closed) => {
      server.closeAllConnections?.();
      server.close(() => {
         closed();
      });
   });
}

function startFixtureServer() {
   const observed = { value: '', activations: 0 };
   const server = createServer((request, response) => {
      const url = new URL(request.url, `http://${LOCAL_HOST}`);
      if (url.pathname === '/typed') {
         observed.value = url.searchParams.get('value') ?? '';
      }
      if (url.pathname === '/activated') {
         observed.activations += 1;
      }
      response.writeHead(HTTP_OK, { 'content-type': 'text/html; charset=utf-8' });
      response.end(FIXTURE_HTML);
   });

   return new Promise((resolveServer) => {
      server.listen(EPHEMERAL_PORT, LOCAL_HOST, () => {
         const { port } = server.address();
         resolveServer({
            url: `http://${LOCAL_HOST}:${port}/`,
            observed,
            close: () => closeServer(server),
         });
      });
   });
}

function runCli(args) {
   log(`\n$ a1 ${args.join(' ')}`);
   return new Promise((resolveRun) => {
      const child = spawn(execPath, [CLI_PATH, ...args], {
         env: { ...processEnv, FORCE_COLOR: '0' },
         stdio: ['ignore', 'pipe', 'pipe'],
      });
      let stdout = '';
      let stderr = '';
      let settled = false;

      function finish(status) {
         if (!settled) {
            settled = true;
            child.stdout?.destroy();
            child.stderr?.destroy();
            child.unref();
            resolveRun({ status: status ?? 0, stdout, stderr });
         }
      }

      child.stdout.on('data', (data) => {
         const text = data.toString();
         stdout += text;
         process.stdout.write(text);
      });
      child.stderr.on('data', (data) => {
         const text = data.toString();
         stderr += text;
         process.stderr.write(text);
      });
      child.on('error', (error) => {
         stderr += error.message;
         finish(1);
      });
      child.on('exit', (status) => {
         // Allow a brief delay for any pending stdout/stderr data events before resolving.
         setTimeout(() => finish(status), EXIT_DRAIN_DELAY_MS);
      });
      child.on('close', (status) => {
         finish(status);
      });
   });
}

async function runCliOrFail(args) {
   const result = await runCli(args);
   if (result.status !== 0) {
      throw new Error(`a1 ${args.join(' ')} exited with ${result.status}`);
   }
   return result;
}

async function navigate(stepsRemaining) {
   if (stepsRemaining <= 0) {
      return;
   }
   await runCliOrFail(['sr', 'next']);
   await navigate(stepsRemaining - 1);
}

function hasHeading(transcriptJson) {
   const normalized = transcriptJson.toLowerCase().replaceAll(/a\s*11ied/gu, 'a11ied');
   return normalized.includes(HEADING_TEXT.toLowerCase());
}

function assertHeadingAnnounced(transcriptJson) {
   if (!hasHeading(transcriptJson)) {
      throw new Error(
         `The screen reader never announced "${HEADING_TEXT}". Transcript: ${transcriptJson}`,
      );
   }
   log(`\nHeading announced: "${HEADING_TEXT}"`);
}

function startOptions(screenReader) {
   if (screenReader === 'virtual') {
      return ['--sr', 'virtual'];
   }
   return [
      '--sr',
      screenReader,
      '--native-input',
      'guarded',
      '--timeout',
      String(SMOKE_BROKER_TIMEOUT_MS),
   ];
}

async function searchForHeading(transcriptStdout) {
   if (hasHeading(transcriptStdout)) {
      return transcriptStdout;
   }
   await runCli(['sr', 'top']);
   await runCli(['sr', 'next', 'heading']);
   await runCli(['sr', 'read']);
   const nextResult = await runCliOrFail(['sr', 'transcript', '--json']);
   if (hasHeading(nextResult.stdout)) {
      return nextResult.stdout;
   }
   await runCli(['sr', 'previous', 'heading']);
   await runCli(['sr', 'read']);
   const prevResult = await runCliOrFail(['sr', 'transcript', '--json']);
   return prevResult.stdout;
}

/** Steps item by item from the current place until the reader is on the input. */
async function stepToInput(stepsRemaining) {
   if (stepsRemaining <= 0) {
      throw new Error('The cursor never reached the input.');
   }
   const step = await runCliOrFail(['sr', 'next']);
   if (!INPUT_ITEM.test(step.stdout)) {
      await stepToInput(stepsRemaining - 1);
   }
}

/**
 * Moves the cursor to the input. On the macOS runner VoiceOver sometimes stays where it
 * was after the jump to the next form field, and the text typed afterwards goes nowhere.
 * It then says "Form element not found" or reads the hint for the link it is still on, so
 * the jump counts only when the reader announces the input. The jump is tried again, then
 * replaced by single steps.
 */
async function moveToInput(attemptsRemaining) {
   await runCliOrFail(['sr', 'top']);
   if (attemptsRemaining <= 0) {
      await stepToInput(NAVIGATION_STEPS);
      return;
   }
   const jump = await runCliOrFail(['sr', 'next', 'form-field']);
   if (INPUT_ITEM.test(jump.stdout)) {
      return;
   }
   log('\nThe reader did not move to the input. Trying again.');
   await runCliOrFail(['sr', 'wait', '--ms', String(RETRY_WAIT_MS)]);
   await moveToInput(attemptsRemaining - 1);
}

async function checkInteraction(fixture) {
   await moveToInput(FORM_FIELD_ATTEMPTS);
   /*
    * In NVDA's browse mode letters are navigation keys, so a person presses Enter to type
    * into the field (focus mode) and Escape to navigate again. Otherwise "native" moves
    * the cursor around the page and "next button" types a "b" into the field.
    */
   await runCliOrFail(['sr', 'press', 'Enter']);
   await runCliOrFail(['sr', 'type', INPUT_TEXT]);
   await runCliOrFail(['sr', 'press', 'Escape']);
   await runCliOrFail(['sr', 'next', 'button']);
   await runCliOrFail(['sr', 'activate']);
   if (fixture.observed.value !== INPUT_TEXT || fixture.observed.activations !== 1) {
      throw new Error(
         `Fixture interaction did not arrive: ${JSON.stringify(fixture.observed)}`,
      );
   }
   log('Native-style typing and one activation reached the fixture.');
}

async function runSmoke(screenReader, fixture) {
   const doctorArgs = screenReader === 'virtual' ? ['doctor'] : ['doctor', '--strict'];
   await runCliOrFail(doctorArgs);
   await runCliOrFail(['sr', 'start', ...startOptions(screenReader), fixture.url]);
   if (screenReader !== 'virtual') {
      await runCliOrFail(['sr', 'wait', '--ms', '2000']);
   }
   await navigate(NAVIGATION_STEPS);
   await runCliOrFail(['sr', 'read']);
   const transcript = await runCliOrFail(['sr', 'transcript', '--json']);
   const finalOutput = await searchForHeading(transcript.stdout);
   assertHeadingAnnounced(finalOutput);
   await checkInteraction(fixture);
}

async function main() {
   const screenReader = resolveScreenReader();
   const server = await startFixtureServer();
   log(`Screen reader smoke test: ${screenReader} against ${server.url}`);

   try {
      await runSmoke(screenReader, server);
      log('\nScreen reader smoke test passed.');
   } finally {
      await runCli(['sr', 'stop']);
      await server.close();
   }
}

try {
   await main();
   process.exit(0);
} catch (error) {
   log(`\nScreen reader smoke test failed: ${error.message}`);
   process.exit(FAILURE_EXIT_CODE);
}
