const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const yauzl = require('yauzl');

const repositoryRoot = path.resolve(__dirname, '..');
const packageScript = path.join(repositoryRoot, 'scripts', 'package-vsix.js');
const iconPath = path.join(repositoryRoot, 'media', 'icon.png');

async function createFixture({
  manifestVersion = '1.0.0',
  lockfileVersion = manifestVersion,
  rootPackageVersion = lockfileVersion,
  prepublishFails = false,
  manifestOverrides = {},
  includeReadme = true,
  includeIcon = true,
} = {}) {
  const rootDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'datalog-package-test-'));
  const scriptsDirectory = path.join(rootDirectory, 'scripts');
  const mediaDirectory = path.join(rootDirectory, 'media');
  await fs.mkdir(scriptsDirectory, { recursive: true });
  await fs.mkdir(mediaDirectory, { recursive: true });
  await fs.copyFile(packageScript, path.join(scriptsDirectory, 'package-vsix.js'));

  const manifest = {
    name: 'labview-datalog-viewer',
    displayName: 'LabVIEW Datalog Viewer',
    description: 'A community-built extension, not affiliated with or endorsed by NI.',
    version: manifestVersion,
    publisher: 'Cyga',
    repository: {
      type: 'git',
      url: 'https://github.com/CygaLV/LabVIEW-Datalog-Viewer.git',
    },
    icon: 'media/icon.png',
    engines: { vscode: '^1.85.0' },
    scripts: { 'vscode:prepublish': 'node prepublish.js' },
    ...manifestOverrides,
  };
  await fs.writeFile(
    path.join(rootDirectory, 'package.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  await fs.writeFile(
    path.join(rootDirectory, 'package-lock.json'),
    `${JSON.stringify({
      name: manifest.name,
      version: lockfileVersion,
      lockfileVersion: 3,
      requires: true,
      packages: {
        '': {
          name: manifest.name,
          version: rootPackageVersion,
        },
      },
    }, null, 2)}\n`,
  );
  if (includeReadme) {
    await fs.writeFile(path.join(rootDirectory, 'README.md'), '# LabVIEW Datalog Viewer\n');
  }
  if (includeIcon) {
    await fs.copyFile(iconPath, path.join(mediaDirectory, 'icon.png'));
  }
  await fs.writeFile(
    path.join(rootDirectory, 'prepublish.js'),
    [
      "require('node:fs').writeFileSync('prepublish-ran', 'yes');",
      prepublishFails ? 'process.exitCode = 1;' : '',
      '',
    ].join('\n'),
  );

  return {
    rootDirectory,
    manifestPath: path.join(rootDirectory, 'package.json'),
    lockfilePath: path.join(rootDirectory, 'package-lock.json'),
    markerPath: path.join(rootDirectory, 'prepublish-ran'),
    buildsDirectory: path.join(rootDirectory, 'builds'),
  };
}

function runPackaging(fixture, input = '') {
  return spawnSync(process.execPath, ['scripts/package-vsix.js'], {
    cwd: fixture.rootDirectory,
    input,
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_PATH: [
        path.join(repositoryRoot, 'node_modules'),
        process.env.NODE_PATH,
      ].filter(Boolean).join(path.delimiter),
    },
    timeout: 30000,
  });
}

async function readVsix(packagePath) {
  return new Promise((resolve, reject) => {
    yauzl.open(packagePath, { lazyEntries: true }, (openError, zipFile) => {
      if (openError) {
        reject(openError);
        return;
      }

      const entries = new Map();
      zipFile.on('error', reject);
      zipFile.on('entry', (entry) => {
        zipFile.openReadStream(entry, (streamError, stream) => {
          if (streamError) {
            reject(streamError);
            return;
          }
          const chunks = [];
          stream.on('data', (chunk) => chunks.push(chunk));
          stream.on('error', reject);
          stream.on('end', () => {
            entries.set(entry.fileName, Buffer.concat(chunks));
            zipFile.readEntry();
          });
        });
      });
      zipFile.on('end', () => resolve(entries));
      zipFile.readEntry();
    });
  });
}

test('creates a VSIX with the manifest, README, icon, and matching version', async (t) => {
  const fixture = await createFixture();
  t.after(() => fs.rm(fixture.rootDirectory, { recursive: true, force: true }));

  const result = runPackaging(fixture);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    await fs.readFile(fixture.markerPath, 'utf8'),
    'yes',
  );
  const packagePath = path.join(
    fixture.buildsDirectory,
    'labview-datalog-viewer-1.0.0.vsix',
  );
  const entries = await readVsix(packagePath);
  assert.equal(
    JSON.parse(entries.get('extension/package.json').toString('utf8')).version,
    '1.0.0',
  );
  assert.ok(entries.has('extension/readme.md'), [...entries.keys()].join('\n'));
  assert.ok(entries.has('extension/media/icon.png'), [...entries.keys()].join('\n'));
});

