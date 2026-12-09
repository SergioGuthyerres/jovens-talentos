# Jovens Talentos

Sistema de frequência e simulados do treinamento olímpico **Jovens Talentos do Maranhão** (UFMA Codó). Ele registra a chamada de cada aula e os pontos de cada questão dos simulados, e mostra quem está abaixo dos 75% de frequência exigidos pela bolsa.

Projeto da disciplina Desenvolvimento Front-End com Next.js (IFMA, Campus Timon).
**Dupla:** Sérgio Guthyerres e Alexandre Martins.

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui (Base UI), ícones Lucide, toasts com Sonner |
| Formulários | React Hook Form + Zod (o mesmo esquema valida no navegador e no servidor) |
| Autenticação | Better Auth (e-mail e senha, plugin `admin` para papéis e bloqueio) |
| Banco | PostgreSQL 17 + Drizzle ORM (migrações versionadas em `drizzle/`) |
| Relatórios | @react-pdf/renderer (PDF) e ExcelJS (planilha .xlsx), gerados num Route Handler |
| Testes | Vitest (regras de cálculo, datas, permissões e validações) |

## Como executar

Pré-requisitos: Node.js 20 ou mais novo e Docker (ou outro PostgreSQL).

```bash
npm install
cp .env.example .env          # preencha BETTER_AUTH_SECRET e SEED_ADMIN_PASSWORD
npm run db:up                 # sobe o PostgreSQL local (docker compose)
npm run db:migrate            # cria as 14 tabelas e as 3 views
npm run db:seed               # cria os usuários de teste e dados FICTÍCIOS de exemplo
npm run dev                   # http://localhost:3000
```

Para gerar o segredo: `openssl rand -base64 32`.

### Usuários criados pelo seed

Todos usam a senha definida em `SEED_ADMIN_PASSWORD` no `.env`.

| E-mail | Papel | O que vê |
| --- | --- | --- |
| `admin@jovenstalentos.local` | Administrador | Tudo, inclusive Usuários e Novo aluno |
| `tutor@jovenstalentos.local` | Tutor | Chamada, notas, alunos e relatórios |
| `pendente@jovenstalentos.local` | Pendente | Só a tela de espera, até o administrador aprovar |

Os alunos, aulas e notas do seed são inventados. Dados reais de alunos (menores de idade) não vão para o repositório.

### Outros comandos

| Comando | O que faz |
| --- | --- |
| `npm run build` | Build de produção |
| `npm run lint` / `npm run typecheck` | ESLint e checagem de tipos |
| `npm test` | Testes das regras com Vitest |
| `npm run db:generate` | Gera uma migração depois de mudar `schema.ts` |
| `npm run db:studio` | Abre o Drizzle Studio para ver o banco |

## Estrutura

```
src/
├─ app/
│  ├─ (auth)/            login, cadastro, aguardando-aprovacao (layout com painel escuro)
│  ├─ (app)/             área logada (layout com menu no topo)
│  │  ├─ page.tsx        Início: aulas de hoje, notas pendentes, quem precisa de atenção
│  │  ├─ chamada/        aulas: criar, editar, excluir; [id] = fazer ou corrigir a chamada
│  │  ├─ notas/          simulados: criar, editar, excluir; [id] = lançar as notas
│  │  ├─ alunos/         lista, busca, filtros e ficha; novo e [id]/editar (só admin)
│  │  ├─ relatorios/     turma, período e download dos arquivos
│  │  └─ admin/          usuarios (aprovar, papel, desativar) e historico (só admin)
│  └─ api/
│     ├─ auth/[...all]/  Route Handler do Better Auth
│     └─ relatorios/[tipo]/ Route Handler dos PDFs e planilhas
├─ components/           ui/ (shadcn), layout/, auth/, chamada/, notas/, alunos/, admin/
├─ server/
│  ├─ auth.ts            configuração do Better Auth
│  ├─ sessao.ts          obterUsuario, exigirUsuario, exigirPapel
│  ├─ db/                schema.ts (Drizzle) e conexão
│  ├─ queries/           leituras (só servidor)
│  ├─ actions/           Server Actions de escrita
│  └─ relatorios/        montagem dos PDFs e das planilhas
├─ lib/                  validations/ (Zod), permissoes.ts, calculos.ts, datas.ts
└─ proxy.ts              redireciona para /login quem não tem cookie de sessão
drizzle/                 migrações SQL (estrutura, regras e views)
scripts/seed.ts          dados de exemplo
tests/                   testes com Vitest
```

## Como os dados circulam

