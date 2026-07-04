const { listMessages, createMessage } = require('../lib/db');

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    const messages = await listMessages();
    res.status(200).json({ ok: true, messages });
    return;
  }

  if (req.method === 'POST') {
    try {
      const payload = req.body || {};
      const message = await createMessage(payload);
      res.status(201).json({ ok: true, message });
    } catch {
      res.status(400).json({ ok: false, message: 'Erro ao salvar mensagem' });
    }
    return;
  }

  res.status(405).json({ ok: false, message: 'Método não permitido' });
};
