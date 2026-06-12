import { HttpDownloadProgressEvent, HttpEvent, HttpEventType } from '@angular/common/http';
import { concatMap, OperatorFunction, scan } from 'rxjs';

interface JsonLineParserState {
  bufferedText: string;
  processedLength: number;
  records: unknown[];
}

export function parseJsonLines<T>(): OperatorFunction<HttpEvent<string>, T> {
  return (source) =>
    source.pipe(
      scan((state, event): JsonLineParserState => parseHttpTextEvent(state, event), {
        bufferedText: '',
        processedLength: 0,
        records: [],
      }),
      concatMap(({ records }) => records as T[]),
    );
}

function parseHttpTextEvent(
  state: JsonLineParserState,
  event: HttpEvent<string>,
): JsonLineParserState {
  if (event.type === HttpEventType.DownloadProgress) {
    const partialText = (event as HttpDownloadProgressEvent).partialText;

    if (partialText === undefined) {
      return { ...state, records: [] };
    }

    return parseJsonLineText(state, partialText.slice(state.processedLength), partialText.length);
  }

  if (event.type === HttpEventType.Response && typeof event.body === 'string') {
    return parseJsonLineText(
      state,
      event.body.slice(state.processedLength),
      event.body.length,
      true,
    );
  }

  return { ...state, records: [] };
}

function parseJsonLineText(
  state: JsonLineParserState,
  text: string,
  processedLength: number,
  flush = false,
): JsonLineParserState {
  const lines = `${state.bufferedText}${text}`.split(/\r?\n/);
  const bufferedText = flush ? '' : (lines.pop() ?? '');
  const records = lines.filter((line) => line.trim()).map((line): unknown => JSON.parse(line));

  return { bufferedText, processedLength, records };
}
