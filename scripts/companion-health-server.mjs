import http from 'http';

const PORT = 4242;

const server = http.createServer((req, res) => {
  // Ultra-permissive CORS for browser extensions like Floto Design QA
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, HEAD');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const payload = JSON.stringify({
    status: 'healthy',
    service: 'local-companion-responder',
    floto: 'ready',
    port: PORT,
    timestamp: new Date().toISOString()
  });

  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload)
  });
  res.end(payload);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} is already in use by another companion process.`);
  } else {
    console.error('Server error:', err);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Companion health responder active on 0.0.0.0:${PORT} (http://127.0.0.1:${PORT}/health)`);
});
