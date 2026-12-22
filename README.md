# AIC-AUTOTECH

Oficina de elétrica automotiva em português com mapas de centrais, consulta de fusíveis, árvore de conexões, histórico de revisões e diagnóstico por veículo.

## Atualizar por texto

Na página inicial ou na árvore, selecione o modelo ou veículo e descreva uma ligação por vez. Exemplo fictício: “Fio 7 da tomada X1 aciona a lâmpada”. O sistema usa a IA do navegador quando disponível e regras locais nos demais casos. A função informada fica em investigação. Confira o esquema da variante antes de validar qualquer ligação.

## Desenvolvimento

Use Node.js 24 e npm. Execute `npm ci`, `node scripts/test-wiring.mjs` e `npm run build`. Para iniciar o servidor de desenvolvimento, use `npm run dev`.

A aplicação utiliza Vinext, autenticação do ChatGPT Sites, Cloudflare D1 (DB) e R2 (BUCKET). Configure um projeto próprio em .openai/hosting.json, os vínculos de armazenamento e as migrações de drizzle antes da publicação. Para hospedar fora de Sites, adapte a autenticação e o ambiente do Worker. GitHub Pages sozinho não executa a API.

Este repositório contém uma base demonstrativa. Os dados da conta, fotos de campo e PDF de referência ficam fora da distribuição pública.
