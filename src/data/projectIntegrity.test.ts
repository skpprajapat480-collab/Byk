import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK5H_FILES,
  buildProjectZipUint8,
  countProjectStats,
  filterProjectFiles,
} from './project';

test('all project files have unique safe paths and non-empty contents', () => {
  const seen = new Set<string>();
  for (const file of BLOCK5H_FILES) {
    assert.ok(file.path.length > 0, 'path must not be empty');
    assert.equal(file.path.startsWith('/'), false, `path must be relative: ${file.path}`);
    assert.equal(file.path.includes('..'), false, `path must not traverse: ${file.path}`);
    assert.equal(seen.has(file.path), false, `duplicate path: ${file.path}`);
    assert.ok(file.content.trim().length > 0, `empty content: ${file.path}`);
    seen.add(file.path);
  }

  const required = [
    'settings.gradle.kts',
    'build.gradle.kts',
    'app/build.gradle.kts',
    'app/src/main/AndroidManifest.xml',
    '.github/workflows/build.yml',
    'app/src/main/assets/adult_blocklist.txt',
    'app/src/main/java/com/block5h/app/vpn/BlockVpnService.kt',
    'app/src/main/java/com/block5h/app/data/LockTimeCalculator.kt',
    'app/src/main/java/com/block5h/app/receiver/BootReceiver.kt',
    'app/src/main/java/com/block5h/app/work/WatchdogWorker.kt',
    'app/src/main/java/com/block5h/app/admin/BlockDeviceAdminReceiver.kt',
    'app/src/main/java/com/block5h/app/MainActivity.kt',
  ];
  for (const path of required) {
    assert.equal(seen.has(path), true, `missing required file: ${path}`);
  }
});

test('adult_blocklist.txt contains at least 200 unique valid lowercase domains', () => {
  const file = BLOCK5H_FILES.find((f) => f.path.endsWith('adult_blocklist.txt'));
  assert.ok(file, 'adult_blocklist.txt must exist');

  const lines = file.content
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const unique = new Set(lines);
  assert.equal(unique.size, lines.length, 'blocklist must not contain duplicates');
  assert.ok(unique.size >= 200, `expected >= 200 domains, got ${unique.size}`);

  const domainRegex = /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/;
  for (const domain of unique) {
    assert.equal(domainRegex.test(domain), true, `invalid domain format: ${domain}`);
  }
});

test('filterProjectFiles filters by category and search query accurately', () => {
  const exactMatches = filterProjectFiles(BLOCK5H_FILES, 'BlockVpnService.kt', 'All');
  assert.equal(exactMatches.length, 1);
  assert.equal(exactMatches[0].path.endsWith('BlockVpnService.kt'), true);

  const keywordMatches = filterProjectFiles(BLOCK5H_FILES, 'BlockVpnService', 'All');
  assert.ok(keywordMatches.some((f) => f.path.endsWith('BlockVpnService.kt')));
  assert.ok(keywordMatches.some((f) => f.path.endsWith('WatchdogWorker.kt')));

  const ciMatches = filterProjectFiles(BLOCK5H_FILES, '', 'CI/CD');
  assert.equal(ciMatches.length, 1);
  assert.equal(ciMatches[0].path, '.github/workflows/build.yml');
});

test('countProjectStats reports accurate totals', () => {
  const stats = countProjectStats(BLOCK5H_FILES);
  assert.equal(stats.totalFiles, BLOCK5H_FILES.length);
  assert.ok(stats.kotlinFiles >= 14);
  assert.ok(stats.blocklistDomains >= 200);
  assert.ok(stats.totalLines > 1000);
});

test('buildProjectZipUint8 emits a valid PKZIP archive', async () => {
  const bytes = await buildProjectZipUint8(BLOCK5H_FILES);
  assert.ok(bytes.length > 5000, 'ZIP archive should contain all project files');
  assert.equal(bytes[0], 0x50); // P
  assert.equal(bytes[1], 0x4b); // K
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
});
