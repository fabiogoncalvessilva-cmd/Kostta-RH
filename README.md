# Escala de Trabalho Kostta

App do RH Mercado Kostta para escalas 5×2, remanejamentos, cadastros e entrega da escala. Instala como aplicativo no computador (Windows) e no celular (PWA).

## Rodar

```
npm install
npm run dev      # desenvolvimento
npm run build    # gera a pasta dist para publicar
```

## Estado atual (0.16)

- Mesmo conteúdo do protótipo v15, agora como app instalável, com ícone e funcionamento offline.
- Os dados ainda ficam no aparelho (localStorage, chave `kostta-escala-v1`). A cópia `.json` baixada em qualquer versão do protótipo carrega aqui sem perdas.
- Próximo passo: banco no Supabase (`supabase/001_schema.sql`), login por pessoa e importação da cópia da v15 (`supabase/IMPORTACAO.md`).

## Perfis

Gerente de RH (editor), Diretoria (leitura de todas as lojas), Gerente de loja (leitura da própria loja). No celular o app é só para consulta.
