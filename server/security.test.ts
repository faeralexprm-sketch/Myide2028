import test from 'node:test';
import assert from 'node:assert/strict';
import { scanCodeSecurity, buildAutoFixPatch, parseGitHubRepoUrl } from './security';

test('parseGitHubRepoUrl accepts valid github.com https URLs only', () => {
  assert.deepEqual(parseGitHubRepoUrl('https://github.com/prometheus/infinity.git'), {
    owner: 'prometheus',
    repo: 'infinity',
  });
  assert.equal(parseGitHubRepoUrl('http://github.com/a/b'), null);
  assert.equal(parseGitHubRepoUrl('https://evil.example/a/b'), null);
  assert.equal(parseGitHubRepoUrl('https://github.com/../etc/passwd'), null);
  assert.equal(parseGitHubRepoUrl('javascript:alert(1)'), null);
});

test('scanCodeSecurity detects eval and hardcoded secrets', () => {
  const code = `const apiKey = "abcd1234567890";\neval("1+1");`;
  const findings = scanCodeSecurity(code);
  assert.equal(findings.some((f) => f.title.includes('eval')), true);
  assert.equal(findings.some((f) => f.title.includes('секрет')), true);
});

test('buildAutoFixPatch remediates eval, innerHTML, and missing export', () => {
  const code = `const el = document.getElementById('x');\nel.innerHTML = userInput;\neval(code);`;
  const { diffPatch, patchedContent } = buildAutoFixPatch(code, 'src/shared/test.ts');
  assert.equal(diffPatch.length, 3);
  assert.equal(patchedContent.includes('textContent ='), true);
  assert.equal(patchedContent.includes('SENTINEL BLOCKED eval'), true);
  assert.equal(patchedContent.includes('export {};'), true);
});
