import type { NextFunction, Request, Response } from 'express';
import type { Observable } from 'rxjs';

declare module 'express-serve-static-core' {
  interface Response {
    ndjson<T>(source: Observable<T>): void;
  }
}

export function ndjson() {
  return (_request: Request, response: Response, next: NextFunction): void => {
    response.ndjson = (source) => {
      let completed = false;

      response.type('application/x-ndjson');
      response.setHeader('Cache-Control', 'no-cache');
      response.setHeader('Connection', 'keep-alive');
      response.setHeader('X-Accel-Buffering', 'no');
      response.flushHeaders();

      const subscription = source.subscribe({
        next: (event) => {
          response.write(`${JSON.stringify(event)}\n`);
        },
        error: (error: unknown) => {
          completed = true;
          console.error('NDJSON stream failed.', error);
          response.end();
        },
        complete: () => {
          completed = true;
          response.end();
        },
      });

      response.on('close', () => {
        if (!completed) {
          subscription.unsubscribe();
        }
      });
    };

    next();
  };
}
