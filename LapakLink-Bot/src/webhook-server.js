const { createServer } = require('node:http');
const { timingSafeEqual } = require('node:crypto');

const MAX_BODY_BYTES = 1024 * 1024;

function hasValidSecret(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string') return false;
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

function createWebhookServer({ bot, webhookPath, secretToken }) {
  return createServer((request, response) => {
    let pathname;
    try {
      pathname = new URL(request.url || '/', 'http://localhost').pathname;
    } catch {
      sendJson(response, 400, { ok: false });
      return;
    }
    if (request.method === 'GET' && pathname === '/healthz') {
      sendJson(response, 200, { ok: true });
      return;
    }
    if (pathname !== webhookPath) {
      sendJson(response, 404, { ok: false });
      return;
    }
    if (request.method !== 'POST') {
      sendJson(response, 405, { ok: false });
      return;
    }
    if (!hasValidSecret(request.headers['x-telegram-bot-api-secret-token'], secretToken)) {
      sendJson(response, 403, { ok: false });
      return;
    }

    let body = '';
    let bodyBytes = 0;
    let tooLarge = false;
    request.on('data', (chunk) => {
      bodyBytes += chunk.length;
      if (bodyBytes > MAX_BODY_BYTES) {
        tooLarge = true;
        sendJson(response, 413, { ok: false });
        request.destroy();
        return;
      }
      body += chunk;
    });
    request.on('end', () => {
      if (tooLarge || response.writableEnded) return;
      let update;
      try {
        update = JSON.parse(body);
      } catch {
        sendJson(response, 400, { ok: false });
        return;
      }
      try {
        bot.processUpdate(update);
        sendJson(response, 200, { ok: true });
      } catch (error) {
        console.error('Gagal memproses update Telegram:', error.message);
        sendJson(response, 500, { ok: false });
      }
    });
    request.on('error', (error) => {
      if (!response.headersSent) sendJson(response, 400, { ok: false });
      console.error('Request webhook Telegram bermasalah:', error.message);
    });
  });
}

module.exports = { createWebhookServer };
