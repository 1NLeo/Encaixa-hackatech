const express = require('express');
const whatsapp = require('./whatsapp');

const rotas = express.Router();

// Aceita 10 ou 11 dígitos (DDD + número), com ou sem 55. Devolve '55…' ou null.
function normalizar(numero) {
  if (typeof numero !== 'string') return null;
  const digitos = numero.replace(/[^0-9]/g, '');
  const normalizado = [10, 11].includes(digitos.length) ? '55' + digitos : digitos;
  return /^55[0-9]{10,11}$/.test(normalizado) ? normalizado : null;
}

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

// Corpo: { numero?: "61999998888", mensagens: [{ nome, texto, numero? }] }
// O número de cada mensagem tem prioridade; o do topo vale como padrão.
rotas.post('/api/whatsapp/enviar', async (req, res, next) => {
  const invalido = (motivo) => res.status(400).json({ ok: false, motivo });
  const { numero, mensagens } = req.body || {};
  const padrao = numero === undefined || numero === '' ? null : normalizar(numero);
  if (numero !== undefined && numero !== '' && !padrao) {
    return invalido('Informe um número brasileiro com DDD e 10 ou 11 dígitos, com ou sem 55.');
  }
  if (!Array.isArray(mensagens) || mensagens.length < 1 || mensagens.length > 20) {
    return invalido('Informe de 1 a 20 mensagens.');
  }
  const lista = [];
  for (const [indice, mensagem] of mensagens.entries()) {
    if (typeof mensagem?.nome !== 'string' || !mensagem.nome.trim()) {
      return invalido(`Informe o nome da mensagem ${indice + 1}.`);
    }
    if (typeof mensagem.texto !== 'string' || !mensagem.texto.trim() || [...mensagem.texto].length > 2000) {
      return invalido(`A mensagem ${indice + 1} deve ter texto com até 2.000 caracteres.`);
    }
    const proprio = mensagem.numero === undefined || mensagem.numero === '' ? null : normalizar(mensagem.numero);
    if (mensagem.numero !== undefined && mensagem.numero !== '' && !proprio) {
      return invalido(`O número da mensagem de ${mensagem.nome} é inválido.`);
    }
    const destino = proprio || padrao;
    if (!destino) return invalido(`Informe o número de ${mensagem.nome}.`);
    lista.push({ nome: mensagem.nome, texto: mensagem.texto, numero: destino });
  }
  if (whatsapp.obterStatus().status !== 'conectado') {
    return res.status(409).json({ ok: false, motivo: whatsapp.motivoDesconectado });
  }
  try {
    const { codigo, corpo } = await whatsapp.enviar(lista);
    res.status(codigo).json(corpo);
  } catch (erro) {
    next(erro);
  }
});

module.exports = rotas;
