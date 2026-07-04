const http = require('http');
const fs = require('fs');
const path = require('path');
const { listProperties, createProperty, updateProperty, deleteProperty, listMessages, createMessage, loginBroker, authenticateBroker } = require('./lib/db');

const PORT = process.env.PORT || 3000;
const rootDir = __dirname;
const publicDir = path.join(rootDir, 'public');

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml'
  }[ext] || 'text/plain; charset=utf-8';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname.startsWith('/api/')) {
    if (req.method === 'POST' && url.pathname === '/api/login') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const payload = JSON.parse(body || '{}');
          const result = await loginBroker(payload.email, payload.password);
          if (result.ok) sendJson(res, 200, result);
          else sendJson(res, 401, { ok: false, message: 'Credenciais inválidas' });
        } catch (error) {
          sendJson(res, 400, { ok: false, message: 'Requisição inválida' });
        }
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/properties') {
      const properties = await listProperties();
      sendJson(res, 200, { ok: true, properties });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/properties') {
      const token = req.headers['x-broker-token'] || '';
      if (!authenticateBroker(token)) {
        sendJson(res, 403, { ok: false, message: 'Acesso negado' });
        return;
      }

      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const payload = JSON.parse(body || '{}');
          const property = await createProperty(payload);
          sendJson(res, 201, { ok: true, property });
        } catch (error) {
          sendJson(res, 400, { ok: false, message: 'Erro ao salvar imóvel' });
        }
      });
      return;
    }

    if ((req.method === 'PUT' || req.method === 'DELETE') && url.pathname.startsWith('/api/properties/')) {
      const token = req.headers['x-broker-token'] || '';
      if (!authenticateBroker(token)) {
        sendJson(res, 403, { ok: false, message: 'Acesso negado' });
        return;
      }

      const propertyId = url.pathname.split('/').pop();
      if (req.method === 'PUT') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', async () => {
          try {
            const payload = JSON.parse(body || '{}');
            const property = await updateProperty(propertyId, payload);
            sendJson(res, 200, { ok: true, property });
          } catch (error) {
            sendJson(res, 400, { ok: false, message: 'Erro ao atualizar imóvel' });
          }
        });
        return;
      }

      try {
        const property = await deleteProperty(propertyId);
        sendJson(res, 200, { ok: true, property });
      } catch (error) {
        sendJson(res, 400, { ok: false, message: 'Erro ao excluir imóvel' });
      }
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/messages') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const payload = JSON.parse(body || '{}');
          const message = await createMessage(payload);
          sendJson(res, 201, { ok: true, message });
        } catch (error) {
          sendJson(res, 400, { ok: false, message: 'Erro ao salvar mensagem' });
        }
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/messages') {
      const messages = await listMessages();
      sendJson(res, 200, { ok: true, messages });
      return;
    }

    sendJson(res, 404, { ok: false, message: 'Endpoint não encontrado' });
    return;
  }

  if (url.pathname.startsWith('/uploads/')) {
    const fileName = path.basename(url.pathname);
    const uploadsPath = path.join(rootDir, 'data', 'uploads', fileName);
    const resolvedPath = path.resolve(uploadsPath);
    if (!resolvedPath.startsWith(path.join(rootDir, 'data', 'uploads'))) {
      sendJson(res, 403, { ok: false, message: 'Acesso negado' });
      return;
    }

    if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      serveStaticFile(res, resolvedPath);
      return;
    }
  }

  const requestedFile = url.pathname === '/' ? path.join(rootDir, 'index.html') : path.join(rootDir, url.pathname.replace(/^\//, ''));
  const resolvedPath = path.resolve(requestedFile);
  if (!resolvedPath.startsWith(rootDir)) {
    sendJson(res, 403, { ok: false, message: 'Acesso negado' });
    return;
  }

  const fsPath = fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile() ? resolvedPath : path.join(rootDir, 'index.html');
  serveStaticFile(res, fsPath);
});

server.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
