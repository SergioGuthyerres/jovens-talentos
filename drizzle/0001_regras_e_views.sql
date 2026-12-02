-- Regras que o Drizzle não declara no esquema TypeScript e as views de cálculo.

-- Regra 1: um aluno não fica em dois níveis no mesmo período.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "matricula_nivel" ADD CONSTRAINT "matricula_sem_sobreposicao"
  EXCLUDE USING gist ("aluno_id" WITH =, daterange("inicio", "fim") WITH &&);
--> statement-breakpoint
CREATE UNIQUE INDEX "matricula_atual_idx" ON "matricula_nivel" ("aluno_id") WHERE "fim" IS NULL;
--> statement-breakpoint

-- Uma linha por aluno e aula. A consulta filtra o período e calcula o percentual.
CREATE VIEW v_frequencia_aluno AS
SELECT p.aluno_id, a.id AS aula_id, a.nivel_id, a.disciplina_id, a.data, p.status,
       (p.status = 'presente')::int AS presente
FROM presenca p
JOIN aula a ON a.id = p.aula_id;
--> statement-breakpoint

-- Uma linha por aluno e simulado. Quem faltou ("nao_fez") entra com nota zero.
CREATE VIEW v_desempenho_aluno AS
SELECT r.aluno_id, r.simulado_id, s.nivel_id, s.data, r.status,
       coalesce(sum(q.pontos), 0)                  AS total,
       round(coalesce(sum(q.pontos), 0) / 4, 1)    AS nota,
       max(q.pontos) FILTER (WHERE q.disciplina_id = 1) AS geometria,
       max(q.pontos) FILTER (WHERE q.disciplina_id = 2) AS teoria_numeros,
       max(q.pontos) FILTER (WHERE q.disciplina_id = 3) AS combinatoria,
       max(q.pontos) FILTER (WHERE q.disciplina_id = 4) AS algebra
FROM resultado r
JOIN simulado s ON s.id = r.simulado_id
LEFT JOIN pontuacao_questao q ON q.resultado_id = r.id
WHERE r.status <> 'anulado'
GROUP BY r.aluno_id, r.simulado_id, s.nivel_id, s.data, r.status;
--> statement-breakpoint

-- Alertas por aluno ativo: frequência abaixo de 75% e 2 simulados seguidos sem fazer.
CREATE VIEW v_alertas AS
WITH atual AS (
  SELECT m.aluno_id, m.nivel_id
  FROM matricula_nivel m JOIN aluno a ON a.id = m.aluno_id
  WHERE m.fim IS NULL AND a.situacao = 'ativo'
),
freq AS (
  SELECT aluno_id, avg(presente) AS taxa FROM v_frequencia_aluno GROUP BY aluno_id
),
ultimos AS (
  SELECT r.aluno_id, r.status,
         row_number() OVER (PARTITION BY r.aluno_id ORDER BY s.data DESC) AS n
  FROM resultado r JOIN simulado s ON s.id = r.simulado_id
  WHERE r.status <> 'anulado'
)
SELECT 'frequencia_baixa' AS tipo, t.aluno_id, t.nivel_id, round(f.taxa * 100) AS valor
FROM atual t JOIN freq f USING (aluno_id)
WHERE f.taxa < 0.75
UNION ALL
SELECT 'inatividade_simulado', t.aluno_id, t.nivel_id, 2
FROM atual t
WHERE (SELECT count(*) FROM ultimos u WHERE u.aluno_id = t.aluno_id AND u.n <= 2 AND u.status = 'nao_fez') = 2;
--> statement-breakpoint

INSERT INTO nivel (id, nome) VALUES (1, 'Nível 1'), (2, 'Nível 2'), (3, 'Nível 3');
--> statement-breakpoint
INSERT INTO disciplina (id, nome) VALUES
  (1, 'Geometria'), (2, 'Teoria dos Números'), (3, 'Combinatória'), (4, 'Álgebra');
