# Encaixa WhatsApp

Servidor local para a demonstração do Encaixa. Use Node.js 18 ou superior.

## Preparar no Windows

1. Abra o PowerShell na pasta `encaixa-whatsapp` e rode `npm.cmd install`. A instalação baixa o Chromium (cerca de 150 MB). Faça isso antes do evento. Se o npm avisar que pulou o script do Puppeteer, rode `npx.cmd puppeteer browsers install chrome` na mesma pasta.
2. Rode `Copy-Item .env.example .env`.
3. Rode `npm.cmd start` e abra [a página de backup](http://localhost:3001).
4. No celular do chip de teste, abra **WhatsApp → Aparelhos conectados → Conectar aparelho** e escaneie o QR code da página ou do terminal.
5. Se a sessão travar, pare o servidor com Ctrl+C, apague as pastas `.wwebjs_auth` e `.wwebjs_cache` deste projeto e rode `npm.cmd start` novamente.
6. Se o site publicado não alcançar o localhost, use `npx.cmd cloudflared tunnel --url http://localhost:3001` e cole a URL HTTPS gerada no campo **Servidor do WhatsApp** do Encaixa. O túnel expõe as rotas de QR, envio e desconexão sem autenticação. Mantenha-o aberto só durante a demonstração com o chip de teste.

Use `npm.cmd run dev` para reiniciar automaticamente ao editar o código.

## Exemplos no PowerShell

Use um número do chip de teste que você controla no exemplo de envio. Execute o exemplo de desconexão por último.

```powershell
curl.exe http://localhost:3001/health
curl.exe http://localhost:3001/api/whatsapp/status
curl.exe http://localhost:3001/api/whatsapp/qr
'{"numero":"61999998888","mensagens":[{"nome":"Rafa","texto":"Olá, Rafa! Teste do Encaixa."}]}' | curl.exe -X POST http://localhost:3001/api/whatsapp/enviar -H "Content-Type: application/json" --data-binary "@-"
curl.exe -X POST http://localhost:3001/api/whatsapp/desconectar
curl.exe -i -X OPTIONS http://localhost:3001/api/whatsapp/enviar -H "Origin: https://manor-savant-69800467.figma.site" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: Content-Type" -H "Access-Control-Request-Private-Network: true"
curl.exe http://localhost:3001/
```

O envio retorna os nomes em `enviados` e as falhas individuais em `erros`. Sem conexão, a rota retorna 409. Um corpo inválido retorna 400 e um número sem WhatsApp retorna 422.

