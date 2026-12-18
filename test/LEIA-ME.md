# Testes do Treino da Semana

Rodam no computador (Node.js 18 ou mais novo), sem abrir navegador. Carregam o app de verdade
(`index.html` + `js/*.js`) dentro do jsdom, com um storage falso em memória, então **não mexem nos seus dados**.

## Como rodar

```
cd test
npm install        # só na primeira vez (baixa o jsdom)
npm test           # roda tudo
node rodar.js arraste   # só os testes cujo nome contém "arraste"
```

## O que cobre

| Arquivo | O quê |
| --- | --- |
| `1-unit.test.js` | Funções puras: ids, histórico (`upsertEntry`, `lastEntryBefore`, migração), `moveItem`/`dropIndex`, validação e montagem do backup |
| `2-app.test.js` | Fluxos com a tela: Modo Foco (um exercício por vez, cronômetro por exercício, soma ao revisitar, total e finalização), registrar carga, migração, editor (renomear, adicionar, remover, copiar, resetar, trocar exercício, reordenar por arraste), segurança de dados e backup exportar/importar |
| `3-goals.test.js` | Meta por exercício (dupla progressão): regra pura (`suggestGoal`, `formatGoal`) e a linha `Meta hoje` na tela |
| `4-visual.test.js` | Tema escuro/claro, tokens de cor e contraste, ícones SVG, cores de carga x reps, contrato do markup |
| `5-backup-extra.test.js` | Lembrete de "último backup" (`describeLastBackup`, `treino:lastBackup`) e botões Copiar / Colar backup (área de transferência, contingência por caixa de texto, importação por texto) |
| `6-copiar-ultima.test.js` | Copiar cargas da última sessão para a data exibida (`Treino.copyLastLoads` + botão `#copyLast`): só carga, só o que está vazio, só datas anteriores |
| `7-timer.test.js` | Temporizador de descanso (`js/timer.js`): contagem/pausa/zerar, ±15 s e atalhos, início automático ao salvar série de hoje (e quando NÃO inicia), editor esconde a barra, preferência `treino:timer` (fora do backup), falhas de storage |
| `8-pwa.test.js` | PWA: manifest, ícones, `index.html`, lista de cache (`sw.js` → `ASSETS`), versão em dia (`node tools/atualizar-sw.js`), `sw.js` simulado (instalar/ativar/offline) e `js/pwa.js` |
| `9-evolucao.test.js` | Gráfico de evolução: regras dos dados, SVG e fluxos da tela |
| `10-descanso.test.js` | Marcação de descanso por data, confirmação de gravação e backup v2 |
| `11-xp.test.js` | XP por série/exercício, bônus semanal, níveis, migração e integração com backup |
| `harness.js` | Infra: abre o app, storage falso, helpers (`typeLoad`, `openEditor`, `drag`, `importFile`…) |
| `rodar.js` | Descobre e carrega automaticamente todos os arquivos `*.test.js` nesta pasta, em ordem alfabética; permite filtrar pelo texto do nome do teste |

O runner descobre atualmente onze arquivos `*.test.js`, de `1-unit.test.js` a `11-xp.test.js`. A lista acima reflete os arquivos encontrados pelo runner.

## O que NÃO cobre (teste à mão no celular)

O jsdom **não tem layout nem toque de verdade**. No arraste, as posições dos cartões são simuladas.
Confira no aparelho: arrastar com o dedo, rolar a página durante o arraste, o modo compacto, tamanho da alça,
e o download/upload de arquivo de backup no navegador real.

## Regra ao mexer no app

1. Escreva/ajuste o teste primeiro (ou junto) e veja falhar quando o comportamento estiver errado.
2. `npm test` precisa terminar com **0 falharam** antes de considerar a mudança pronta.
3. Bug encontrado → vira um teste novo antes da correção.

## Visual (Fase A)

`4-visual.test.js` confere o que dá para provar sem ver a tela: tokens de cor idênticos nos dois temas, contraste
WCAG dos pares texto/fundo, matiz diferente entre campo de carga (âmbar) e de reps (azul), ícones SVG, tema salvo,
e o contrato do markup (aria-label, sem emoji em botão). A aparência final (espaçamento, alinhamento) continua
sendo conferida olhando a tela.

## PWA: depois de mudar qualquer arquivo do app

Rode `node tools/atualizar-sw.js` (na pasta do app) antes do `npm test`. Ele atualiza a `VERSION` do `sw.js`; sem isso o celular continua com os arquivos antigos e o teste `8-pwa` falha.
