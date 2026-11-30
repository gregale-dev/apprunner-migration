import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535');
}
const catalog = new Map([['demo-1', { id: 'demo-1', currency: 'USD', amountCents: 1250 }]]);

function reply(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

createServer({ requestTimeout: 10000, headersTimeout: 5000 }, (req, res) => {
  const path = req.url?.split('?')[0] ?? '';
  if (req.method !== 'GET') {
    res.setHeader('allow', 'GET');
    return reply(res, 405, { error: 'method_not_allowed' });
  }
  if (path === '/healthz') return reply(res, 200, { status: 'ok' });
  const item = path.startsWith('/api/catalog/') && catalog.get(path.slice('/api/catalog/'.length));
  if (!item) return reply(res, 404, { error: 'not_found' });
  return reply(res, 200, item);
}).listen(port, '0.0.0.0', () => console.log(`catalog API on port ${port}`));
