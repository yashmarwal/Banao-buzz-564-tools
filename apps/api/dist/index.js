"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inMemoryUsageStore = exports.server = void 0;
const http_1 = __importDefault(require("http"));
const supabase_1 = require("./supabase");
const PORT = process.env.PORT || 4000;
// Ephemeral in-memory fallback store for local sandbox / offline execution
const inMemoryUsageStore = new Map();
exports.inMemoryUsageStore = inMemoryUsageStore;
const server = http_1.default.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    // CORS headers for local workstations and PWA clients
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }
    // Health check endpoint
    if (url.pathname === '/health' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'healthy',
            service: 'banao-buzz-api',
            timestamp: new Date().toISOString(),
            privacy: 'zero-input-retention-enforced',
            totalTelemetryEntries: inMemoryUsageStore.size
        }));
        return;
    }
    // Telemetry track endpoint: Record tool usage count without retaining content
    if (url.pathname === '/api/telemetry/track' && req.method === 'POST') {
        let body = '';
        let bytesReceived = 0;
        const MAX_TELEMETRY_BYTES = 16384; // 16KB max to protect memory
        req.on('data', chunk => {
            bytesReceived += chunk.length;
            if (bytesReceived > MAX_TELEMETRY_BYTES) {
                res.writeHead(413, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Payload too large. Telemetry packets must be minimal metadata only.' }));
                req.destroy();
                return;
            }
            body += chunk;
        });
        req.on('end', async () => {
            if (bytesReceived > MAX_TELEMETRY_BYTES)
                return;
            try {
                const payload = JSON.parse(body);
                const { userId, toolId, categoryId } = payload;
                // Strict Privacy Check: Reject if payload attempts to smuggle input or output content
                if (payload.input || payload.data || payload.content || payload.file || payload.text) {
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
                let persisted = false;
                // Attempt Supabase RPC if configured, otherwise fallback to in-memory store
                try {
                    const { error } = await supabase_1.supabaseAdmin.rpc('increment_tool_usage', {
                        p_tool_id: toolId,
                        p_category_id: categoryId
                    });
                    if (!error) {
                        persisted = true;
                    }
                    else {
                        await supabase_1.supabaseAdmin
                            .from('user_feature_usage')
                            .upsert({
                            user_id: userId,
                            tool_id: toolId,
                            category_id: categoryId,
                            last_used_at: new Date().toISOString()
                        }, { onConflict: 'user_id,tool_id' });
                        persisted = true;
                    }
                }
                catch {
                    // Graceful fallback to in-memory store in local/test sandbox environments
                    const storeKey = `${userId}:${toolId}`;
                    const current = inMemoryUsageStore.get(storeKey) || {
                        userId,
                        toolId,
                        categoryId,
                        count: 0,
                        lastUsedAt: new Date().toISOString()
                    };
                    current.count += 1;
                    current.lastUsedAt = new Date().toISOString();
                    inMemoryUsageStore.set(storeKey, current);
                }
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    success: true,
                    toolId,
                    storage: persisted ? 'cloud-persisted' : 'in-memory-ephemeral',
                    privacy: 'zero-retention-verified'
                }));
            }
            catch (err) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON telemetry payload' }));
            }
        });
        return;
    }
    // Telemetry Aggregation Stats (for dashboard verification & tests)
    if (url.pathname === '/api/telemetry/stats' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'ok',
            totalTrackedEvents: Array.from(inMemoryUsageStore.values()).reduce((sum, item) => sum + item.count, 0),
            uniquePairs: inMemoryUsageStore.size,
            samples: Array.from(inMemoryUsageStore.values()).slice(0, 10)
        }));
        return;
    }
    // Fallback 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Route not found' }));
});
exports.server = server;
server.listen(PORT, () => {
    console.log(`Banao Buzz API service running on port ${PORT}`);
});
