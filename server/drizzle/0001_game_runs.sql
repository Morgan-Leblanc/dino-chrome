CREATE TABLE "game_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"consumed" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scores" ADD COLUMN "run_id" uuid;--> statement-breakpoint
ALTER TABLE "game_runs" ADD CONSTRAINT "game_runs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_runs_user_id_started_at_idx" ON "game_runs" USING btree ("user_id","started_at");--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_run_id_game_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."game_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_run_id_unique" UNIQUE("run_id");