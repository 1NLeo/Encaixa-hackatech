const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const terminal = require('qrcode-terminal');
const { setTimeout: esperar } = require('node:timers/promises');
const os = require('node:os');
const path = require('node:path');

const pastaSessao = process.env.WHATSAPP_SESSAO_DIR ||
  path.join(process.env.LOCALAPPDATA || os.homedir(), 'encaixa-whatsapp', '.wwebjs_auth');

const motivoDesconectado = 'WhatsApp não conectado. Escaneie o QR code.';
let status = 'iniciando';
let qrDataUrl = null;
let numeroConectado = null;
let client;
let geracaoQr = 0;
let reconexao;
let encerrando = false;
let fila = Promise.resolve();
let ultimoEnvio = 0;

function atualizarStatus(proximo) {
  status = proximo;
  geracaoQr += 1;
  qrDataUrl = null;
  numeroConectado = null;
}

function reagendar(atual, limparSessao = false) {
  if (client !== atual || encerrando || reconexao) return;
  atualizarStatus('desconectado');
  reconexao = setTimeout(async () => {
    try {
      // Dá tempo para o cliente fechar o Chromium antes de reabrir o perfil.
      await atual.destroy();
      if (limparSessao) await atual.authStrategy.logout();
    } catch {
      console.error('Falha ao limpar a sessão anterior do WhatsApp.');
    }
    reconexao = undefined;
    void iniciar();
  }, 2000);
}

async function iniciar() {
  atualizarStatus('iniciando');
  const atual = new Client({
    // A sessão fica fora do OneDrive: a sincronização trava os arquivos do Chrome (EBUSY) e derruba o login.
    authStrategy: new LocalAuth({ clientId: 'encaixa', dataPath: pastaSessao }),
    puppeteer: { headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] },
  });
  client = atual;

  atual.on('qr', async (qr) => {
    if (client !== atual || encerrando || reconexao || status === 'conectado') return;
    atualizarStatus('aguardando_qr');
    const geracao = geracaoQr;
    try {
      console.log('Escaneie o QR code com o WhatsApp do celular.');
      terminal.generate(qr, { small: true });
      const imagem = await qrcode.toDataURL(qr);
      if (geracao === geracaoQr) qrDataUrl = imagem;
    } catch {
      console.error('Falha ao gerar a imagem do QR code.');
    }
  });
  atual.on('authenticated', () => {
    if (client !== atual || encerrando || reconexao || status === 'conectado') return;
    atualizarStatus('iniciando');
    console.log('WhatsApp autenticado. Preparando a sessão.');
  });
  atual.on('ready', () => {
    if (client !== atual || encerrando || reconexao) return;
    atualizarStatus('conectado');
    numeroConectado = atual.info?.wid?.user ?? null;
    console.log(`WhatsApp conectado. Final: ${numeroConectado?.slice(-4) ?? 'indisponível'}.`);
  });
  atual.on('auth_failure', () => {
    console.error('Falha na autenticação do WhatsApp.');
    reagendar(atual, true);
  });
  atual.on('disconnected', (motivo) => {
    console.log('WhatsApp desconectado.');
    reagendar(atual, ['LOGOUT', 'UNPAIRED', 'UNPAIRED_IDLE'].includes(motivo));
  });

  try {
    await atual.initialize();
  } catch {
    console.error('Falha ao iniciar o WhatsApp. Tentando novamente.');
    reagendar(atual);
  }
}

function obterStatus() {
  return { status, numeroConectado, qrDisponivel: Boolean(qrDataUrl) };
}

function obterQr() {
  return { status, qrDataUrl };
}

async function desconectar() {
  if (status !== 'conectado') return { codigo: 409, corpo: { ok: false, motivo: motivoDesconectado } };
  const atual = client;
  encerrando = true;
  atualizarStatus('desconectado');
  try {
    await atual.logout();
    return { codigo: 200, corpo: { ok: true } };
  } catch {
    console.error('Falha ao encerrar a sessão do WhatsApp.');
    return { codigo: 502, corpo: { ok: false, motivo: 'Não foi possível desconectar o WhatsApp.' } };
  } finally {
    encerrando = false;
    reagendar(atual, true);
  }
}

// mensagens: [{ nome, texto, numero }] com número já normalizado (55 + DDD + número).
function enviar(mensagens) {
  const atual = client;
  const conectado = () => client === atual && status === 'conectado';
  const tarefa = fila.then(async () => {
    if (!conectado()) return { codigo: 409, corpo: { ok: false, motivo: motivoDesconectado } };
    const ids = new Map();
    const enviados = [];
    const entregues = [];
    const erros = [];
    for (const { nome, texto, numero } of mensagens) {
      const final = numero.slice(-4);
      try {
        if (!conectado()) {
          erros.push({ nome, motivo: motivoDesconectado });
          continue;
        }
        // getNumberId resolve o nono dígito dos números brasileiros.
        if (!ids.has(numero)) ids.set(numero, await atual.getNumberId(numero));
        const id = ids.get(numero);
        if (!id) {
          erros.push({ nome, motivo: 'Este número não tem WhatsApp' });
          continue;
        }
        if (ultimoEnvio) {
          const intervalo = 1500 + Math.floor(Math.random() * 1501);
          await esperar(Math.max(0, ultimoEnvio + intervalo - Date.now()));
        }
        try {
          await atual.sendMessage(id._serialized, texto);
        } finally {
          ultimoEnvio = Date.now();
        }
        enviados.push(nome);
        entregues.push({ nome, final });
        console.log(`Mensagem enviada para o número com final ${final}.`);
      } catch {
        erros.push({ nome, motivo: 'Não foi possível enviar a mensagem.' });
        console.error(`Falha no envio para o número com final ${final}.`);
      }
    }
    return { codigo: 200, corpo: { ok: true, enviados, entregues, erros } };
  });
  fila = tarefa.catch(() => console.error('Falha inesperada durante o envio.'));
  return tarefa;
}

module.exports = { iniciar, obterStatus, obterQr, desconectar, enviar, motivoDesconectado };
