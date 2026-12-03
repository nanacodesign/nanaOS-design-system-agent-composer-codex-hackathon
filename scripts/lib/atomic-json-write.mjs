import { randomUUID } from 'node:crypto';
import { rename, rm, writeFile } from 'node:fs/promises';

// Readers see the previous complete JSON or the next complete JSON. Each
// writer owns its temporary file, including when multiple processes overlap.
export async function writeAtomicJson(file, content) {
  JSON.parse(content);
  const temporary = `${file}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, content, { encoding: 'utf8', flag: 'wx' });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}
