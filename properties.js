const { listProperties, createProperty, updateProperty, deleteProperty } = require('../lib/db');

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    const properties = await listProperties();
    res.status(200).json({ ok: true, properties });
    return;
  }

  if (req.method === 'POST') {
    try {
      const payload = req.body || {};
      const property = await createProperty(payload);
      res.status(201).json({ ok: true, property });
    } catch {
      res.status(400).json({ ok: false, message: 'Erro ao salvar imóvel' });
    }
    return;
  }

  if (req.method === 'PUT') {
    try {
      const payload = req.body || {};
      const property = await updateProperty(req.query.id || req.body?.id, payload);
      res.status(200).json({ ok: true, property });
    } catch {
      res.status(400).json({ ok: false, message: 'Erro ao atualizar imóvel' });
    }
    return;
  }

  if (req.method === 'DELETE') {
    try {
      const property = await deleteProperty(req.query.id || req.body?.id);
      res.status(200).json({ ok: true, property });
    } catch {
      res.status(400).json({ ok: false, message: 'Erro ao excluir imóvel' });
    }
    return;
  }

  res.status(405).json({ ok: false, message: 'Método não permitido' });
};
