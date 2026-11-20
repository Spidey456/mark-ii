-- Fases 2 y 3: recurrentes, deudas, metas de ahorro y presupuestos.
-- Solo AGREGA tablas y columnas opcionales: ningún dato existente cambia.

-- CreateEnum
CREATE TYPE "frequency" AS ENUM ('weekly', 'biweekly', 'monthly', 'yearly');

-- CreateEnum
CREATE TYPE "debt_type" AS ENUM ('personal_loan', 'credit_card', 'bank_loan', 'borrowed', 'installments', 'other');

-- CreateEnum
CREATE TYPE "budget_period" AS ENUM ('monthly', 'custom');

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "debt_id" UUID,
ADD COLUMN     "debt_user_id" UUID,
ADD COLUMN     "occurrence_on" DATE,
ADD COLUMN     "recurring_id" UUID,
ADD COLUMN     "recurring_user_id" UUID;

-- CreateTable
CREATE TABLE "recurring_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "kind" "category_kind" NOT NULL,
    "description" VARCHAR(120) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "account_id" UUID NOT NULL,
    "category_user_id" UUID,
    "category_id" UUID,
    "frequency" "frequency" NOT NULL,
    "start_on" DATE NOT NULL,
    "next_due_on" DATE NOT NULL,
    "paused_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "recurring_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "type" "debt_type" NOT NULL,
    "original_amount" DECIMAL(14,2) NOT NULL,
    "opening_balance" DECIMAL(14,2) NOT NULL,
    "opened_on" DATE NOT NULL,
    "interest_rate" DECIMAL(6,3),
    "payment_frequency" "frequency",
    "due_on" DATE,
    "minimum_payment" DECIMAL(14,2),
    "notes" VARCHAR(500),
    "closed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "debts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debt_adjustments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "debt_id" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "occurred_on" DATE NOT NULL,
    "note" VARCHAR(120),
    "client_ref" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "debt_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "savings_goals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "icon" VARCHAR(16),
    "target_amount" DECIMAL(14,2) NOT NULL,
    "target_on" DATE,
    "account_user_id" UUID,
    "account_id" UUID,
    "description" VARCHAR(200),
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "savings_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goal_contributions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "goal_id" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "occurred_on" DATE NOT NULL,
    "note" VARCHAR(120),
    "client_ref" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_contributions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budgets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "period" "budget_period" NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE,
    "total_limit" DECIMAL(14,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "budgets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_lines" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "budget_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "budget_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "recurring_templates_user_id_next_due_on_idx" ON "recurring_templates"("user_id", "next_due_on");

-- CreateIndex
CREATE UNIQUE INDEX "recurring_templates_user_id_id_key" ON "recurring_templates"("user_id", "id");

-- CreateIndex
CREATE INDEX "debts_user_id_idx" ON "debts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "debts_user_id_id_key" ON "debts"("user_id", "id");

-- CreateIndex
CREATE INDEX "debt_adjustments_user_id_debt_id_idx" ON "debt_adjustments"("user_id", "debt_id");

-- CreateIndex
CREATE UNIQUE INDEX "debt_adjustments_user_id_client_ref_key" ON "debt_adjustments"("user_id", "client_ref");

-- CreateIndex
CREATE INDEX "savings_goals_user_id_idx" ON "savings_goals"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "savings_goals_user_id_id_key" ON "savings_goals"("user_id", "id");

-- CreateIndex
CREATE INDEX "goal_contributions_user_id_goal_id_idx" ON "goal_contributions"("user_id", "goal_id");

-- CreateIndex
CREATE INDEX "goal_contributions_user_id_occurred_on_idx" ON "goal_contributions"("user_id", "occurred_on");

-- CreateIndex
CREATE UNIQUE INDEX "goal_contributions_user_id_client_ref_key" ON "goal_contributions"("user_id", "client_ref");

-- CreateIndex
CREATE INDEX "budgets_user_id_starts_on_idx" ON "budgets"("user_id", "starts_on");

-- CreateIndex
CREATE UNIQUE INDEX "budgets_user_id_id_key" ON "budgets"("user_id", "id");

-- CreateIndex
CREATE INDEX "budget_lines_user_id_category_id_idx" ON "budget_lines"("user_id", "category_id");

-- CreateIndex
CREATE UNIQUE INDEX "budget_lines_budget_id_category_id_key" ON "budget_lines"("budget_id", "category_id");

-- CreateIndex
CREATE INDEX "transactions_user_id_debt_id_idx" ON "transactions"("user_id", "debt_id");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_recurring_id_occurrence_on_key" ON "transactions"("recurring_id", "occurrence_on");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_debt_user_id_debt_id_fkey" FOREIGN KEY ("debt_user_id", "debt_id") REFERENCES "debts"("user_id", "id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_recurring_user_id_recurring_id_fkey" FOREIGN KEY ("recurring_user_id", "recurring_id") REFERENCES "recurring_templates"("user_id", "id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_templates" ADD CONSTRAINT "recurring_templates_user_id_account_id_fkey" FOREIGN KEY ("user_id", "account_id") REFERENCES "accounts"("user_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_templates" ADD CONSTRAINT "recurring_templates_category_user_id_category_id_fkey" FOREIGN KEY ("category_user_id", "category_id") REFERENCES "categories"("user_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_adjustments" ADD CONSTRAINT "debt_adjustments_user_id_debt_id_fkey" FOREIGN KEY ("user_id", "debt_id") REFERENCES "debts"("user_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_account_user_id_account_id_fkey" FOREIGN KEY ("account_user_id", "account_id") REFERENCES "accounts"("user_id", "id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_contributions" ADD CONSTRAINT "goal_contributions_user_id_goal_id_fkey" FOREIGN KEY ("user_id", "goal_id") REFERENCES "savings_goals"("user_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_lines" ADD CONSTRAINT "budget_lines_user_id_budget_id_fkey" FOREIGN KEY ("user_id", "budget_id") REFERENCES "budgets"("user_id", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_lines" ADD CONSTRAINT "budget_lines_user_id_category_id_fkey" FOREIGN KEY ("user_id", "category_id") REFERENCES "categories"("user_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;



-- ════════════════════════════════════════════════════════════════════════════
-- Escrito a mano: reglas que Prisma no sabe expresar en schema.prisma.
-- ════════════════════════════════════════════════════════════════════════════

-- ── Transacciones: enlaces a deudas y recurrentes ───────────────────────────

ALTER TABLE "transactions"
  -- Solo un GASTO puede ser el pago de una deuda.
  ADD CONSTRAINT "transactions_debt_only_on_expenses" CHECK ("debt_id" IS NULL OR "kind" = 'expense'),
  -- Columnas espejo (mismo truco de la Fase 1): o vacías, o EXACTAMENTE user_id.
  ADD CONSTRAINT "transactions_debt_same_user" CHECK (
    ("debt_id" IS NULL AND "debt_user_id" IS NULL)
    OR ("debt_id" IS NOT NULL AND "debt_user_id" = "user_id")
  ),
  ADD CONSTRAINT "transactions_recurring_same_user" CHECK (
    ("recurring_id" IS NULL AND "recurring_user_id" IS NULL)
    OR ("recurring_id" IS NOT NULL AND "recurring_user_id" = "user_id")
  ),
  -- Lo que nace de una plantilla dice qué ocurrencia cubre (y las transferencias no nacen de una).
  ADD CONSTRAINT "transactions_recurring_has_occurrence" CHECK ("recurring_id" IS NULL OR "occurrence_on" IS NOT NULL),
  ADD CONSTRAINT "transactions_recurring_not_transfer" CHECK ("recurring_id" IS NULL OR "kind" <> 'transfer');

-- ── Recurrentes ─────────────────────────────────────────────────────────────

ALTER TABLE "recurring_templates"
  ADD CONSTRAINT "recurring_templates_amount_positive" CHECK ("amount" > 0),
  ADD CONSTRAINT "recurring_templates_description_not_blank" CHECK (btrim("description") <> ''),
  ADD CONSTRAINT "recurring_templates_next_after_start" CHECK ("next_due_on" >= "start_on"),
  ADD CONSTRAINT "recurring_templates_category_same_user" CHECK (
    ("category_id" IS NULL AND "category_user_id" IS NULL)
    OR ("category_id" IS NOT NULL AND "category_user_id" = "user_id")
  );

-- ── Deudas ──────────────────────────────────────────────────────────────────

ALTER TABLE "debts"
  ADD CONSTRAINT "debts_name_not_blank" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "debts_original_positive" CHECK ("original_amount" > 0),
  ADD CONSTRAINT "debts_opening_not_negative" CHECK ("opening_balance" >= 0),
  ADD CONSTRAINT "debts_interest_range" CHECK ("interest_rate" IS NULL OR ("interest_rate" >= 0 AND "interest_rate" <= 1000)),
  ADD CONSTRAINT "debts_minimum_positive" CHECK ("minimum_payment" IS NULL OR "minimum_payment" > 0);

ALTER TABLE "debt_adjustments"
  ADD CONSTRAINT "debt_adjustments_amount_positive" CHECK ("amount" > 0);

-- ── Metas de ahorro ─────────────────────────────────────────────────────────

ALTER TABLE "savings_goals"
  ADD CONSTRAINT "savings_goals_name_not_blank" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "savings_goals_target_positive" CHECK ("target_amount" > 0),
  ADD CONSTRAINT "savings_goals_account_same_user" CHECK (
    ("account_id" IS NULL AND "account_user_id" IS NULL)
    OR ("account_id" IS NOT NULL AND "account_user_id" = "user_id")
  );

-- Un aporte suma, un retiro resta; un movimiento de cero no significa nada.
ALTER TABLE "goal_contributions"
  ADD CONSTRAINT "goal_contributions_amount_not_zero" CHECK ("amount" <> 0);

-- ── Presupuestos ────────────────────────────────────────────────────────────

ALTER TABLE "budgets"
  ADD CONSTRAINT "budgets_name_not_blank" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "budgets_total_positive" CHECK ("total_limit" IS NULL OR "total_limit" > 0),
  ADD CONSTRAINT "budgets_ends_after_start" CHECK ("ends_on" IS NULL OR "ends_on" >= "starts_on"),
  -- Por período: siempre con fin.
  ADD CONSTRAINT "budgets_custom_has_end" CHECK ("period" <> 'custom' OR "ends_on" IS NOT NULL),
  -- Mensual: empieza el día 1 y, si termina, termina el último día de un mes.
  ADD CONSTRAINT "budgets_monthly_whole_months" CHECK (
    "period" <> 'monthly' OR (
      EXTRACT(DAY FROM "starts_on") = 1
      AND ("ends_on" IS NULL OR "ends_on" = (date_trunc('month', "ends_on") + interval '1 month - 1 day')::date)
    )
  );

ALTER TABLE "budget_lines"
  ADD CONSTRAINT "budget_lines_amount_positive" CHECK ("amount" > 0);

-- ── Seguridad por filas (igual que la Fase 1: activada y sin políticas) ─────

ALTER TABLE "recurring_templates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "debts"               ENABLE ROW LEVEL SECURITY;
ALTER TABLE "debt_adjustments"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "savings_goals"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "goal_contributions"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "budgets"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "budget_lines"        ENABLE ROW LEVEL SECURITY;
