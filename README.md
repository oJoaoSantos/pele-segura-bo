# Pele Segura BO

**O antissético certo, no local certo, no tempo certo.**
Aplicação web (PWA) de apoio à antissepsia da pele no Bloco Operatório. É uma proposta do plano de intervenção PPCIACS (Mestrado em Enfermagem Médico-Cirúrgica) para o "Hospital X", que é fictício.

> A app é um lembrete digital da estratégia multimodal da OMS. **Não substitui o protocolo do serviço, a Lista de Verificação de Segurança Cirúrgica (LVSC) nem o RCM de cada produto.**

## O que faz

| Ecrã | Função |
|---|---|
| 1 · Início | Sala, nova preparação, lembrete do dia e preparações de hoje |
| 2 · Local e segurança | Local anatómico, especialidade e 4 perguntas Sim/Não |
| 3 · Antissético | Recomendação, porquê, técnica e alerta de incêndio |
| 4 · Secagem | Contagem decrescente pelo relógio, ecrã sempre ligado, triângulo do fogo |
| 5 · Pele seca | Som, vibração e alerta visual; confirmação verbal em equipa (ativa só no fim do tempo) |
| 6 · Checklist 3 C + S | 6 itens (parte automáticos), registo e iniciais do responsável |
| 7 · Registos | Histórico do dia (conformes e não conformes) e exportação CSV |
| 8 · Painel | Indicadores do plano face à linha de base e à meta ≥ 90% (perfil "Elo de ligação") |
| 9 · Protocolo | Tabela de decisão completa, técnica, fogo, fontes e aviso legal |

O perfil e a sala do dispositivo mudam-se no separador **Definições**. No mesmo sítio podem carregar-se **dados de exemplo** (simulados) para apresentar o painel.

## Correr no computador

É preciso o [Node.js](https://nodejs.org) 18 ou mais recente. Não há dependências para instalar.

```powershell
cd pele-segura-bo
npm start
```

Abrir http://localhost:5173. Correr os testes (motor de decisão, conformidade, indicadores, CSV, temporizador):

```powershell
npm test
```

## Publicar gratuitamente

A pasta `pele-segura-bo` é um site estático: publica-se tal como está, sem compilação. É preciso HTTPS (dado por ambos os serviços) para funcionar offline e para se poder instalar.

**Netlify (mais simples):** entrar em https://app.netlify.com/drop e arrastar a pasta `pele-segura-bo`. Fica com um endereço `https://<nome>.netlify.app`, que pode ser mudado em *Site configuration → Change site name*.

**GitHub Pages:** criar um repositório público vazio `pele-segura-bo` e, dentro desta pasta:

```powershell
git init -b main
```
```powershell
git add .
```
```powershell
git commit -m "Pele Segura BO"
```
```powershell
git remote add origin https://github.com/<utilizador>/pele-segura-bo.git
```
```powershell
git push -u origin main
```

Depois, em *Settings → Pages*, escolher *Deploy from a branch → main → / (root)*. O endereço fica `https://<utilizador>.github.io/pele-segura-bo/`.

**Ao publicar uma alteração**, mudar `VERSAO` no início do `sw.js` (por exemplo, `psbo-v1.0.8`). A app deteta a versão nova quando volta a ser aberta e recarrega sozinha, mostrando o aviso "App atualizada para a versão mais recente".

## Rever as regras clínicas (GCL-PPCIRA)

Toda a lógica clínica está em [`data/regras-clinicas.json`](data/regras-clinicas.json), não no código:

- `antisseticos`: nome, componentes (`chd`, `iodo`, `alcool`), se é inflamável e o tempo por defeito em segundos;
- `locais`: para cada local, as `opcoes` por ordem de preferência, com o porquê e as fontes; `proibidos` são os componentes que nunca se usam nesse local;
- `contraindicacoes`: que componente cada resposta "Sim" exclui;
- `modificadores`: +1 min com O₂ e antissético alcoólico, e o botão "+1 min (pelos)";
- `tecnica`, `incendio`, `confirmacaoVerbal`, `checklist`, `fontes`.

O motor recomenda a **primeira opção do local que não contenha nenhum componente excluído**. Se não sobrar nenhuma, mostra `semOpcao`. Depois de editar o ficheiro, correr `npm test` para confirmar que as regras continuam a cumprir a tabela validada, e mudar `versao` e `dataRevisao`.

As salas, as especialidades, a meta, a linha de base e os lembretes estão em [`data/config.json`](data/config.json).

## Dados e privacidade

- Não se recolhem dados identificativos do doente. O registo tem só sala, data e hora, especialidade, local, respostas de segurança, antissético, tempos, checklist, iniciais do responsável e incidente.
- Os registos ficam **apenas no próprio dispositivo** (IndexedDB). Sai CSV em UTF-8 com BOM e separador `;`, que abre no Excel com acentos corretos.
- **Conforme** = antissético usado igual ao recomendado (ou a uma opção equivalente) + tempo real ≥ tempo-alvo + confirmação em equipa + checklist 6/6.
- `js/armazenamento.js` define a interface do repositório. Um backend futuro implementa os mesmos métodos e sincroniza os registos com `sincronizado: false`.

## Estrutura

Ver [ESTRUTURA.md](ESTRUTURA.md).

## Fontes

- Direção-Geral da Saúde (2022). Norma 020/2015, "Feixe de Intervenções" de Prevenção da Infeção do Local Cirúrgico.
- NICE (2020). NG125.
- OMS (2018). Global guidelines for the prevention of surgical site infection.
- Apfelbaum, J. L., et al. (2013). Practice advisory for the prevention and management of operating room fires.
