import fs from 'fs';
import path from 'path';
import { createOpenSourceZipBuffer } from '../src/server/opensourceBundle';

async function main() {
  const projectRoot = process.cwd();
  const outFile = path.resolve(projectRoot, 'pushkar-sahayak-opensource-github.zip');
  const { buffer, fileCount } = await createOpenSourceZipBuffer(projectRoot);
  fs.writeFileSync(outFile, buffer);
  console.log(
    `Created ${path.basename(outFile)} (${fileCount} files, ${(buffer.length / 1024).toFixed(1)} KB)`
  );
}

main().catch((err) => {
  console.error('Failed to build open-source ZIP:', err);
  process.exit(1);
});
