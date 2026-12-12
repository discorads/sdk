import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

/** A request the fake API received. */
export interface ReceivedRequest {
  method: string;
  path: string;
  authorization: string | undefined;
  body: unknown;
}

/** What the fake API answers to one request. */
export interface Reply {
  status?: number;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
  delayMs?: number;
}

/** A local HTTP server that stands in for the DiscorAds API. */
export interface ApiServer {
  baseUrl: string;
  requests: ReceivedRequest[];
  reply(handler: (request: ReceivedRequest) => Reply): void;
  close(): Promise<void>;
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(chunk as Buffer);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text === '' ? undefined : JSON.parse(text);
}

function listen(server: Server): Promise<number> {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve((server.address() as AddressInfo).port));
  });
}

/** Starts the fake API on a free local port. */
export async function startApiServer(): Promise<ApiServer> {
  const requests: ReceivedRequest[] = [];
  let handler: (request: ReceivedRequest) => Reply = () => ({ status: 404 });

  const server = createServer(async (incoming, outgoing) => {
    const received: ReceivedRequest = {
      method: incoming.method ?? '',
      path: incoming.url ?? '',
      authorization: incoming.headers.authorization,
      body: await readBody(incoming),
    };
    requests.push(received);
    const reply = handler(received);
    if (reply.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, reply.delayMs));
    }
    outgoing.writeHead(reply.status ?? 200, {
      'content-type': 'application/json',
      ...reply.headers,
    });
    outgoing.end(reply.rawBody ?? (reply.body === undefined ? '' : JSON.stringify(reply.body)));
  });

  const port = await listen(server);

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    requests,
    reply(next) {
      handler = next;
    },
    close() {
      server.closeAllConnections();
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
