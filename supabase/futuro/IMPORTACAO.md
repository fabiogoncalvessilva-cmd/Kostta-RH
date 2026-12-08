# Importar a cópia da v15 para o Supabase

1. A gerente de RH abre a v15 e clica em **Baixar cópia**. O arquivo `kostta-escala-AAAA-MM-DD.json` traz todos os cadastros.
2. O importador lê o arquivo e grava, nesta ordem: lojas, turnos, horários, setores, colaboradores, desligamentos, calendário, candidatos e entrevistas, organograma, ocorrências (occ, he e aj, por colaborador e data), ajustes, escalas publicadas e histórico (auditoria).
3. Os IDs do protótipo são mantidos, então nada perde a referência.
4. Depois da importação, o app mostra um resumo com a quantidade de lojas, setores e colaboradores, para conferir com a v15.

| No protótipo (.json) | No banco |
|---|---|
| lojas | lojas |
| turnos, horarios | turnos, horarios |
| setores (hor, min, prio, quadro) | setores |
| func | colaboradores (+ desligamentos quando status = desligado) |
| occ, he, aj | ocorrencias |
| ajustes, versoes | ajustes, escalas_publicadas |
| fer | calendario |
| cand (ent) | candidatos, entrevistas |
| org | organograma |
| usuarios | perfis (cada pessoa recebe um convite de login) |
| hist | auditoria |