test('asks before raising lower lockfile versions and aligns both root fields when accepted', async (t) => {
  const fixture = await createFixture({
    manifestVersion: '1.2.0',
    lockfileVersion: '1.0.0',
    rootPackageVersion: '1.1.0',
  });
  t.after(() => fs.rm(fixture.rootDirectory, { recursive: true, force: true }));

  const result = runPackaging(fixture, 'yes\n');

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1\.2\.0/);
  const lockfile = JSON.parse(await fs.readFile(fixture.lockfilePath, 'utf8'));
  assert.equal(lockfile.version, '1.2.0');
  assert.equal(lockfile.packages[''].version, '1.2.0');
  assert.ok(
    await fs.stat(path.join(fixture.buildsDirectory, 'labview-datalog-viewer-1.2.0.vsix')),
  );
});

test('raises a lower manifest version to the higher lockfile version when accepted', async (t) => {
  const fixture = await createFixture({
    manifestVersion: '1.0.0',
    lockfileVersion: '1.2.0',
    rootPackageVersion: '1.1.0',
  });
  t.after(() => fs.rm(fixture.rootDirectory, { recursive: true, force: true }));

  const result = runPackaging(fixture, 'y\n');

  assert.equal(result.status, 0, result.stderr);
  const manifest = JSON.parse(await fs.readFile(fixture.manifestPath, 'utf8'));
  const lockfile = JSON.parse(await fs.readFile(fixture.lockfilePath, 'utf8'));
  assert.equal(manifest.version, '1.2.0');
  assert.equal(lockfile.version, '1.2.0');
  assert.equal(lockfile.packages[''].version, '1.2.0');
  assert.ok(
    await fs.stat(path.join(fixture.buildsDirectory, 'labview-datalog-viewer-1.2.0.vsix')),
  );
});

test('confirms alignment when versions differ only by build metadata', async (t) => {
  const fixture = await createFixture({
    manifestVersion: '1.0.0+manifest',
    lockfileVersion: '1.0.0+lock',
    rootPackageVersion: '1.0.0+lock',
    prepublishFails: true,
  });
  t.after(() => fs.rm(fixture.rootDirectory, { recursive: true, force: true }));

  const result = runPackaging(fixture, 'yes\n');

  assert.notEqual(result.status, 0);
  assert.match(`${result.stdout}\n${result.stderr}`, /equal SemVer precedence/i);
  const lockfile = JSON.parse(await fs.readFile(fixture.lockfilePath, 'utf8'));
  assert.equal(lockfile.version, '1.0.0+manifest');
  assert.equal(lockfile.packages[''].version, '1.0.0+manifest');
  assert.ok(await fs.stat(fixture.markerPath));
  assert.deepEqual(await fs.readdir(fixture.buildsDirectory), []);
});

test('declining version reconciliation stops before prepublish and creates no VSIX', async (t) => {
  const fixture = await createFixture({
    manifestVersion: '1.0.0',
    lockfileVersion: '1.2.0',
  });
  t.after(() => fs.rm(fixture.rootDirectory, { recursive: true, force: true }));

  const result = runPackaging(fixture, 'no\n');

  assert.notEqual(result.status, 0);
  assert.match(`${result.stdout}\n${result.stderr}`, /align|version/i);
  await assert.rejects(fs.stat(fixture.markerPath), { code: 'ENOENT' });
  await assert.rejects(fs.stat(fixture.buildsDirectory), { code: 'ENOENT' });
});

test('rejects invalid versions and mismatched identity before creating a package', async (t) => {
  const invalidVersionFixture = await createFixture({ manifestVersion: 'not-semver' });
  const invalidIdentityFixture = await createFixture({
    manifestOverrides: { publisher: 'OtherPublisher' },
  });
  t.after(async () => {
    await fs.rm(invalidVersionFixture.rootDirectory, { recursive: true, force: true });
    await fs.rm(invalidIdentityFixture.rootDirectory, { recursive: true, force: true });
  });

  const invalidVersionResult = runPackaging(invalidVersionFixture);
  const invalidIdentityResult = runPackaging(invalidIdentityFixture);

  assert.notEqual(invalidVersionResult.status, 0);
  assert.notEqual(invalidIdentityResult.status, 0);
  await assert.rejects(fs.stat(invalidVersionFixture.buildsDirectory), { code: 'ENOENT' });
  await assert.rejects(fs.stat(invalidIdentityFixture.buildsDirectory), { code: 'ENOENT' });
});

test('rejects missing documentation or icon before creating a package', async (t) => {
  const fixture = await createFixture({ includeReadme: false, includeIcon: false });
  t.after(() => fs.rm(fixture.rootDirectory, { recursive: true, force: true }));

  const result = runPackaging(fixture);

  assert.notEqual(result.status, 0);
  await assert.rejects(fs.stat(fixture.buildsDirectory), { code: 'ENOENT' });
});

test('does not create or report a VSIX when prepublish tests fail', async (t) => {
  const fixture = await createFixture({ prepublishFails: true });
  t.after(() => fs.rm(fixture.rootDirectory, { recursive: true, force: true }));

  const result = runPackaging(fixture);

  assert.notEqual(result.status, 0);
  assert.doesNotMatch(result.stdout, /Created .*\.vsix/);
  await assert.rejects(
    fs.stat(path.join(fixture.buildsDirectory, 'labview-datalog-viewer-1.0.0.vsix')),
    { code: 'ENOENT' },
  );
});
