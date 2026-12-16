# Pele Segura BO · estrutura do projeto

HTML, CSS e JavaScript (módulos ES) sem passo de compilação: a pasta publica-se tal como está no Netlify ou no GitHub Pages. Os testes correm com o Node (`npm test`), sem dependências.

```
pele-segura-bo/
├─ index.html                 # shell da app (um só ecrã que troca de vista)
├─ manifest.webmanifest       # PWA instalável
├─ sw.js                      # service worker: cache de tudo, funciona offline
├─ icons/                     # gota com visto (SVG + PNG 192/512, maskable)
├─ css/app.css                # cores, Anton/Antonio (guardadas em cache), botões ≥ 48 px, modo escuro
├─ data/
│  ├─ regras-clinicas.json    # ← tabela de decisão, editável pelo GCL-PPCIRA
│  └─ config.json             # salas, especialidades, linha de base, metas, lembretes
├─ js/
│  ├─ app.js                  # arranque, router por hash, barra inferior, perfil
│  ├─ estado.js               # preparação em curso (sobrevive a recarregar a página)
│  ├─ alarme.js               # som, vibração e Wake Lock
│  ├─ ui.js · util.js         # peças de interface e utilitários
│  ├─ dados-exemplo.js        # registos simulados para demonstração
│  ├─ motor-decisao.js        # função pura: regras + respostas → recomendação
│  ├─ temporizador.js         # contagem por Date.now() (pausa, +1 min)
│  ├─ armazenamento.js        # repositório IndexedDB (interface pronta para backend)
│  ├─ conformidade.js         # regra "conforme" e "registo completo"
│  ├─ indicadores.js          # % secagem, % antissético adequado, % completos…
│  ├─ csv.js                  # exportação UTF-8 com BOM, separador ";" (Excel PT)
│  └─ ecras/
│     ├─ 1-inicio.js  2-local.js  3-resultado.js  4-secagem.js  5-pele-seca.js
│     └─ 6-checklist.js  7-registos.js  8-painel.js  9-protocolo.js  definicoes.js
├─ tests/
│  ├─ motor-decisao.test.js   # todas as linhas da tabela 2.2 + combinações
│  └─ registos.test.js        # conformidade, indicadores, CSV, temporizador
├─ scripts/                   # servidor local e gerador dos ícones
├─ package.json               # npm test · npm start (servidor local)
└─ README.md                  # correr, publicar, rever as regras
```
