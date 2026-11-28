import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const ignored = new Set(['node_modules', '.git', 'dist', 'coverage', 'playwright-report', 'test-results']);
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (ignored.has(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
const errors = [];
const files = walk(root);
for (const path of files.filter(p => p.endsWith('.md'))) {
  const content = readFileSync(path, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const match of content.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)) {
    const target = match[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const local = target.split('#')[0];
    if (local && !existsSync(resolve(dirname(path), local))) errors.push(`${path}: broken link ${target}`);
  }
}
for (const path of files.filter(p => p.endsWith('.json'))) {
  try { JSON.parse(readFileSync(path, 'utf8')); } catch (error) { errors.push(`${path}: ${error.message}`); }
}
const backlog = readFileSync(join(root, 'docs/delivery/backlog.md'), 'utf8');
const progress = readFileSync(join(root, 'docs/delivery/progress.md'), 'utf8');
const taskIds = [...backlog.matchAll(/^\| (E-\d+) \|/gm)].map(m => m[1]);
const rows = [...progress.matchAll(/^\| (E-\d+) \| ([A-Z_]+) \|/gm)];
const progressIds = rows.map(m => m[1]);
if (new Set(taskIds).size !== taskIds.length || new Set(progressIds).size !== progressIds.length) errors.push('Duplicate task ID');
for (const id of taskIds) if (!progressIds.includes(id)) errors.push(`Missing progress row: ${id}`);
for (const [_, id, status] of rows) {
  if (!taskIds.includes(id)) errors.push(`Unknown progress task: ${id}`);
  if (!['TODO', 'IN_PROGRESS', 'BLOCKED', 'AWAITING_REVIEW', 'DONE'].includes(status)) errors.push(`Invalid status for ${id}`);
  if (status === 'DONE' && !existsSync(join(root, `docs/delivery/receipts/${id}.md`))) errors.push(`DONE without receipt: ${id}`);
}
const catalog = readFileSync(join(root, 'docs/architecture/catalog.md'), 'utf8').split('## Proposed')[0];
for (const match of catalog.matchAll(/`(src\/[^`]+)`/g)) if (!existsSync(join(root, match[1]))) errors.push(`Catalog entry missing: ${match[1]}`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Seed checks passed: ${files.filter(p => p.endsWith('.md')).length} Markdown files, ${taskIds.length} backlog tasks; local links, JSON, progress and catalog.`);
