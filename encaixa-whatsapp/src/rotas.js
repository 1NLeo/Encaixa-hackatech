const express = require('express');
const whatsapp = require('./whatsapp');

const rotas = express.Router();

rotas.get('/health', (_req, res) => res.json({ ok: true }));
rotas.get('/api/whatsapp/status', (_req, res) => res.json(whatsapp.obterStatus()));
rotas.get('/api/whatsapp/qr', (_req, res) => res.json(whatsapp.obterQr()));

rotas.post('/api/whatsapp/desconectar', async (_req, res, next) => {
  try {
    const { codigo, corpo } = await whatsapp.desconectar();
    res.status(codigo).json(corpo);
  } catch (erro) {
    next(erro);
  }
});

rotas.post('/api/whatsapp/enviar', async (req, res, next) => {
  const invalido = (motivo) => res.status(400).json({ ok: false, motivo });
  const { numero, mensagens } = req.body || {};
  if (typeof numero !== 'string') return invalido('Informe o número de telefone como texto.');
  const digitos = numero.replace(/[^0-9]/g, '');
  const normalizado = [10, 11].includes(digitos.length) ? '55' + digitos : digitos;
  if (!/^55[0-9]{10,11}$/.test(normalizado)) {
    return invalido('Informe um número brasileiro com DDD e 10 ou 11 dígitos, com ou sem 55.');
  }
  if (!Array.isArray(mensagens) || mensagens.length < 1 || mensagens.length > 20) {
    return invalido('Informe de 1 a 20 mensagens.');
  }
  for (const [indice, mensagem] of mensagens.entries()) {
    if (typeof mensagem?.nome !== 'string' || !mensagem.nome.trim()) {
      return invalido(`Informe o nome da mensagem ${indice + 1}.`);
    }
    if (typeof mensagem.texto !== 'string' || !mensagem.texto.trim() || [...mensagem.texto].length > 2000) {
      return invalido(`A mensagem ${indice + 1} deve ter texto com até 2.000 caracteres.`);
    }
  }
  if (whatsapp.obterStatus().status !== 'conectado') {
    return res.status(409).json({ ok: false, motivo: whatsapp.motivoDesconectado });
  }
  try {
    const { codigo, corpo } = await whatsapp.enviar(normalizado, mensagens);
    res.status(codigo).json(corpo);
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;

