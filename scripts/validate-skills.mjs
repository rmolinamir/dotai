import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const canonical = realpathSync('skills');
assert.equal(canonical, path.join(root, 'skills'), 'skills must stay inside the checkout');
for (const dir of ['.agents/skills', '.claude/skills']) {
  assert.equal(realpathSync(dir), canonical, `${dir} must resolve to skills/`);
}

// Hash used by version 1 lockfiles (Skills CLI 1.7.x). Kept until the next
// `npm run skills:update` rewrites skills-lock.json as version 2.
function legacyContentHash(base) {
  const files = [];
  function collect(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory() && !['.git', 'node_modules'].includes(entry.name)) collect(full);
      else if (entry.isFile()) files.push([path.relative(base, full).split(path.sep).join('/'), readFileSync(full)]);
    }
  }
  collect(base);
  files.sort(([a], [b]) => a.localeCompare(b));
  const hash = createHash('sha256');
  for (const [name, content] of files) hash.update(name).update(content);
  return hash.digest('hex');
}

const lock = JSON.parse(readFileSync('skills-lock.json', 'utf8'));
assert.ok([1, 2].includes(lock.version), `skills-lock.json: unsupported version ${lock.version}`);

// Version 2 lockfiles use the pinned Skills CLI's public API to verify
// content hashes without depending on internal build chunks.
const installed = lock.version === 2
  ? (await (await import('skills')).listSkills({ cwd: root, scope: 'project' })).skills
  : [];

for (const [name, entry] of Object.entries(lock.skills)) {
  assert.match(name, /^[a-z0-9-]+$/);
  assert.equal(entry.sourceType, 'github', `${name}: expected a portable GitHub source`);
  const skillDir = path.join(canonical, name);
  const message = `${name}: installed files differ from skills-lock.json; update with skills.sh`;
  if (lock.version === 1) {
    assert.equal(legacyContentHash(skillDir), entry.computedHash, message);
  } else {
    assert.match(entry.computedHash, /^[a-f0-9]{64}$/, message);
    const skill = installed.find((skill) => skill.name === name);
    assert.ok(skill && skill.status === 'tracked', message);
    assert.equal(realpathSync(skill.path), realpathSync(skillDir), message);
    assert.ok(existsSync(path.join(skillDir, 'SKILL.md')), message);
  }
}
for (const name of readdirSync('skills')) {
  assert.ok(existsSync(path.join(canonical, name, 'SKILL.md')), `${name}: missing SKILL.md`);
  for (const base of ['.codex/skills', '.config/opencode/skills']) {
    if (!existsSync(base)) continue;
    const target = path.join(base, name);
    if (existsSync(target)) assert.equal(realpathSync(target), path.join(canonical, name), `${target}: external skill target`);
  }
}
console.log(`Validated ${Object.keys(lock.skills).length} locked skills and repository-local agent paths.`);
