# Encaixa

O aplicativo roda em Next.js com Payload e PostgreSQL. Use as versões de Node.js
e pnpm especificadas em `.mise.toml`.

## Ambiente local

1. Crie um banco PostgreSQL vazio para o Encaixa e dê ao usuário da aplicação
   permissão para criar objetos nesse banco.
2. Copie `.env.example` para `.env`. Preencha `DATABASE_URL` com a URL do banco
   e `PAYLOAD_SECRET` com um segredo exclusivo e aleatório. Para gerar o segredo,
   use `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Na pasta do projeto, execute:

   ```sh
   pnpm install --frozen-lockfile
   pnpm db:migrate
   pnpm db:seed:demo
   pnpm dev
   ```

4. Abra [o app](http://localhost:3000) e [o painel](http://localhost:3000/admin).
   Em um banco novo, o Payload solicita a criação da primeira conta
   administrativa no painel.

A carga de demonstração cria uma escala fictícia com déficit de cobertura no
sábado. Executá-la novamente preserva a unidade existente. Os rascunhos de
visitantes são associados ao navegador da demonstração.

## Hospedagem

Para demonstrar o envio sem abrir o WhatsApp, use o número de teste da
[WhatsApp Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview).
No painel da Meta, autorize o celular que vai receber o aviso. Preencha as
variáveis `WHATSAPP_DEMO_*` no ambiente do servidor com o token, o ID do número
de teste, o celular autorizado em formato internacional (só dígitos) e a versão
que aparece na URL de exemplo da Meta (formato `vNN.0`). Reinicie o servidor.

Antes do teste, envie uma mensagem do celular autorizado para o número de
teste da Meta para abrir a janela de atendimento que permite texto livre.
Publique uma escala, selecione a pessoa em **Quem será avisado** e clique em
**Enviar aviso de teste**. O texto vem da escala publicada e é enviado ao único
celular configurado no servidor. O aceite da API aparece no Encaixa. A entrega
é verificada no celular. A opção **Abrir WhatsApp** fica disponível para envio manual.

Configure as mesmas variáveis no ambiente do processo e defina
`NEXT_PUBLIC_SITE_URL` como o endereço público. Use um volume persistente e
gravável para `ENCAIXA_MEDIA_DIR`. Aplique as migrações com `pnpm db:migrate`
antes de iniciar a versão nova. Rode `pnpm build` para compilar e `pnpm start`
para servir a aplicação. Configure HTTPS e backups do banco e dos arquivos.

O painel administrativo permite cadastrar a primeira conta em um banco vazio.
Conclua esse cadastro antes de expor o servidor. Use os dados fictícios na
demonstração pública. Contas de funcionários e isolamento por empresa são
requisitos para uso com dados reais.
