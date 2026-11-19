import http from 'http';
import { supabaseAdmin } from './supabase';

const PORT = process.env.PORT || 4000;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check
  if (url.pathname === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      service: 'banao-buzz-api',
      timestamp: new Date().toISOString(),
      privacy: 'zero-input-retention-enforced'
    }));
    return;
  }

  // Telemetry track endpoint: Record tool usage count
  if (url.pathname === '/api/telemetry/track' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        const { userId, toolId, categoryId } = payload;

        // Strict Privacy Check: Reject if payload attempts to smuggle input or output content
        if (payload.input || payload.data || payload.content || payload.file) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: 'Violation of Zero-Retention Policy: Content payloads are strictly forbidden.'
          }));
          return;
        }

        if (!userId || !toolId || !categoryId) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Missing required fields: userId, toolId, categoryId' }));
          return;
        }

        // Call Supabase RPC
        const { error } = await supabaseAdmin.rpc('increment_tool_usage', {
          p_tool_id: toolId,
          p_category_id: categoryId
        });

        if (error) {
          // Fallback direct upsert if RPC is unavailable in local sandbox
          await supabaseAdmin
            .from('user_feature_usage')
            .upsert({
              user_id: userId,
              tool_id: toolId,
              category_id: categoryId,
              last_used_at: new Date().toISOString()
            }, { onConflict: 'user_id,tool_id' });
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, toolId }));
      } catch (err: any) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Fallback 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Route not found' }));
});

server.listen(PORT, () => {
  console.log(`Banao Buzz API service running on port ${PORT}`);
});
