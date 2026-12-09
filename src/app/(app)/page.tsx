import Link from "next/link";
import { CalendarPlus, Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EstadoVazio } from "@/components/estado-vazio";
import { exigirUsuario } from "@/server/sessao";
import { alertas, aulasDoDia, simuladosSemNotas } from "@/server/queries/escola";
import { diaCurto, diaPorExtenso, diaSemana, hojeISO, saudacao } from "@/lib/datas";

// Server Component: busca os dados no servidor e entrega a página pronta.
export default async function InicioPage() {
  const usuario = await exigirUsuario();
  const hoje = hojeISO();
  const [aulas, semNotas, avisos] = await Promise.all([aulasDoDia(hoje), simuladosSemNotas(hoje), alertas()]);
  const primeiroNome = usuario.nome.split(" ")[0];

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <div>
        <h1 className="text-3xl font-semibold">{saudacao()}, {primeiroNome}</h1>
        <p className="mt-1 text-muted-foreground">{diaPorExtenso(hoje)}</p>
      </div>

      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
          <h2 className="font-semibold">Aulas de hoje</h2>
          <span className="text-sm text-muted-foreground">18h30 às 20h30 · no Meet</span>
        </div>
        {aulas.length === 0 ? (
          <EstadoVazio icone={CalendarPlus} titulo="Nenhuma aula criada para hoje"
            texto="Crie a aula escolhendo o nível e a disciplina. Em seguida você já faz a chamada.">
            <Link href="/chamada" className={buttonVariants()}>Criar aula</Link>
          </EstadoVazio>
        ) : (
          <ul className="divide-y">
            {aulas.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="font-medium">Nível {a.nivel} · {a.disciplina}</p>
                  {a.professor && <p className="text-sm text-muted-foreground">{a.professor}</p>}
                </div>
                {a.feita ? (
                  <span className="flex items-center gap-1.5 text-sm font-medium text-sucesso"><Check className="size-4" aria-hidden /> Chamada feita</span>
                ) : (
                  <Link href={`/chamada/${a.id}`} className={buttonVariants({ size: "lg" })}>Fazer chamada</Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {semNotas.map((s) => (
        <Card key={s.id} className="flex-row flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="font-semibold">Faltam as notas do simulado</h2>
            <p className="text-sm text-muted-foreground">{diaSemana(s.data)}, {diaCurto(s.data)} · Nível {s.nivel}</p>
          </div>
          <Link href={`/notas/${s.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>Lançar notas</Link>
        </Card>
      ))}

      <Card className="gap-2 px-5 py-4">
        <h2 className="font-semibold">Precisa de atenção</h2>
        {avisos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum aluno abaixo de 75% de frequência ou sem fazer simulados.</p>
        ) : (
          <>
            <ul className="grid gap-1.5 text-sm">
              {avisos.slice(0, 3).map((a) => (
                <li key={`${a.tipo}-${a.alunoId}`}>
                  <Link href={`/alunos?id=${a.alunoId}`} className="font-medium underline underline-offset-2">{a.nome}</Link>
                  {a.bolsista && " (bolsista)"}{" "}
                  {a.tipo === "frequencia_baixa" ? `está com ${a.valor}% de frequência.` : "não fez os 2 últimos simulados."}
                </li>
              ))}
            </ul>
            <Link href="/alunos?filtro=atencao" className="text-sm text-muted-foreground underline underline-offset-2">
              Ver os {new Set(avisos.map((a) => a.alunoId)).size} alunos que precisam de atenção
            </Link>
          </>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-950 px-5 py-4 text-white">
        <div>
          <h2 className="font-semibold">Planilha de frequência</h2>
          <p className="text-sm text-neutral-300">Os 3 níveis, atualizada até hoje, pronta para enviar.</p>
        </div>
        {/* Download de arquivo: <a> comum, porque <Link> faria navegação dentro do app. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/api/relatorios/resumo-turma?nivel=todos" className={buttonVariants({ variant: "outline", size: "lg", className: "text-foreground" })}>Baixar planilha</a>
      </div>
    </div>
  );
}
