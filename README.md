# AIC AutoTech

Oficina elétrica em português: frota, centrais, árvore elétrica, histórico e diagnóstico.

## Vercel + Supabase

A interface usa Next.js em Node.js 24. O servidor usa PostgreSQL no Supabase.
Dentro de um projeto compartilhado, é usado apenas o esquema privado
`autotech_private`; o app não usa o Supabase Auth do outro produto, nem a
chave de serviço nem a conta de banco `postgres`. As contas são locais à
oficina. Arquivos, dados e credenciais **não** vão no repositório público.

1. Aplique os dois SQLs em `supabase/` em ordem, confirme que o papel dedicado
   só alcança as tabelas do AutoTech e habilite seu login com senha única.
2. Configure na Vercel, somente no servidor: `AUTOTECH_DATABASE_URL`
   (pooler transacional do Supabase, usando o papel dedicado),
   `AUTOTECH_ADMIN_EMAIL` e `AUTOTECH_BOOTSTRAP_HASH` (SHA-256 hexadecimal
   de um código administrativo aleatório de 32 bytes, codificado base64url).
   O código é pessoal e só cria a conta administrativa uma vez.
3. Valide a cópia em uma máquina autorizada:
   `node scripts/import-autotech.mjs CAMINHO.json --check`. Com o banco
   configurado, execute sem `--check` para migrar todo o acervo, incluindo
   revisões e anexos. O importador não substitui um banco com dados diferentes.
4. Abra `/entrar`, escolha **Criar conta** e reserve a primeira conta
   administrativa com o e-mail e o código combinados. Em **Configurações →
   Pessoas autorizadas**, o administrador gera convites únicos de leitura,
   válidos por sete dias, e pode revogar contas imediatamente.
5. Antes de trocar o link em uso, verifique o acesso sem login, o login de
   administrador, uma conta convidada somente-leitura e as contagens
   da base em produção.

O login público não mostra fichas. Acesso, alterações e anexos são controlados
no servidor. Favoritos do leitor ficam apenas no próprio navegador. Anexos
enviados pelo site têm limite de 4 MiB por arquivo.

## Desenvolvimento

```sh
npm ci
node scripts/test-wiring.mjs
npm run build
npm run dev
```

Há uma base pública demonstrativa no repositório. Para usar a base fiel da
oficina, importe a cópia privada conforme descrito acima.
