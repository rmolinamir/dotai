import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { listSkills } from 'skills';

const root = process.cwd();
const canonical = realpathSync('skills');
assert.equal(canonical, path.join(root, 'skills'), 'skills must stay inside the checkout');
for (const dir of ['.agents/skills', '.claude/skills']) {
  assert.equal(realpathSync(dir), canonical, `${dir} must resolve to skills/`);
}

const lock = JSON.parse(readFileSync('skills-lock.json', 'utf8'));
assert.equal(lock.version, 2, 'skills-lock.json: expected the format written by the pinned Skills CLI');

// The public list API checks v2 content hashes and reports modified skills.
// Avoid importing private build chunks that can change between releases.
const { skills: installed } = await listSkills({ cwd: root, scope: 'project' });
for (const [name, entry] of Object.entries(lock.skills)) {
  assert.match(name, /^[a-z0-9-]+$/);
  assert.equal(entry.sourceType, 'github', `${name}: expected a portable GitHub source`);
  const skillDir = path.join(canonical, name);
  const message = `${name}: installed files differ from skills-lock.json; update with skills.sh`;
  assert.match(entry.computedHash ?? '', /^[0-9a-f]{64}$/, message);
  const skill = installed.find((skill) => skill.name === name);
  assert.ok(skill && skill.status === 'tracked', message);
  assert.equal(realpathSync(skill.path), realpathSync(skillDir), message);
  assert.ok(existsSync(path.join(skillDir, 'SKILL.md')), message);
  assert.match(entry.commit ?? '', /^[0-9a-f]{40}$/, `${name}: expected a pinned upstream commit`);
}
for (const name of readdirSync('skills')) {
  assert.ok(existsSync(path.join(canonical, name, 'SKILL.md')), `${name}: missing SKILL.md`);
  for (const base of ['.codex/skills', '.config/opencode/skills']) {
    if (!existsSync(base)) continue;
    const target = path.join(base, name);
    if (existsSync(target)) assert.equal(realpathSync(target), path.join(canonical, name), `${target}: external skill target`);
  }
}
console.log(`Validated ${readdirSync('skills').length} skills, ${Object.keys(lock.skills).length} locked, and repository-local agent paths.`);
