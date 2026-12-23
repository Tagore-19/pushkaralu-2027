import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  '.data',
  '.aistudio',
  '.gmp_cache',
]);

function isExcludedFile(name: string): boolean {
  if (name === '.DS_Store') return true;
  if (name === '.env') return true;
  if (name.startsWith('.env.') && name !== '.env.example') return true;
  const lower = name.toLowerCase();
  if (lower.endsWith('.log') || lower.endsWith('.zip') || lower.endsWith('.pdf')) {
    return true;
  }
  return false;
}

export interface BundleBuildResult {
  buffer: Buffer;
  fileCount: number;
  rootFolderName: string;
}

export async function createOpenSourceZipBuffer(
  projectRoot: string = process.cwd(),
  rootFolderName = 'pushkar-sahayak-opensource'
): Promise<BundleBuildResult> {
  const resolvedRoot = path.resolve(projectRoot);
  const zip = new JSZip();
  const rootFolder = zip.folder(rootFolderName) || zip;
  let fileCount = 0;

  const walk = (currentDir: string, relBase: string) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;

      const absPath = path.resolve(currentDir, entry.name);
      if (!absPath.startsWith(resolvedRoot + path.sep)) continue;

      const relPath = relBase ? `${relBase}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        if (EXCLUDED_DIRS.has(entry.name)) continue;
        walk(absPath, relPath);
      } else if (entry.isFile()) {
        if (isExcludedFile(entry.name)) continue;
        const content = fs.readFileSync(absPath);
        rootFolder.file(relPath, content);
        fileCount += 1;
      }
    }
  };

  walk(resolvedRoot, '');

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  return {
    buffer,
    fileCount,
    rootFolderName,
  };
}
