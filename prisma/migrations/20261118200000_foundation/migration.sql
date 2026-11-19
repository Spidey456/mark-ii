
-- CreateEnum
CREATE TYPE "account_type" AS ENUM ('cash', 'bank', 'savings', 'wallet', 'other');

-- CreateEnum
CREATE TYPE "category_kind" AS ENUM ('income', 'expense');

-- CreateEnum
CREATE TYPE "transaction_kind" AS ENUM ('income', 'expense', 'transfer');

-- CreateTable
CREATE TABLE "profiles" (
    "user_id" UUID NOT NULL,
    "display_name" VARCHAR(60),
    "currency" CHAR(3) NOT NULL,
    "timezone" VARCHAR(64) NOT NULL,
    "onboarded_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "type" "account_type" NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "initial_balance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "opened_on" DATE NOT NULL,
    "description" VARCHAR(200),
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "kind" "category_kind" NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "icon" VARCHAR(16),
    "color" VARCHAR(16),
    "archived_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "kind" "transaction_kind" NOT NULL,
    "occurred_on" DATE NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "account_id" UUID NOT NULL,
    "to_account_user_id" UUID,
    "to_account_id" UUID,
    "category_user_id" UUID,
    "category_id" UUID,
    "description" VARCHAR(120),
    "note" VARCHAR(500),
    "client_ref" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_user_id_id_key" ON "accounts"("user_id", "id");

-- CreateIndex
CREATE INDEX "categories_user_id_kind_idx" ON "categories"("user_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "categories_user_id_id_key" ON "categories"("user_id", "id");

-- CreateIndex
CREATE INDEX "transactions_user_id_occurred_on_idx" ON "transactions"("user_id", "occurred_on");

-- CreateIndex
CREATE INDEX "transactions_user_id_account_id_occurred_on_idx" ON "transactions"("user_id", "account_id", "occurred_on");

-- CreateIndex
CREATE INDEX "transactions_user_id_category_id_idx" ON "transactions"("user_id", "category_id");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_user_id_client_ref_key" ON "transactions"("user_id", "client_ref");

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_account_id_fkey" FOREIGN KEY ("user_id", "account_id") REFERENCES "accounts"("user_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_to_account_user_id_to_account_id_fkey" FOREIGN KEY ("to_account_user_id", "to_account_id") REFERENCES "accounts"("user_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_category_user_id_category_id_fkey" FOREIGN KEY ("category_user_id", "category_id") REFERENCES "categories"("user_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ════════════════════════════════════════════════════════════════════════════
-- Escrito a mano: reglas que Prisma no sabe expresar en schema.prisma.
-- ════════════════════════════════════════════════════════════════════════════

-- ── Restricciones CHECK: la última red de seguridad ─────────────────────────

ALTER TABLE "profiles"
  ADD CONSTRAINT "profiles_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$'),
  ADD CONSTRAINT "profiles_timezone_not_blank" CHECK (btrim("timezone") <> ''),
  ADD CONSTRAINT "profiles_display_name_not_blank" CHECK ("display_name" IS NULL OR btrim("display_name") <> '');

ALTER TABLE "accounts"
  ADD CONSTRAINT "accounts_name_not_blank" CHECK (btrim("name") <> ''),
  ADD CONSTRAINT "accounts_currency_iso" CHECK ("currency" ~ '^[A-Z]{3}$');

ALTER TABLE "categories"
  ADD CONSTRAINT "categories_name_not_blank" CHECK (btrim("name") <> '');

ALTER TABLE "transactions"
  ADD CONSTRAINT "transactions_amount_positive" CHECK ("amount" > 0),
  -- Una transferencia SIEMPRE tiene cuenta destino, y solo las transferencias la tienen.
  ADD CONSTRAINT "transactions_transfer_has_destination" CHECK (("kind" = 'transfer') = ("to_account_id" IS NOT NULL)),
  ADD CONSTRAINT "transactions_transfer_not_to_itself" CHECK ("to_account_id" IS NULL OR "to_account_id" <> "account_id"),
  -- Las transferencias no tienen categoría: no son ni ingreso ni gasto.
  ADD CONSTRAINT "transactions_transfer_without_category" CHECK ("kind" <> 'transfer' OR "category_id" IS NULL),
  -- Columnas espejo: o están las dos vacías, o la de usuario es EXACTAMENTE user_id.
  -- Así la clave foránea compuesta impide apuntar a la cuenta o categoría de otro usuario.
  ADD CONSTRAINT "transactions_to_account_same_user" CHECK (
    ("to_account_id" IS NULL AND "to_account_user_id" IS NULL)
    OR ("to_account_id" IS NOT NULL AND "to_account_user_id" = "user_id")
  ),
  ADD CONSTRAINT "transactions_category_same_user" CHECK (
    ("category_id" IS NULL AND "category_user_id" IS NULL)
    OR ("category_id" IS NOT NULL AND "category_user_id" = "user_id")
  );

-- ── Seguridad por filas ─────────────────────────────────────────────────────
-- Activado y SIN políticas: la API pública de Supabase (clave publishable) no puede leer
-- ni escribir ninguna tabla. La app entra con el usuario dueño de la base y aísla a cada
-- usuario en sus servicios (filtro por user_id + claves foráneas compuestas).

ALTER TABLE "profiles"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "accounts"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "categories"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "transactions" ENABLE ROW LEVEL SECURITY;
