const http = require('node:http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Development only: passes /api on to the local API. A phone then needs to reach just this dev server,
// and the API can stay closed to the rest of the network.
const api = new URL(process.env.API_URL ?? 'http://localhost:5080');
config.server.enhanceMiddleware = (metro) => (req, res, next) => {
  if (!req.url.startsWith('/api/')) return metro(req, res, next);
  const upstream = http.request(
    { hostname: api.hostname, port: api.port, path: req.url, method: req.method, headers: req.headers },
    (response) => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    },
  );
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(upstream);
};

module.exports = config;
