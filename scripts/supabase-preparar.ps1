# Prepara o banco do Supabase: cria as tabelas (migrate) e grava a demo do pitch.
# A connection string fica só nesta janela do PowerShell; nada é gravado em arquivo.
#
# Uso (na pasta Encaixa-hackatech):
#   powershell -ExecutionPolicy Bypass -File scripts\supabase-preparar.ps1
#   (cole a connection string do Session pooler, porta 5432, quando pedir)
#
# Supabase → Connect → Session pooler:
#   postgres://postgres.PROJETO:SENHA@aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=no-verify
# Use sslmode=no-verify: com sslmode=require o driver pg recusa o certificado do pooler
# ("self-signed certificate in certificate chain").

param([string]$Url)

if (-not $Url) {
  $seguro = Read-Host 'Cole a connection string do Supabase (Session pooler, porta 5432)' -AsSecureString
  $Url = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro))
}
if ($Url -notmatch '^postgres(ql)?://') { Write-Error 'Connection string inválida.'; exit 1 }
if ($Url -notmatch 'sslmode=') { $Url += $(if ($Url.Contains('?')) { '&' } else { '?' }) + 'sslmode=no-verify' }

$env:DATABASE_URL = $Url
if (-not $env:PAYLOAD_SECRET) {
  $env:PAYLOAD_SECRET = -join ((48..57) + (97..102) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
  Write-Host 'PAYLOAD_SECRET temporário só para este comando (na Vercel use o seu).'
}

Write-Host '1/2 Criando as tabelas (payload migrate)...'
cmd /c "npx.cmd -y pnpm@10 db:migrate"
if ($LASTEXITCODE -ne 0) { Write-Error 'A migração falhou.'; exit 1 }

Write-Host '2/2 Gravando a demonstração do pitch (Restaurante Vizinhança)...'
$env:SEED_ATUALIZAR = '1'
cmd /c "npx.cmd -y pnpm@10 db:seed:demo"
if ($LASTEXITCODE -ne 0) { Write-Error 'A semente falhou.'; exit 1 }

Remove-Item Env:DATABASE_URL
Write-Host 'Pronto. Na Vercel, cadastre DATABASE_URL com o Transaction pooler (porta 6543, ?sslmode=no-verify).'
