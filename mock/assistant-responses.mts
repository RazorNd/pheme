import { readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AssistantResponseBlock, AssistantResponseSource } from './types.mts';

const responsesDirectory = fileURLToPath(new URL('./responses', import.meta.url));
const fallbackResponseName = 'short-summary';

export function listAssistantResponseNames(): string[] {
  return readdirSync(responsesDirectory)
    .filter((fileName) => extname(fileName) === '.md')
    .map((fileName) => basename(fileName, '.md'))
    .sort();
}

export function readAssistantResponse(source: AssistantResponseSource): AssistantResponseBlock[] {
  if (source.type === 'custom') {
    return [{ type: 'text', text: source.content }];
  }

  if (source.type === 'scripted') {
    return structuredClone(source.content);
  }

  return [{ type: 'text', text: readPresetResponse(source.name) }];
}

function readPresetResponse(name: string): string {
  const safeName = listAssistantResponseNames().includes(name) ? name : fallbackResponseName;
  return readFileSync(join(responsesDirectory, `${safeName}.md`), 'utf8');
}
