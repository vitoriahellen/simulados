# AnkiTI Limeira 2026 — Simulados Interativos AVANÇASP (PWA + SQLite)

Aplicativo Web Progressivo (**PWA** instalável no celular Android e iPhone) de **flashcards interativos estilo Anki** com **150 questões inéditas comentadas** no padrão da banca **AVANÇASP** para **Analista de Sistemas — Prefeitura Municipal de Limeira/SP (Edital 01/2026)**, alimentado por um **banco SQLite real (`db/estudos.sqlite`)**.

## Recursos Principais

- **150 Questões Comentadas em 3 Níveis** (`Fácil`, `Médio` e `Difícil / Pegadinha AVANÇASP`) divididas exatamente como no edital:
  - **90 questões** de Conhecimentos Específicos de TI (60% da prova)
  - **30 questões** de Língua Portuguesa e Redação Oficial (20% da prova)
  - **30 questões** de Matemática e Raciocínio Lógico (20% da prova)
- **Repetição Espaçada Inteligente (Anki SM-2):**
  - As questões que você erra ou marca como **1 • Errei / De novo** voltam automaticamente **ainda na mesma sessão** (2–3 cartas depois) e ganham prioridade máxima nas revisões futuras.
  - Ilustrações por área + **15 mini-diagramas visuais SVG** no verso dos flashcards (UML, SQL JOINs, ACID, Backup, Portas, OSI, Nuvem, Docker vs VM, LGPD, ITIL, COBIT, Lógica, Crase, Redação Oficial e Linux/Windows).
- **Simulado Oficial Cronometrado (50q / 3h00):** calcula sua nota na fórmula real do edital (`0,20` por acerto; mínimo `5,00`).
- **Relatórios Automáticos de Falhas via SQL:** ranking de prioridade (*"O que estudar principalmente agora"*), barras por disciplina/nível, mapa de calor clicável dos 25 subtópicos e exportação em Markdown.
- **SQLite Real (`db/estudos.sqlite`) + Console SQL Embutido:**
  - Roda **100% offline** no celular usando `sql.js` (SQLite WebAssembly) + IndexedDB.
  - Permite **baixar/importar `estudos.sqlite`**, **sincronizar direto no GitHub** pelo celular (aba *Banco SQLite*) ou gravar automaticamente no disco do repositório rodando `python server.py` no PC!

## Como Publicar no GitHub Pages e Instalar no Celular (PWA)

1. No GitHub (`https://github.com/vitoriahellen/simulados`), abra **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **Deploy from a branch**, escolha **`main`** e pasta **`/ (root)`**, e clique em **Save**.
3. Em ~1 minuto seu app estará no ar em `https://vitoriahellen.github.io/simulados/`.
4. Abra esse link no celular:
   - **Android (Chrome/Edge):** toque em **📲 Instalar App** no topo (ou menu `⋮` → *Instalar aplicativo*).
   - **iPhone (Safari):** toque em **Compartilhar** → *Adicionar à Tela de Início*.

## Como Usar no PC com Salvamento Automático em `db/estudos.sqlite`

```bash
python server.py
```
Acesse `http://localhost:8000` — cada resposta já atualiza automaticamente `db/estudos.sqlite` no disco!

## Analisando suas Falhas com Python ou DB Browser for SQLite

O arquivo `db/estudos.sqlite` já contém **4 views prontas**:
- `v_weak_topics` — ranking do que estudar primeiro (erros × lapses × peso no edital)
- `v_discipline_summary` — desempenho por disciplina
- `v_difficulty_summary` — desempenho por nível (`facil`, `medio`, `dificil`)
- `v_critical_questions` — lista de questões com mais erros/lapses

Para gerar um relatório instantâneo no terminal e em `relatorio_falhas.md`:
```bash
python analisar_falhas.py
```
