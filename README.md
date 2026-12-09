# Kostta RH · Escala de Trabalho

App do RH Mercado Kostta para escalas 5×2, remanejamentos, cadastros e entrega da escala. Instala como aplicativo no computador (Windows) e no celular (PWA).

## Rodar

```
npm install
npm run dev      # desenvolvimento
npm run build    # gera a pasta dist para publicar
```

## Estado atual (0.18)

- Mesmo conteúdo do protótipo v18, como app instalável, com login e dados na nuvem (Supabase).
- Publicado pelo GitHub Pages (.github/workflows/pages.yml). Para ligar o banco e publicar, siga [LIGAR-NUVEM.md](LIGAR-NUVEM.md).
- `src/nuvem.js`: login por código no e-mail, leitura, gravação com aviso de conflito e importação da cópia `.json`.
- `src/config.js`: endereço do projeto e chave publicável (pública por natureza; a proteção é o RLS do banco).
- `supabase/migrations/001_nuvem.sql`: tabelas, regras de acesso por perfil e histórico automático.
- `supabase/futuro/`: modelo relacional para quando a escala sair dos documentos JSON (fase 2, folha ponto).

## Atualizar a partir de uma versão nova do protótipo

```
python3 tools/sincronizar-prototipo.py caminho/kostta-rh-vN.html
npm run build
```

O script gera `src/app.js` e liga a nuvem; se o protótipo mudar um trecho que o app usa, ele para e avisa.

## Perfis

Gerente de RH (editor), Diretoria (leitura de todas as lojas), Gerente de loja (leitura da própria loja). No celular o app é só para consulta.
