"""
Analisador de Falhas em Python direto sobre `db/estudos.sqlite`.
Execute: python analisar_falhas.py
Gera diagnostico no terminal e salva `relatorio_falhas.md`.
"""
import os
import sqlite3
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "db", "estudos.sqlite")
OUT_MD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "relatorio_falhas.md")


def main():
    if not os.path.exists(DB_PATH):
        print(f"Banco nao encontrado em {DB_PATH}")
        return

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    total_att = cur.execute("SELECT COUNT(*) FROM attempts").fetchone()[0]
    discs = cur.execute("SELECT * FROM v_discipline_summary").fetchall()
    weak = cur.execute("SELECT * FROM v_weak_topics").fetchall()
    diffs = cur.execute("SELECT * FROM v_difficulty_summary").fetchall()
    crit = cur.execute("SELECT * FROM v_critical_questions LIMIT 25").fetchall()

    print("=" * 72)
    print("DIAGNOSTICO DE ESTUDOS — LIMEIRA 01/2026 (ANALISTA DE SISTEMAS)")
    print(f"Tentativas registradas em db/estudos.sqlite: {total_att}")
    print("=" * 72)

    lines = [
        "# Relatório de Análise de Falhas — Limeira 2026 (AVANÇASP)",
        f"Gerado em: {datetime.now().strftime('%d/%m/%Y %H:%M')} | Tentativas no SQLite: **{total_att}**",
        "",
        "## 1. Desempenho por Disciplina",
        "| Disciplina | Estudadas | Tentativas | Acertos | Erros | Acerto % |",
        "|---|---|---|---|---|---|",
    ]
    for d in discs:
        print(f"- {d['discipline']}: {d['accuracy_pct']}% ({d['total_correct']}/{d['total_attempts']}) | Dominadas: {d['mastered_questions']}/{d['total_questions']}")
        lines.append(
            f"| {d['discipline']} | {d['studied_questions']}/{d['total_questions']} | {d['total_attempts']} | {d['total_correct']} | {d['total_wrong']} | {d['accuracy_pct']}% |"
        )

    lines += [
        "",
        "## 2. O que Estudar Principalmente Agora (Ranking de Prioridade)",
        "| # | Subtópico | Disciplina | Erros | Lapses Anki | Acerto % | Score |",
        "|---|---|---|---|---|---|---|",
    ]
    print("\nTOP SUBTOPICOS PRIORITARIOS:")
    if not weak:
        print("  (Nenhuma tentativa registrada ainda.)")
        lines.append("| - | Nenhuma tentativa registrada ainda | - | 0 | 0 | - | 0 |")
    else:
        for i, w in enumerate(weak, 1):
            print(f"  #{i} {w['category']} ({w['discipline']}): {w['accuracy_pct']}% | Erros={w['wrong']} | Lapses={w['lapses']} | Score={w['priority_score']}")
            lines.append(
                f"| {i} | {w['category']} | {w['discipline']} | {w['wrong']} | {w['lapses']} | {w['accuracy_pct']}% | {w['priority_score']} |"
            )

    lines += [
        "",
        "## 3. Desempenho por Nível de Dificuldade",
        "| Nível | Questões | Tentativas | Acertos | Erros | Acerto % |",
        "|---|---|---|---|---|---|",
    ]
    for df in diffs:
        lines.append(f"| {df['difficulty']} | {df['total_questions']} | {df['attempts']} | {df['correct']} | {df['wrong']} | {df['accuracy_pct']}% |")

    lines += ["", "## 4. Questões Mais Críticas (Repetir!)"]
    for c in crit:
        lines.append(f"- **{c['code']}** ({c['category']} • `{c['difficulty']}`): {c['total_wrong']} erro(s), {c['lapses']} lapse(s), ease `{c['ease_factor']}` — {c['prompt_preview']}...")

    with open(OUT_MD, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    conn.close()
    print(f"\nRelatorio salvo em: {OUT_MD}")


if __name__ == "__main__":
    main()