- **Leitura:** as páginas são Server Components. Elas chamam funções de `server/queries`, que conferem o papel do usuário e leem o banco. Frequência e médias vêm de views SQL (`v_frequencia_aluno`, `v_desempenho_aluno`, `v_alertas`).
- **Escrita:** formulários e grades são Client Components que chamam Server Actions em `server/actions`. Cada ação confere o papel, valida com Zod, grava numa transação junto com o registro em `historico` e chama `revalidatePath`.
- **Arquivos:** os relatórios saem de `/api/relatorios/[tipo]` (Route Handler), que usa as mesmas consultas e a mesma verificação de papel das páginas. Sem sessão o pedido volta para `/login`; conta sem permissão recebe 403.
- **Client Components** só onde há estado ou evento: formulários, grade de chamada (marcações e colar o print), grade de notas (nota calculada enquanto se digita), filtros de alunos e o item ativo do menu.

## Autenticação e permissões

1. Qualquer pessoa cria conta em `/cadastro`. O plugin `admin` cria a conta com o papel `pendente`.
2. A conta pendente só vê `/aguardando-aprovacao`.
3. O administrador aprova em `/admin/usuarios` como `tutor` ou `admin`. Desativar encerra as sessões abertas.

Três camadas: o `proxy.ts` confere se existe cookie; o layout `(app)` lê a sessão e barra a conta pendente; `exigirPapel()` em cada query e Server Action é a verificação que vale. A tabela de permissões fica em `src/lib/permissoes.ts`.

## Funcionalidades

| Módulo | O que faz | Quem |
| --- | --- | --- |
| Acesso | Cadastro, login, logout, conta pendente, aprovação com papel e desativação | Todos / Admin |
| Chamada | Criar, editar e excluir aula (só sem chamada); marcar P ou F de todos numa tela; corrigir | Tutor e Admin |
| Notas | Criar, editar e excluir simulado (só sem notas); lançar as 4 questões com a nota calculada na hora | Tutor e Admin (corrigir: Admin) |
| Alunos | Listar, buscar e filtrar; ficha com frequência, média e áreas; cadastrar, editar, mudar de nível, desligar e reativar | Ver: todos · Alterar: Admin |
| Início | Aulas do dia, simulados sem notas, alunos abaixo de 75% ou sem fazer simulados | Tutor e Admin |
| Relatórios | Listas de frequência em PDF (uma página por aula, no modelo da UFMA), resumo da turma e notas em planilha, boletim individual em PDF, com filtro de turma e período | Tutor e Admin |
| Histórico | Quem criou, alterou ou excluiu o quê, quando, com o valor anterior | Admin |

### CRUD exigido pelo trabalho

| Entidade | Cadastrar | Listar | Editar | Excluir |
| --- | --- | --- | --- | --- |
| Aluno | `/alunos/novo` | `/alunos` | `/alunos/[id]/editar` e mudar de nível | Desligar, com motivo e data. Nada é apagado, e o aluno pode ser reativado |
| Aula | `/chamada` | `/chamada` | Diálogo na lista | Exclusão real, só sem chamada lançada |
| Simulado | `/notas` | `/notas` | Diálogo na lista | Exclusão real, só sem notas lançadas |

## Entrega 4: como cada item foi atendido

| Item do enunciado | Onde está |
| --- | --- |
| Aplicação web funcional | Todas as telas leem e gravam no PostgreSQL |
| Interface responsiva | Menu no topo rola de lado no celular; tabelas rolam dentro do cartão; chamada com botões de 40 px |
| Autenticação com Better Auth | `src/server/auth.ts`, `/api/auth/[...all]`, telas de login e cadastro |
| Proteção de páginas e funcionalidades | `proxy.ts`, layout `(app)` e `exigirPapel()` em cada query, Server Action e Route Handler |
| Server e Client Components | Páginas e cartões no servidor; formulários, grades, diálogos e filtros com `"use client"` |
| Integração com PostgreSQL | Drizzle ORM, 14 tabelas, restrições `check`, `unique`, `exclude` e 3 views |
| Operações CRUD | Tabela acima |
| Validação dos formulários | Zod no navegador (React Hook Form) e de novo na Server Action, com erro embaixo do campo |
| Feedback de carregamento, sucesso e erro | `loading.tsx` com Skeleton, botões "Salvando…", toasts do Sonner, `error.tsx` e estados vazios |

## Decisões em relação à Entrega 2

- **Rotas:** seguem o protótipo de telas mais recente (Início, Chamada, Notas, Alunos, Relatórios). `/aulas/[id]/chamada` virou `/chamada/[id]`, e `/simulados/[id]/resultados` virou `/notas/[id]`.
- **Faltou no simulado:** o protótipo novo diz que o aluno "fica com nota zero". A view `v_desempenho_aluno` já conta assim. Na Entrega 2 ele ficava fora da média; falta confirmar com o cliente.
- **`cacheComponents` desligado:** com essa opção, toda leitura de sessão precisa ficar atrás de `<Suspense>`. Sem ela, as páginas que leem a sessão e o banco são renderizadas a cada requisição, o que deixa a autenticação mais simples de seguir.
