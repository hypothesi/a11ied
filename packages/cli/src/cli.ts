#!/usr/bin/env node

import { runProgram } from './program.js';
import { shouldShowUpdateNotice, shouldSkipStartupMaintenance } from './lib/startup.js';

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
