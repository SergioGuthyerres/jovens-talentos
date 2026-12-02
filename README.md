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
| `npm run db:generate` | Gera uma migração depois de mudar `schema.ts` |
| `npm run db:studio` | Abre o Drizzle Studio para ver o banco |

## Estrutura

```
src/
├─ app/
│  ├─ (auth)/            login, cadastro, aguardando-aprovacao (layout com painel escuro)
│  ├─ (app)/             área logada (layout com menu no topo)
│  │  ├─ page.tsx        Início: aulas de hoje, notas pendentes, quem precisa de atenção
│  │  ├─ chamada/        lista de aulas, nova aula, [id] = chamada da aula
│  │  ├─ notas/          lista de simulados, novo simulado, [id] = notas do simulado
│  │  ├─ alunos/         lista com busca, filtros e ficha; novo (só admin)
│  │  ├─ relatorios/     tela inicial dos relatórios
│  │  └─ admin/usuarios/ aprovar contas, definir papel, desativar (só admin)
│  └─ api/auth/[...all]/ Route Handler do Better Auth
├─ components/           ui/ (shadcn), layout/, auth/, chamada/, notas/, alunos/, admin/
├─ server/
│  ├─ auth.ts            configuração do Better Auth
│  ├─ sessao.ts          obterUsuario, exigirUsuario, exigirPapel
│  ├─ db/                schema.ts (Drizzle) e conexão
│  ├─ queries/           leituras (só servidor)
│  └─ actions/           Server Actions de escrita
├─ lib/                  validations/ (Zod), permissoes.ts, calculos.ts, datas.ts
└─ proxy.ts              redireciona para /login quem não tem cookie de sessão
drizzle/                 migrações SQL (estrutura, regras e views)
scripts/seed.ts          dados de exemplo
```

## Como os dados circulam

- **Leitura:** as páginas são Server Components. Elas chamam funções de `server/queries`, que conferem o papel do usuário e leem o banco. Frequência e médias vêm de views SQL (`v_frequencia_aluno`, `v_desempenho_aluno`, `v_alertas`).
- **Escrita:** formulários e grades são Client Components que chamam Server Actions em `server/actions`. Cada ação confere o papel, valida com Zod, grava numa transação junto com o registro em `historico` e chama `revalidatePath`.
- **Client Components** só onde há estado ou evento: formulários, grade de chamada (marcações e colar o print), grade de notas (nota calculada enquanto se digita), filtros de alunos e o item ativo do menu.

## Autenticação e permissões

1. Qualquer pessoa cria conta em `/cadastro`. O plugin `admin` cria a conta com o papel `pendente`.
2. A conta pendente só vê `/aguardando-aprovacao`.
3. O administrador aprova em `/admin/usuarios` como `tutor` ou `admin`. Desativar encerra as sessões abertas.

Três camadas: o `proxy.ts` confere se existe cookie; o layout `(app)` lê a sessão e barra a conta pendente; `exigirPapel()` em cada query e Server Action é a verificação que vale. A tabela de permissões fica em `src/lib/permissoes.ts`.

## Entrega 3: o que está pronto

- [x] Projeto Next.js com TypeScript, Tailwind CSS e shadcn/ui
- [x] Estrutura de diretórios e rotas, com layouts separados para a área pública e a logada
- [x] Banco PostgreSQL com 14 tabelas, restrições e views, em migrações versionadas
- [x] Better Auth: cadastro, login, logout, conta pendente, aprovação e desativação
- [x] Telas: Início, Chamada, Notas, Alunos, Novo aluno, Usuários e Relatórios (só a tela)
- [x] Validação no navegador e no servidor, toasts de sucesso e erro, carregamento e estados vazios

**Próxima entrega:** PDFs e planilhas dos relatórios, editar e excluir aula e simulado, editar, mudar de nível e desligar aluno, e o histórico de alterações na tela.

## Decisões em relação à Entrega 2

- **Rotas:** seguem o protótipo de telas mais recente (Início, Chamada, Notas, Alunos, Relatórios). `/aulas/[id]/chamada` virou `/chamada/[id]`, e `/simulados/[id]/resultados` virou `/notas/[id]`.
- **Faltou no simulado:** o protótipo novo diz que o aluno "fica com nota zero". A view `v_desempenho_aluno` já conta assim. Na Entrega 2 ele ficava fora da média; falta confirmar com o cliente.
- **`cacheComponents` desligado:** com essa opção, toda leitura de sessão precisa ficar atrás de `<Suspense>`. Sem ela, as páginas que leem a sessão e o banco são renderizadas a cada requisição, o que deixa a autenticação mais simples de seguir.
