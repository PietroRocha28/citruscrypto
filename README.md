# Citrus Crypto

Sistema para compra de Bitcoin via Pix, sem KYC, com privacidade total.

## Configuração

1. **Instalar dependências:**
   ```bash
   npm install
   ```

2. **Configurar token da API:**
   - Crie um arquivo `.env` na raiz do projeto
   - Adicione seu token da API Pix2DePix:
   ```
   PIX2DEPIX_TOKEN=SEU_TOKEN_AQUI
   PORT=3000
   ```
   - Obtenha seu token em: https://depix.eulen.app/

## Executar

```bash
npm start
```

O site estará disponível em: http://localhost:3000

## Funcionalidades

- **Lightning Network**: R$ 2,00 fixo + taxas da rede (mínimo R$ 10,00)
- **Bitcoin OnChain**: R$ 2,00 fixo + 1,5% (mínimo R$ 100,00)
- **Limite máximo**: R$ 6.000,00
- **Tempo de processamento**: até 24h

## Tecnologias

- Backend: Node.js + Express
- Frontend: HTML, CSS, JavaScript
- API: Pix2DePix
- QR Code: qrcode
