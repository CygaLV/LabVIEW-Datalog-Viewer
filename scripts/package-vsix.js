const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
const semver = require('semver');
const { createVSIX } = require('@vscode/vsce');
const yauzl = require('yauzl');

const expectedIdentity = {
  name: 'labview-datalog-viewer',
  displayName: 'LabVIEW Datalog Viewer',
  publisher: 'Cyga',
  icon: 'media/icon.png',
};

async function readJson(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch (error) {
    throw new Error(`Could not read ${filePath}: ${error.message}`);
  }
}

async function validateAsset(rootDirectory, relativePath) {
  try {
    await fs.access(path.join(rootDirectory, relativePath));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`Required package asset is missing: ${relativePath}`);
    }
    throw error;
  }
}

function validateIdentity(manifest) {
  for (const [field, expectedValue] of Object.entries(expectedIdentity)) {
    if (manifest[field] !== expectedValue) {
      throw new Error(`package.json ${field} must be "${expectedValue}".`);
    }
  }

  if (
    typeof manifest.description !== 'string'
    || !/community-built/i.test(manifest.description)
    || !/not affiliated with or endorsed by NI/i.test(manifest.description)
  ) {
    throw new Error(
      'package.json description must identify the extension as community-built and not affiliated with or endorsed by NI.',
    );
  }

  let repositoryUrl;
  try {
    repositoryUrl = new URL(manifest.repository?.url);
  } catch {
    throw new Error('package.json repository.url must point to the project GitHub repository.');
  }
  const repositoryPath = repositoryUrl.pathname
    .replace(/\.git$/i, '')
    .replace(/\/$/, '')
    .toLowerCase();
  if (
    repositoryUrl.protocol !== 'https:'
    || repositoryUrl.hostname.toLowerCase() !== 'github.com'
    || repositoryPath !== '/cygalv/labview-datalog-viewer'
  ) {
    throw new Error('package.json repository.url must point to the project GitHub repository.');
  }
}

function getVersionEntries(manifest, lockfile) {
  const entries = [
    { name: 'package.json.version', value: manifest.version },
    { name: 'package-lock.json.version', value: lockfile.version },
    {
      name: 'package-lock.json.packages[""].version',
      value: lockfile.packages?.['']?.version,
    },
  ];

  for (const entry of entries) {
    if (typeof entry.value !== 'string' || semver.valid(entry.value) === null) {
      throw new Error(`${entry.name} must contain a valid semantic version.`);
    }
  }

  return entries;
}

function getHighestVersion(entries) {
  return entries.reduce((highest, entry) => (
    semver.gt(entry.value, highest.value) ? entry : highest
  )).value;
}

async function requestVersionAlignment(entries, highestVersion, hasEqualPrecedenceMismatch) {
  const currentVersions = entries.map(({ name, value }) => `${name}=${value}`).join(', ');
  const proposal = hasEqualPrecedenceMismatch
    ? `Some values have equal SemVer precedence; align all differing versions to ${highestVersion}?`
    : `Align lower versions to ${highestVersion}?`;
  console.warn(`Version mismatch: ${currentVersions}. ${proposal}`);
  const terminal = readline.createInterface({ input: stdin, output: stdout });
  try {
    const answer = await terminal.question('Continue? [y/N] ');
    return /^(y|yes)$/i.test(answer.trim());
  } finally {
    terminal.close();
  }
}

async function alignVersions(rootDirectory, manifest, lockfile, highestVersion) {
  if (manifest.version !== highestVersion) {
    manifest.version = highestVersion;
  }
  if (lockfile.version !== highestVersion) {
    lockfile.version = highestVersion;
  }
  if (lockfile.packages[''].version !== highestVersion) {
    lockfile.packages[''].version = highestVersion;
  }

  await fs.writeFile(
    path.join(rootDirectory, 'package.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  await fs.writeFile(
    path.join(rootDirectory, 'package-lock.json'),
    `${JSON.stringify(lockfile, null, 2)}\n`,
  );
}

async function readArchive(packagePath) {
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

async function verifyPackage(packagePath, manifest) {
  const entries = await readArchive(packagePath);
  const embeddedManifest = entries.get('extension/package.json');
  if (!embeddedManifest) {
    throw new Error('The VSIX does not contain extension/package.json.');
  }

  let packagedIdentity;
  try {
    packagedIdentity = JSON.parse(embeddedManifest.toString('utf8'));
  } catch (error) {
    throw new Error(`The VSIX contains an invalid extension manifest: ${error.message}`);
  }
  if (
    packagedIdentity.name !== manifest.name
    || packagedIdentity.version !== manifest.version
    || packagedIdentity.publisher !== manifest.publisher
  ) {
    throw new Error('The VSIX extension manifest does not match the reconciled package identity and version.');
  }
  if (!entries.has('extension/readme.md')) {
    throw new Error('The VSIX does not contain the user-facing README.');
  }
  if (!entries.has('extension/media/icon.png')) {
    throw new Error('The VSIX does not contain media/icon.png.');
  }
}

async function packageExtension() {
  const rootDirectory = path.resolve(__dirname, '..');
  const manifestPath = path.join(rootDirectory, 'package.json');
  const lockfilePath = path.join(rootDirectory, 'package-lock.json');
  let manifest = await readJson(manifestPath);
  let lockfile = await readJson(lockfilePath);

  validateIdentity(manifest);
  await validateAsset(rootDirectory, 'README.md');
  await validateAsset(rootDirectory, 'media/icon.png');

  let versionEntries = getVersionEntries(manifest, lockfile);
  const versionsDiffer = versionEntries.some(({ value }) => value !== versionEntries[0].value);
  if (versionsDiffer) {
    const highestVersion = getHighestVersion(versionEntries);
    const hasEqualPrecedenceMismatch = versionEntries.some(
      ({ value }) => value !== highestVersion && semver.compare(value, highestVersion) === 0,
    );
    if (
      !(await requestVersionAlignment(
        versionEntries,
        highestVersion,
        hasEqualPrecedenceMismatch,
      ))
    ) {
      throw new Error('Version reconciliation was declined; no VSIX was created.');
    }

    await alignVersions(rootDirectory, manifest, lockfile, highestVersion);
    manifest = await readJson(manifestPath);
    lockfile = await readJson(lockfilePath);
    versionEntries = getVersionEntries(manifest, lockfile);
    if (versionEntries.some(({ value }) => value !== highestVersion)) {
      throw new Error('Version reconciliation did not synchronize all package root versions.');
    }
  }

  const outputDirectory = path.join(rootDirectory, 'builds');
  await fs.mkdir(outputDirectory, { recursive: true });
  const fileName = `${manifest.name}-${manifest.version}.vsix`;
  const packagePath = path.join(outputDirectory, fileName);
  const temporaryPackagePath = path.join(
    outputDirectory,
    `.${fileName}.${randomUUID()}.tmp.vsix`,
  );

  try {
    await createVSIX({ cwd: rootDirectory, packagePath: temporaryPackagePath });
    await verifyPackage(temporaryPackagePath, manifest);
    await fs.rename(temporaryPackagePath, packagePath);
  } catch (error) {
    await fs.rm(temporaryPackagePath, { force: true });
    throw error;
  }

  console.log(`Created ${packagePath}`);
}

if (require.main === module) {
  packageExtension().catch((error) => {
    console.error('Failed to package the extension:', error);
    process.exitCode = 1;
  });
}
