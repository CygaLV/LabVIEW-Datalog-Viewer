const fs = require('node:fs/promises');
const path = require('node:path');
const { createVSIX } = require('@vscode/vsce');
const packageJson = require('../package.json');

async function packageExtension() {
  const outputDirectory = path.resolve(__dirname, '..', 'builds');
  await fs.mkdir(outputDirectory, { recursive: true });

  const packagePath = path.join(
    outputDirectory,
    `${packageJson.name}-${packageJson.version}.vsix`,
  );
  await createVSIX({ packagePath });
  console.log(`Created ${packagePath}`);
}

packageExtension().catch((error) => {
  console.error('Failed to package the extension:', error);
  process.exitCode = 1;
});
