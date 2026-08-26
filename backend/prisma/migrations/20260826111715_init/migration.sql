-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assembly_lines" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "product_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assembly_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workstations" (
    "id" SERIAL NOT NULL,
    "short_name" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pc_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workstations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assembly_line_workstations" (
    "assembly_line_id" INTEGER NOT NULL,
    "workstation_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assembly_line_workstations_pkey" PRIMARY KEY ("assembly_line_id","workstation_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "products_name_key" ON "products"("name");

-- CreateIndex
CREATE INDEX "assembly_lines_product_id_idx" ON "assembly_lines"("product_id");

-- CreateIndex
CREATE INDEX "assembly_lines_active_idx" ON "assembly_lines"("active");

-- CreateIndex
CREATE UNIQUE INDEX "assembly_lines_product_id_name_key" ON "assembly_lines"("product_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "workstations_short_name_key" ON "workstations"("short_name");

-- CreateIndex
CREATE INDEX "workstations_name_idx" ON "workstations"("name");

-- CreateIndex
CREATE INDEX "assembly_line_workstations_workstation_id_idx" ON "assembly_line_workstations"("workstation_id");

-- CreateIndex
CREATE UNIQUE INDEX "assembly_line_workstations_assembly_line_id_position_key" ON "assembly_line_workstations"("assembly_line_id", "position");

-- AddForeignKey
ALTER TABLE "assembly_lines" ADD CONSTRAINT "assembly_lines_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_line_workstations" ADD CONSTRAINT "assembly_line_workstations_assembly_line_id_fkey" FOREIGN KEY ("assembly_line_id") REFERENCES "assembly_lines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assembly_line_workstations" ADD CONSTRAINT "assembly_line_workstations_workstation_id_fkey" FOREIGN KEY ("workstation_id") REFERENCES "workstations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
