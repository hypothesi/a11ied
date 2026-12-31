#!/usr/bin/env node

import { getUnsupportedNodeMessage } from './lib/startup.js';

const nodeVersionMessage = getUnsupportedNodeMessage();
if (nodeVersionMessage) {
   console.error(nodeVersionMessage);
   process.exit(1);
}

const { runProgram } = await import('./program.js');
const { shouldShowUpdateNotice, shouldSkipStartupMaintenance } = await import(
   './lib/startup.js'
);

if (!shouldSkipStartupMaintenance(process.argv)) {
   const { cleanupStaleDriverSessions } = await import('@a11ied/core');
   await cleanupStaleDriverSessions().catch(() => {
      // No-op
   });
}
if (shouldShowUpdateNotice(process.argv)) {
   const { scheduleUpdateNotice } = await import('./lib/update-check.js');
   scheduleUpdateNotice();
}
await runProgram(process.argv);
