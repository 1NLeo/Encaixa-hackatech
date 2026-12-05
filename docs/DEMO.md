# Como rodar a demo do Encaixa

## 1. App (Next.js + Payload + Postgres)

```powershell
copy .env.example .env      # preencha DATABASE_URL, PAYLOAD_SECRET e GROQ_API_KEY
npx -y pnpm@10 install
npx -y pnpm@10 db:migrate
npx -y pnpm@10 db:seed:demo  # cria a unidade Restaurante Vizinhança
npx -y pnpm@10 build
npx -y pnpm@10 start         # http://localhost:3000
```

Para regravar a demo, use `$env:SEED_ATUALIZAR='1'; npx -y pnpm@10 db:seed:demo`.

No site, "Ajustes da demonstração → Reiniciar demo" volta o navegador para a semente.

## 2. WhatsApp (no notebook da apresentação)

```powershell
cd encaixa-whatsapp
npm install
npm start                    # http://localhost:3001
```

Abra a tela **Conectar WhatsApp** e escaneie o QR com o chip de teste (WhatsApp → Aparelhos conectados).

## 3. Site na Vercel usando o WhatsApp do notebook

```powershell
npx cloudflared tunnel --url http://localhost:3001
```

Copie a URL `https://….trycloudflare.com` para o campo **Ajustes da demonstração → Servidor do WhatsApp**, ou para `NEXT_PUBLIC_WHATSAPP_URL`. A URL muda sempre que o túnel reinicia.

## 4. Roteiro de 3 minutos

1. Na **Grade**, mostre a lacuna no sábado (salão no almoço) e clique em "Simular com o Cacá". O Cacá recomenda A · Reorganizar.
2. Clique em **Simular com o Cacá (IA)** → "Rafa vai faltar no sábado" → aplicar. A comparação é recalculada.
3. Na **Publicação**, clique em "Aprovar e publicar", marque quem recebe e envie o aviso. Gere o relatório da semana com a IA.
4. Clique em **Baixar relatório (PDF)**.
5. Em **Minha Jornada**, no celular, mostre "Não posso / Prefiro", sem laudo, e o pedido de revisão.
