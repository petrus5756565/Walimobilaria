const fs = require('fs');
const path = require('path');
const { createPool } = require('@vercel/postgres');

const dataDir = path.join(__dirname, '..', 'data');
const dbFile = path.join(dataDir, 'db.json');
const uploadsDir = path.join(dataDir, 'uploads');
const sessions = new Map();

async function enviarAvisoLoginBroker(destinatario) {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpFrom = process.env.SMTP_FROM || smtpUser;
  const recipient = process.env.BROKER_NOTIFICATION_EMAIL || destinatario;

  if (!smtpHost || !smtpUser || !smtpPass || !recipient) {
    return { ok: false, reason: 'configuracao-faltando' };
  }

  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass }
    });

    await transporter.sendMail({
      from: smtpFrom,
      to: recipient,
      subject: 'Nova entrada na área do corretor',
      text: `Olá! O acesso à área do corretor foi realizado em ${new Date().toLocaleString('pt-BR')}.`
    });

    return { ok: true };
  } catch (error) {
    console.error('Erro ao enviar e-mail de aviso do corretor:', error);
    return { ok: false, reason: 'erro-envio', error: error.message };
  }
}

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function ensureUploadsDir() {
  ensureDataDir();
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

function salvarImagemComoArquivo(imagem, propertyId) {
  if (typeof imagem !== 'string') return imagem;
  if (!imagem.startsWith('data:image/')) return imagem;

  const match = imagem.match(/^data:(image\/[^;]+);base64,(.+)$/);
  if (!match) return imagem;

  const mimeType = match[1];
  const ext = mimeType.split('/')[1] || 'png';
  const buffer = Buffer.from(match[2], 'base64');
  ensureUploadsDir();

  const fileName = `${propertyId || Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
  const filePath = path.join(uploadsDir, fileName);
  fs.writeFileSync(filePath, buffer);

  return `/uploads/${fileName}`;
}

function persistirImagens(imagens, propertyId) {
  if (!Array.isArray(imagens)) return [];
  return imagens.filter(Boolean).map(imagem => salvarImagemComoArquivo(imagem, propertyId));
}

function readJsonDb() {
  ensureDataDir();
  if (!fs.existsSync(dbFile)) {
    const defaults = { properties: [], messages: [] };
    fs.writeFileSync(dbFile, JSON.stringify(defaults, null, 2));
    return defaults;
  }

  return JSON.parse(fs.readFileSync(dbFile, 'utf8'));
}

function writeJsonDb(data) {
  ensureDataDir();
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2));
}

let pool;

async function getPool() {
  if (!process.env.POSTGRES_URL) return null;
  if (!pool) {
    pool = createPool({ connectionString: process.env.POSTGRES_URL });
  }
  return pool;
}

async function ensureDb() {
  const pgPool = await getPool();
  if (!pgPool) return 'json';

  await pgPool.sql`
    CREATE TABLE IF NOT EXISTS properties (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      titulo TEXT NOT NULL,
      local TEXT NOT NULL,
      preco TEXT NOT NULL,
      area TEXT NOT NULL,
      quartos INT NOT NULL,
      banheiros INT NOT NULL,
      vaga INT NOT NULL,
      descricao TEXT NOT NULL,
      imagens TEXT[] NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `;

  await pgPool.sql`
    CREATE TABLE IF NOT EXISTS messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      nome TEXT NOT NULL,
      email TEXT NOT NULL,
      mensagem TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `;

  return 'postgres';
}

function normalizeProperty(item) {
  const propertyId = item.id || `prop-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    id: propertyId,
    titulo: item.titulo,
    local: item.local,
    preco: item.preco,
    area: item.area,
    quartos: Number(item.quartos || 0),
    banheiros: Number(item.banheiros || 0),
    vaga: Number(item.vaga || 0),
    descricao: item.descricao,
    imagens: persistirImagens(Array.isArray(item.imagens) ? item.imagens : [], propertyId)
  };
}

async function listProperties() {
  const mode = await ensureDb();
  if (mode === 'postgres') {
    const pgPool = await getPool();
    const { rows } = await pgPool.sql`SELECT * FROM properties ORDER BY created_at DESC`;
    return rows.map(row => ({
      ...normalizeProperty(row),
      imagens: Array.isArray(row.imagens) ? row.imagens : []
    }));
  }

  const data = readJsonDb();
  return (data.properties || []).map(normalizeProperty);
}

async function createProperty(payload) {
  const property = normalizeProperty(payload);
  const mode = await ensureDb();

  if (mode === 'postgres') {
    const pgPool = await getPool();
    const { rows } = await pgPool.sql`
      INSERT INTO properties (titulo, local, preco, area, quartos, banheiros, vaga, descricao, imagens)
      VALUES (${property.titulo}, ${property.local}, ${property.preco}, ${property.area}, ${property.quartos}, ${property.banheiros}, ${property.vaga}, ${property.descricao}, ${property.imagens})
      RETURNING *
    `;
    return rows[0];
  }

  const data = readJsonDb();
  data.properties.unshift(property);
  writeJsonDb(data);
  return property;
}

async function updateProperty(id, payload) {
  const property = normalizeProperty({ ...payload, id });
  const mode = await ensureDb();

  if (mode === 'postgres') {
    const pgPool = await getPool();
    const { rows } = await pgPool.sql`
      UPDATE properties
      SET titulo = ${property.titulo}, local = ${property.local}, preco = ${property.preco}, area = ${property.area}, quartos = ${property.quartos}, banheiros = ${property.banheiros}, vaga = ${property.vaga}, descricao = ${property.descricao}, imagens = ${property.imagens}
      WHERE id = ${id}
      RETURNING *
    `;
    return rows[0];
  }

  const data = readJsonDb();
  const index = data.properties.findIndex(item => String(item.id) === String(id));
  if (index >= 0) {
    data.properties[index] = property;
    writeJsonDb(data);
  }
  return property;
}

async function deleteProperty(id) {
  const mode = await ensureDb();

  if (mode === 'postgres') {
    const pgPool = await getPool();
    const { rows } = await pgPool.sql`DELETE FROM properties WHERE id = ${id} RETURNING *`;
    return rows[0];
  }

  const data = readJsonDb();
  data.properties = data.properties.filter(item => String(item.id) !== String(id));
  writeJsonDb(data);
  return { id };
}

async function listMessages() {
  const mode = await ensureDb();
  if (mode === 'postgres') {
    const pgPool = await getPool();
    const { rows } = await pgPool.sql`SELECT * FROM messages ORDER BY created_at DESC`;
    return rows;
  }

  const data = readJsonDb();
  return data.messages || [];
}

async function createMessage(payload) {
  const message = {
    id: `msg-${Date.now()}`,
    nome: payload.nome,
    email: payload.email,
    mensagem: payload.mensagem,
    created_at: new Date().toISOString()
  };

  const mode = await ensureDb();
  if (mode === 'postgres') {
    const pgPool = await getPool();
    const { rows } = await pgPool.sql`
      INSERT INTO messages (nome, email, mensagem)
      VALUES (${message.nome}, ${message.email}, ${message.mensagem})
      RETURNING *
    `;
    return rows[0];
  }

  const data = readJsonDb();
  data.messages.unshift(message);
  writeJsonDb(data);
  return message;
}

async function loginBroker(email, password) {
  const expectedEmail = process.env.BROKER_EMAIL || 'corretor@imobiliariawal.com';
  const expectedPassword = process.env.BROKER_PASSWORD || 'wal2026';

  if (email === expectedEmail && password === expectedPassword) {
    const token = `imobiliariawal-${Date.now()}`;
    sessions.set(token, { email, createdAt: Date.now() });

    await enviarAvisoLoginBroker(email);

    return { ok: true, token, message: 'Login realizado com sucesso' };
  }

  return { ok: false, message: 'Credenciais inválidas' };
}

function authenticateBroker(token) {
  return Boolean(token && sessions.has(token));
}

module.exports = { listProperties, createProperty, updateProperty, deleteProperty, listMessages, createMessage, loginBroker, authenticateBroker };
