/** Points Git at the shared hooks. Quietly does nothing outside a Git checkout. */
import { execFileSync } from 'node:child_process';
try { execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { stdio: 'ignore' }); } catch { /* not a checkout */ }
