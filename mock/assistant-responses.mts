import { readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AssistantResponseSource } from './types.mts';

const responsesDirectory = fileURLToPath(new URL('./responses', import.meta.url));
const fallbackResponseName = 'short-summary';

export function listAssistantResponseNames(): string[] {
  return readdirSync(responsesDirectory)
    .filter((fileName) => extname(fileName) === '.md')
    .map((fileName) => basename(fileName, '.md'))
    .sort();
}

export function readAssistantResponse(source: AssistantResponseSource): string {
  if (source.type === 'custom') {
    return source.content;
  }

  return readPresetResponse(source.name);
}

function readPresetResponse(name: string): string {
  const safeName = listAssistantResponseNames().includes(name) ? name : fallbackResponseName;
  return readFileSync(join(responsesDirectory, `${safeName}.md`), 'utf8');
}
