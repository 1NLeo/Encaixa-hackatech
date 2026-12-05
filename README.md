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

Configure as mesmas variáveis no ambiente do processo e defina
`NEXT_PUBLIC_SITE_URL` como o endereço público. Use um volume persistente e
gravável para `ENCAIXA_MEDIA_DIR`. Aplique as migrações com `pnpm db:migrate`
antes de iniciar a versão nova. Rode `pnpm build` para compilar e `pnpm start`
para servir a aplicação. Configure HTTPS e backups do banco e dos arquivos.

O painel administrativo permite cadastrar a primeira conta em um banco vazio.
Conclua esse cadastro antes de expor o servidor. Use os dados fictícios na
demonstração pública. Contas de funcionários e isolamento por empresa são
requisitos para uso com dados reais.
