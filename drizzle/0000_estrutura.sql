CREATE TYPE "public"."acao_historico" AS ENUM('criar', 'alterar', 'anular', 'excluir');--> statement-breakpoint
CREATE TYPE "public"."ano_escolar" AS ENUM('6ef', '7ef', '8ef', '9ef', '1em', '2em', '3em');--> statement-breakpoint
CREATE TYPE "public"."situacao_aluno" AS ENUM('ativo', 'desligado');--> statement-breakpoint
CREATE TYPE "public"."status_presenca" AS ENUM('presente', 'falta', 'justificada');--> statement-breakpoint
CREATE TYPE "public"."status_resultado" AS ENUM('fez', 'nao_fez', 'anulado');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"password" text,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "aluno" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "aluno_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nome" text NOT NULL,
	"ano_escolar" "ano_escolar" NOT NULL,
	"bolsista" boolean DEFAULT false NOT NULL,
	"fundacao" text,
	"situacao" "situacao_aluno" DEFAULT 'ativo' NOT NULL,
	"motivo_saida" text,
	"data_saida" date,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "aluno_nome_check" CHECK (length(trim("aluno"."nome")) >= 3),
	CONSTRAINT "aluno_saida_coerente" CHECK (("aluno"."situacao" = 'ativo' and "aluno"."motivo_saida" is null and "aluno"."data_saida" is null) or ("aluno"."situacao" = 'desligado' and length(trim("aluno"."motivo_saida")) > 0 and "aluno"."data_saida" is not null))
);
--> statement-breakpoint
CREATE TABLE "aula" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "aula_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nivel_id" smallint NOT NULL,
	"disciplina_id" smallint NOT NULL,
	"data" date NOT NULL,
	"criado_por" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "aula_unica" UNIQUE("nivel_id","disciplina_id","data")
);
--> statement-breakpoint
CREATE TABLE "disciplina" (
	"id" smallint PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"professor" text,
	CONSTRAINT "disciplina_nome_unique" UNIQUE("nome")
);
--> statement-breakpoint
CREATE TABLE "historico" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "historico_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"tabela" text NOT NULL,
	"registro_id" text NOT NULL,
	"acao" "acao_historico" NOT NULL,
	"antes" jsonb,
	"depois" jsonb,
	"user_id" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matricula_nivel" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "matricula_nivel_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"aluno_id" integer NOT NULL,
	"nivel_id" smallint NOT NULL,
	"inicio" date NOT NULL,
	"fim" date,
	CONSTRAINT "matricula_periodo_valido" CHECK ("matricula_nivel"."fim" is null or "matricula_nivel"."fim" >= "matricula_nivel"."inicio")
);
--> statement-breakpoint
CREATE TABLE "nivel" (
	"id" smallint PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	CONSTRAINT "nivel_nome_unique" UNIQUE("nome")
);
--> statement-breakpoint
CREATE TABLE "pontuacao_questao" (
	"resultado_id" integer NOT NULL,
	"disciplina_id" smallint NOT NULL,
	"pontos" numeric(4, 2) NOT NULL,
	CONSTRAINT "pontuacao_questao_resultado_id_disciplina_id_pk" PRIMARY KEY("resultado_id","disciplina_id"),
	CONSTRAINT "pontuacao_intervalo" CHECK ("pontuacao_questao"."pontos" between 0 and 10)
);
--> statement-breakpoint
CREATE TABLE "presenca" (
	"aula_id" integer NOT NULL,
	"aluno_id" integer NOT NULL,
	"status" "status_presenca" NOT NULL,
	"motivo" text,
	"registrado_por" text NOT NULL,
	"registrado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "presenca_aula_id_aluno_id_pk" PRIMARY KEY("aula_id","aluno_id"),
	CONSTRAINT "presenca_motivo_obrigatorio" CHECK ("presenca"."status" <> 'justificada' or length(trim("presenca"."motivo")) > 0)
);
--> statement-breakpoint
CREATE TABLE "resultado" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "resultado_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"simulado_id" integer NOT NULL,
	"aluno_id" integer NOT NULL,
	"status" "status_resultado" NOT NULL,
	CONSTRAINT "resultado_unico" UNIQUE("simulado_id","aluno_id")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"impersonated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "simulado" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "simulado_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nivel_id" smallint NOT NULL,
	"data" date NOT NULL,
	"criado_por" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "simulado_unico" UNIQUE("nivel_id","data")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'pendente' NOT NULL,
	"banned" boolean DEFAULT false NOT NULL,
	"ban_reason" text,
	"ban_expires" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email"),
	CONSTRAINT "user_role_check" CHECK ("user"."role" in ('pendente', 'tutor', 'admin'))
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aula" ADD CONSTRAINT "aula_nivel_id_nivel_id_fk" FOREIGN KEY ("nivel_id") REFERENCES "public"."nivel"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aula" ADD CONSTRAINT "aula_disciplina_id_disciplina_id_fk" FOREIGN KEY ("disciplina_id") REFERENCES "public"."disciplina"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aula" ADD CONSTRAINT "aula_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "historico" ADD CONSTRAINT "historico_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matricula_nivel" ADD CONSTRAINT "matricula_nivel_aluno_id_aluno_id_fk" FOREIGN KEY ("aluno_id") REFERENCES "public"."aluno"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matricula_nivel" ADD CONSTRAINT "matricula_nivel_nivel_id_nivel_id_fk" FOREIGN KEY ("nivel_id") REFERENCES "public"."nivel"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pontuacao_questao" ADD CONSTRAINT "pontuacao_questao_resultado_id_resultado_id_fk" FOREIGN KEY ("resultado_id") REFERENCES "public"."resultado"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pontuacao_questao" ADD CONSTRAINT "pontuacao_questao_disciplina_id_disciplina_id_fk" FOREIGN KEY ("disciplina_id") REFERENCES "public"."disciplina"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenca" ADD CONSTRAINT "presenca_aula_id_aula_id_fk" FOREIGN KEY ("aula_id") REFERENCES "public"."aula"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenca" ADD CONSTRAINT "presenca_aluno_id_aluno_id_fk" FOREIGN KEY ("aluno_id") REFERENCES "public"."aluno"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "presenca" ADD CONSTRAINT "presenca_registrado_por_user_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resultado" ADD CONSTRAINT "resultado_simulado_id_simulado_id_fk" FOREIGN KEY ("simulado_id") REFERENCES "public"."simulado"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resultado" ADD CONSTRAINT "resultado_aluno_id_aluno_id_fk" FOREIGN KEY ("aluno_id") REFERENCES "public"."aluno"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulado" ADD CONSTRAINT "simulado_nivel_id_nivel_id_fk" FOREIGN KEY ("nivel_id") REFERENCES "public"."nivel"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulado" ADD CONSTRAINT "simulado_criado_por_user_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "aluno_situacao_idx" ON "aluno" USING btree ("situacao");--> statement-breakpoint
CREATE INDEX "aula_data_idx" ON "aula" USING btree ("data");--> statement-breakpoint
CREATE INDEX "historico_registro_idx" ON "historico" USING btree ("tabela","registro_id");--> statement-breakpoint
CREATE INDEX "presenca_aluno_idx" ON "presenca" USING btree ("aluno_id");--> statement-breakpoint
CREATE INDEX "resultado_aluno_idx" ON "resultado" USING btree ("aluno_id");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("user_id");