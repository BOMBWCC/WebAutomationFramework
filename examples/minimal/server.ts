import http from 'node:http';

const port = Number(process.env.PORT ?? 4173);
const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Playwright Template</title></head>
  <body>
    <main>
      <h1>Playwright template ready</h1>
      <a data-testid="docs-link" href="#docs">Read the documentation</a>
      <section id="docs"><h2>Documentation</h2></section>
    </main>
  </body>
</html>`;

const server = http.createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(html);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Minimal test site listening on http://127.0.0.1:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
