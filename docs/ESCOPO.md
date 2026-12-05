# Encaixa · escopo entregue (HackTech, 05/12/2026)

> Quando a escala encaixa, tem dinheiro em caixa.

O Encaixa ajuda o pequeno restaurante do DF a sair da escala 6x1 para a 5x2 (EC 141/2026). Ele mostra, antes de publicar, o que cada escala custa e quem ela afeta.

## 1. Núcleo do produto

- **Grade de Jornada**: escala da semana por pessoa × dia, com a cobertura por turno (almoço e jantar) e por função. Os dias sem expediente aparecem como "Fechado", e as lacunas são medidas em h-pessoa (RN01).
- **Gêmeo digital (Cacá)**: compara três cenários com a mesma demanda.
  - **Referência**: o 5x2 sem ajustes.
  - **A · Reorganizar a equipe**.
  - **B · Contratar meio período**.
  - Cada cenário mostra cobertura, custo semanal e a diferença em R$, as pessoas afetadas e os turnos alterados (RN04, RN07, RN10).
- **Publicação com versão e histórico** (RN06): a simulação fica privada até alguém aprovar. Cada publicação gera uma versão.
- **Equipe sem laudo**: cadastro de função, carga horária e custo. O WhatsApp é opcional.
- **Minha Jornada** (visão do trabalhador):
  - registra "Não posso", "Prefiro" e a antecedência desejada, sem precisar explicar o motivo nem enviar laudo;
  - permite pedir revisão da escala (RN09); o pedido aparece para a gestão na Publicação.
- **Selo EC 141**: "42 h e 2 folgas", com limite de 8 h por dia na demo. A linha da pessoa mostra o alerta "Acima de 42 h" quando ela passa do limite.
- **Acessibilidade**: controle do tamanho do texto, opção de reduzir movimento, foco visível, alvos de toque de 44 px, contraste AA e textos para leitor de tela.

## 2. Entregue hoje

### WhatsApp de verdade
- **Servidor `encaixa-whatsapp`** (whatsapp-web.js + Express, porta 3001). A sessão fica fora do OneDrive, em `%LOCALAPPDATA%`.
- **Conexão pela tela "Conectar WhatsApp"**: QR code, teste de envio e lista dos contatos da equipe.
- **Número no cadastro da pessoa** (Equipe → Editar), com sugestão de contato ao digitar número ou nome e aviso de número repetido.
- **Escolha de quem recebe o aviso**:
  - caixa de seleção por pessoa, "Selecionar todos" e contador;
  - botão "Enviar para Rafa" ou "Enviar para 2 pessoas", com confirmação antes de enviar;
  - status "Enviado ✓ às HHhMM" depois do envio;
  - estados vazios para "sem equipe" e "sem mudanças".
- **Cada aviso vai para o número da própria pessoa.** O modo jurado (interruptor) manda tudo para um número só.
- **Mensagem formatada** com negrito, seções, folgas e o pedido de revisão. A prévia na tela imita o balão do WhatsApp. O link só entra na mensagem quando o site estiver publicado em https.
- **Plano B**: link wa.me e o botão "Copiar mensagem".

### IA (Groq) + RAG, junto com o gêmeo digital
- **Modelos**: `openai/gpt-oss-120b`, com `openai/gpt-oss-20b` de reserva, em JSON estruturado e com tempo limite de 12 s.
- **RAG BM25 em memória** sobre as regras do Encaixa (RN01–RN10, EC 141, princípios), que são citadas como chips.
- **A IA nunca calcula.** O gêmeo digital calcula e a IA escolhe e explica. Todo número citado pela IA é conferido contra o contexto; se não bater, o Encaixa usa o texto do cálculo.
- **O Cacá recomenda** (no simulador): cenário, resumo, motivos, indicadores de custo, pessoas e cobertura, e o aviso de lacuna, que é obrigatório quando o cenário escolhido ainda tem lacuna.
- **Simular com o Cacá (IA)** na Grade:
  - você escreve, por exemplo, "Rafa falta sábado", "sexta à noite vai lotar" ou "quinta é feriado";
  - o texto vira uma exceção validada contra a equipe e os dias da unidade e é aplicada no gêmeo digital, sem mexer no rascunho;
  - nome inexistente ou dia fechado recebem um motivo claro.
- **Relatório inteligente da semana** para o WhatsApp do gestor.

### Relatório geral em PDF
- **Rota `/relatorio`**, com o botão "Baixar relatório (PDF)" na Grade e na Publicação. O PDF sai em A4, pela opção "Salvar como PDF" do navegador.
- **Conteúdo**:
  - capa com unidade, semana e versão;
  - resumo do Cacá;
  - comparação dos cenários;
  - escala da semana;
  - responsáveis por dia e turno;
  - carga horária (42 h e folgas);
  - lacunas, regras aplicadas e o slogan no rodapé.

### Layout e dados da demo
- **Layout**: mais limpo, mantendo a paleta (#1FA39A, #FFC93C, #1E2A4A, botões em #137A73), o mascote Cacá e todas as rotas.
- **Demo igual ao pitch**: Restaurante Vizinhança, gestora Lorete, 10 pessoas (Rafa, Bia, Diego, Joana e Sônia no salão; Carlos, Marta, Pedro e Ana na cozinha; Lucas no caixa), semana de 14 a 20/12, segunda fechada.

  | Cenário | Custo | Diferença | Pessoas alteradas | Cobertura |
  |---|---|---|---|---|
  | Referência | R$ 5.000 | referência | 0 | lacuna de 5 h-pessoa no sábado, almoço do salão |
  | A · Reorganizar (recomendado) | R$ 5.100 | +R$ 100 | 2: Rafa entra às 11h em vez de 12h no sábado; Sônia troca a folga de sábado para terça | 100% |
  | B · Contratar meio período | R$ 5.350 | +R$ 350 | 0 (reforço sexta e sábado, 11h às 15h) | falta 1 h-pessoa no sábado às 11h |

- **Rascunho antigo**: quando o navegador ainda está nele, um aviso oferece "Carregar demonstração".

### Correções
- Ninguém trabalha na segunda (dia fechado).
- O cenário B agora melhora a cobertura.
- Aparece "Sem preferências registradas" em vez de "0 de 0".
- Há meta no jantar e em todos os dias de expediente.
- O nome da unidade virou "Restaurante Vizinhança".
- A legenda do jantar foi alinhada para 18h–22h.
- A mensagem do WhatsApp não manda mais o link localhost.

### Deploy
- O `.env.example` está organizado: banco/Supabase (pooler 6543 na Vercel, 5432 para migrar), `PAYLOAD_SECRET`, site, mídia, WhatsApp/túnel e Groq.

## 3. Pendências e próximos passos

- **WhatsApp em produção**: hoje o servidor roda no notebook da demo, acessado pelo túnel. O próximo passo é migrar para a WhatsApp Cloud API oficial (o envio de teste já existe em `src/lib/whatsapp-cloud.ts`).
- **Uploads do /admin na Vercel são efêmeros.** Para guardá-los, usar Supabase Storage ou S3. As imagens do app estão em `public/`.
- **Contas por empresa**: hoje é uma unidade de demonstração por navegador (cookie). Faltam login de gestora e trabalhador e várias unidades.
- **Otimizador de escala**: trocar a reorganização gulosa pelo CP-SAT (OR-Tools) para equipes grandes.
- **No piloto**: RN05 (aviso com antecedência mínima) e as regras de convenção coletiva.
