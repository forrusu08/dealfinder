const http = require('http');
const fs = require('fs');
const path = require('path');

const hostname = '127.0.0.1';
const port = process.env.PORT || 3000;
const publicDir = path.join(__dirname, 'public');

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function serveStaticFile(res, filePath, contentType) {
  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

async function handleChat(req, res) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
  });

  req.on('end', async () => {
    try {
      const { message, apiKey, model } = JSON.parse(body || '{}');
      if (!message || typeof message !== 'string') {
        return sendJson(res, 400, { error: 'A message is required.' });
      }

      const key = apiKey || process.env.OPENAI_API_KEY;
      const selectedModel = model || 'gpt-4o-mini';

      if (!key) {
        const fallback = `Demo mode enabled. I can help compare deals for “${message}” by suggesting where to check first: Amazon, Best Buy, Walmart, Target, and official brand stores. For live AI responses, add an OpenAI API key in the UI or set OPENAI_API_KEY in the environment.`;
        return sendJson(res, 200, { reply: fallback });
      }

      const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: 'system',
              content: 'You are DealFinder, a helpful shopping assistant that compares deals across major retailers. Give concise, practical recommendations, include price comparison ideas, shipping, return policy, and highlight the best-value option.'
            },
            {
              role: 'user',
              content: `Help me find the best deal for this request: ${message}`
            }
          ],
          temperature: 0.7
        })
      });

      if (!openAiResponse.ok) {
        const errorPayload = await openAiResponse.text();
        return sendJson(res, 502, { error: 'Unable to reach the LLM API.', details: errorPayload });
      }

      const data = await openAiResponse.json();
      const reply = data?.choices?.[0]?.message?.content || 'No reply returned.';
      return sendJson(res, 200, { reply });
    } catch (error) {
      sendJson(res, 500, { error: 'Unexpected server error.', details: error.message });
    }
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);

  if (req.method === 'POST' && url.pathname === '/api/chat') {
    handleChat(req, res);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/') {
    serveStaticFile(res, path.join(publicDir, 'index.html'), 'text/html; charset=utf-8');
    return;
  }

  const filePath = path.join(publicDir, url.pathname);
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
  };

  if (types[ext]) {
    serveStaticFile(res, filePath, types[ext]);
  } else {
    serveStaticFile(res, path.join(publicDir, 'index.html'), 'text/html; charset=utf-8');
  }
});

server.listen(port, hostname, () => {
  console.log(`DealFinder app running at http://${hostname}:${port}`);
});
