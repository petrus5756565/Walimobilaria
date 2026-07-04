const { loginBroker } = require('../lib/db');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, message: 'Método não permitido' });
    return;
  }

  try {
    const payload = req.body || {};
    const result = await loginBroker(payload.email, payload.password);
    if (result.ok) {
      res.status(200).json(result);
    } else {
      res.status(401).json(result);
    }
  } catch (error) {
    res.status(400).json({ ok: false, message: 'Erro ao fazer login' });
  }
};
