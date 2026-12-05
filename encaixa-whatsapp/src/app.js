require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const path = require('node:path');
const rotas = require('./rotas');
const whatsapp = require('./whatsapp');

process.on('unhandledRejection', () => console.error('Uma operação falhou sem tratamento.'));
process.on('uncaughtException', () => console.error('Ocorreu um erro inesperado no servidor.'));

const app = express();
const porta = Number(process.env.PORT || 3001);
const origens = (process.env.ORIGENS_PERMITIDAS ||
  'http://localhost:3000,https://manor-savant-69800467.figma.site')
  .split(',').map((origem) => origem.trim()).filter(Boolean);

app.use((req, res, next) => {
  if (req.method === 'OPTIONS') res.set('Access-Control-Allow-Private-Network', 'true');
  if (req.path.startsWith('/api/whatsapp/')) res.set('Cache-Control', 'no-store');
  next();
});
// Aceita a lista do .env e qualquer preview da Vercel (https://*.vercel.app).
const origemPermitida = (origem, pronto) => {
  if (!origem || origens.includes(origem)) return pronto(null, true);
  try {
    const url = new URL(origem);
    return pronto(null, url.protocol === 'https:' && url.hostname.endsWith('.vercel.app'));
  } catch {
    return pronto(null, false);
  }
};
app.use(cors({
  origin: origemPermitida,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  preflightContinue: true,
}));
app.options('*', (_req, res) => res.sendStatus(204));
app.use(express.json({ limit: '300kb' }));
app.use(rotas);
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use((_req, res) => res.status(404).json({ ok: false, motivo: 'Rota não encontrada.' }));
app.use((erro, _req, res, _next) => {
  if (erro.type === 'entity.parse.failed' || erro.type === 'entity.too.large') {
    return res.status(400).json({ ok: false, motivo: 'O corpo deve ser um JSON válido de até 300 KB.' });
  }
  console.error('Falha ao processar a requisição.');
  return res.status(500).json({ ok: false, motivo: 'Erro interno do servidor.' });
});

app.listen(porta, '127.0.0.1', () => {
  console.log(`Encaixa WhatsApp disponível em http://localhost:${porta}`);
  void whatsapp.iniciar();
}).on('error', () => console.error('Não foi possível abrir a porta do servidor.'));

