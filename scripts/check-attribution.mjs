/**
 * Enforces the attribution policy in AGENTS.md.
 *   --message <file>  check one commit message (used by the commit-msg hook)
 *   --history         check every commit reachable from HEAD (used by CI)
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const BANNED = [
  [/^\s*co-authored-by\s*:/im, 'co-author trailer'],
  [/^\s*(claude-session|assisted-by|generated-by|ai-assisted)\s*:/im, 'AI attribution trailer'],
  [/(generated|written|created|made|built|authored)\s+(with|by|using)\s+(\[?claude|anthropic|chatgpt|openai|copilot|gemini|an? ai\b|ai\b)/i, 'AI attribution'],
  [/noreply@anthropic\.com|claude\.ai\/code/i, 'AI attribution link or address'],
];
const BANNED_IDENTITY = /claude|anthropic|copilot|chatgpt/i;

export function problems(message) {
  return BANNED.filter(([re]) => re.test(message)).map(([, why]) => why);
}

function fail(lines) {
  console.error('Blocked by the CYBERMINE attribution policy (AGENTS.md):');
  for (const l of lines) console.error('  - ' + l);
  process.exit(1);
}

const [mode, file] = process.argv.slice(2);
if (mode === '--message') {
  const found = problems(readFileSync(file, 'utf8').replace(/^#.*$/gm, ''));
  const who = execFileSync('git', ['var', 'GIT_AUTHOR_IDENT'], { encoding: 'utf8' });
  if (BANNED_IDENTITY.test(who)) found.push(`author identity is "${who.replace(/>.*/s, '>')}"`);
  if (found.length) fail(found);
} else if (mode === '--history') {
  const log = execFileSync('git', ['log', '--format=%H%x1f%an <%ae>%x1f%cn <%ce>%x1f%B%x1e'], { encoding: 'utf8' });
  const found = [];
  for (const entry of log.split('\x1e').map((s) => s.trim()).filter(Boolean)) {
    const [sha, author, committer, body] = entry.split('\x1f');
    for (const p of problems(body)) found.push(`${sha.slice(0, 8)}: ${p}`);
    if (BANNED_IDENTITY.test(author + committer)) found.push(`${sha.slice(0, 8)}: AI identity ${author} / ${committer}`);
  }
  if (found.length) fail(found);
  console.log('Attribution policy: history is clean.');
}
