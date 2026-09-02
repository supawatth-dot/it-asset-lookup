-- Generated from prisma/migrations/20260902064441_init/migration.sql — do not edit by hand.
-- Regenerate with: npm run db:sql

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('it_admin', 'hr', 'finance', 'manager', 'employee');

-- CreateEnum
CREATE TYPE "EmploymentStatus" AS ENUM ('active', 'transferred', 'resigned');

-- CreateEnum
CREATE TYPE "AssetStatus" AS ENUM ('available', 'assigned', 'repair', 'lost', 'disposed', 'reserved');

-- CreateEnum
CREATE TYPE "ConditionGrade" AS ENUM ('new', 'good', 'fair', 'damaged');

-- CreateEnum
CREATE TYPE "AssignmentReason" AS ENUM ('onboarding', 'replacement', 'transfer', 'temporary', 'loan');

-- CreateEnum
CREATE TYPE "AssetEventType" AS ENUM ('imported', 'received_stock', 'assigned', 'returned', 'transferred', 'repair_started', 'repair_completed', 'lost', 'disposed', 'edited');

-- CreateEnum
CREATE TYPE "RepairStatus" AS ENUM ('reported', 'sent_to_vendor', 'in_progress', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "HrRequestType" AS ENUM ('onboarding', 'transfer', 'offboarding');

-- CreateEnum
CREATE TYPE "HrRequestStatus" AS ENUM ('draft', 'submitted', 'in_progress', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "ReturnProgress" AS ENUM ('pending_it_return', 'partially_returned', 'returned_complete', 'exception');

-- CreateEnum
CREATE TYPE "ChecklistItemStatus" AS ENUM ('pending', 'returned', 'lost', 'damaged', 'waived');

-- CreateTable
CREATE TABLE "app_users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'employee',
    "employee_id" UUID,
    "supabase_user_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" UUID NOT NULL,
    "employee_code" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT,
    "department" TEXT,
    "cost_center" TEXT,
    "manager_name" TEXT,
    "employment_status" "EmploymentStatus" NOT NULL DEFAULT 'active',
    "start_date" DATE,
    "last_working_date" DATE,
    "job_title" TEXT,
    "location" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assets" (
    "id" UUID NOT NULL,
    "asset_tag" TEXT NOT NULL,
    "serial_number" TEXT,
    "category" TEXT NOT NULL,
    "subcategory" TEXT,
    "brand" TEXT,
    "model" TEXT,
    "specification" TEXT,
    "purchase_date" DATE,
    "purchase_price" DECIMAL(14,2),
    "currency" TEXT NOT NULL DEFAULT 'THB',
    "warranty_expiry_date" DATE,
    "supplier" TEXT,
    "finance_asset_number" TEXT,
    "current_status" "AssetStatus" NOT NULL DEFAULT 'available',
    "condition_grade" "ConditionGrade" NOT NULL DEFAULT 'good',
    "current_employee_id" UUID,
    "current_department" TEXT,
    "current_cost_center" TEXT,
    "topdesk_id" TEXT,
    "notes" TEXT,
    "imported_at" TIMESTAMP(3),
    "import_batch_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_assignments" (
    "id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "returned_at" TIMESTAMP(3),
    "assignment_reason" "AssignmentReason" NOT NULL DEFAULT 'onboarding',
    "handover_condition" "ConditionGrade",
    "return_condition" "ConditionGrade",
    "accessories_given" JSONB,
    "accessories_returned" JSONB,
    "signed_by_employee_at" TIMESTAMP(3),
    "signed_by_it_at" TIMESTAMP(3),
    "received_by_it_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "asset_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_events" (
    "id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "event_type" "AssetEventType" NOT NULL,
    "event_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "previous_value" JSONB,
    "new_value" JSONB,
    "performed_by" TEXT,
    "remarks" TEXT,

    CONSTRAINT "asset_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repairs" (
    "id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "ticket_reference" TEXT,
    "vendor" TEXT,
    "issue_description" TEXT,
    "repair_status" "RepairStatus" NOT NULL DEFAULT 'reported',
    "sent_date" DATE,
    "returned_date" DATE,
    "repair_cost" DECIMAL(14,2),
    "repair_notes" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repairs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_batches" (
    "id" UUID NOT NULL,
    "source_file_name" TEXT NOT NULL,
    "source_sheet" TEXT,
    "imported_by" TEXT,
    "imported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "successful_rows" INTEGER NOT NULL DEFAULT 0,
    "failed_rows" INTEGER NOT NULL DEFAULT 0,
    "created_rows" INTEGER NOT NULL DEFAULT 0,
    "updated_rows" INTEGER NOT NULL DEFAULT 0,
    "mapping_config" JSONB,
    "error_report" JSONB,

    CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_kits" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "job_title" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "asset_kits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_kit_items" (
    "id" UUID NOT NULL,
    "kit_id" UUID NOT NULL,
    "category" TEXT NOT NULL,
    "subcategory" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,

    CONSTRAINT "asset_kit_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_requests" (
    "id" UUID NOT NULL,
    "request_type" "HrRequestType" NOT NULL,
    "employee_id" UUID NOT NULL,
    "status" "HrRequestStatus" NOT NULL DEFAULT 'submitted',
    "effective_date" DATE,
    "last_working_date" DATE,
    "from_department" TEXT,
    "to_department" TEXT,
    "from_cost_center" TEXT,
    "to_cost_center" TEXT,
    "asset_kit_id" UUID,
    "return_progress" "ReturnProgress",
    "notes" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hr_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hr_checklist_items" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "asset_id" UUID,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "status" "ChecklistItemStatus" NOT NULL DEFAULT 'pending',
    "resolved_at" TIMESTAMP(3),
    "remarks" TEXT,

    CONSTRAINT "hr_checklist_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_users_email_key" ON "app_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "app_users_supabase_user_id_key" ON "app_users"("supabase_user_id");

-- CreateIndex
CREATE INDEX "app_users_role_idx" ON "app_users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "employees_employee_code_key" ON "employees"("employee_code");

-- CreateIndex
CREATE UNIQUE INDEX "employees_email_key" ON "employees"("email");

-- CreateIndex
CREATE INDEX "employees_department_idx" ON "employees"("department");

-- CreateIndex
CREATE INDEX "employees_cost_center_idx" ON "employees"("cost_center");

-- CreateIndex
CREATE INDEX "employees_employment_status_idx" ON "employees"("employment_status");

-- CreateIndex
CREATE UNIQUE INDEX "assets_asset_tag_key" ON "assets"("asset_tag");

-- CreateIndex
CREATE UNIQUE INDEX "assets_topdesk_id_key" ON "assets"("topdesk_id");

-- CreateIndex
CREATE INDEX "assets_serial_number_idx" ON "assets"("serial_number");

-- CreateIndex
CREATE INDEX "assets_category_idx" ON "assets"("category");

-- CreateIndex
CREATE INDEX "assets_current_status_idx" ON "assets"("current_status");

-- CreateIndex
CREATE INDEX "assets_current_employee_id_idx" ON "assets"("current_employee_id");

-- CreateIndex
CREATE INDEX "assets_current_cost_center_idx" ON "assets"("current_cost_center");

-- CreateIndex
CREATE INDEX "assets_warranty_expiry_date_idx" ON "assets"("warranty_expiry_date");

-- CreateIndex
CREATE INDEX "asset_assignments_asset_id_idx" ON "asset_assignments"("asset_id");

-- CreateIndex
CREATE INDEX "asset_assignments_employee_id_idx" ON "asset_assignments"("employee_id");

-- CreateIndex
CREATE INDEX "asset_assignments_returned_at_idx" ON "asset_assignments"("returned_at");

-- CreateIndex
CREATE INDEX "asset_events_asset_id_event_at_idx" ON "asset_events"("asset_id", "event_at");

-- CreateIndex
CREATE INDEX "asset_events_event_type_idx" ON "asset_events"("event_type");

-- CreateIndex
CREATE INDEX "repairs_asset_id_idx" ON "repairs"("asset_id");

-- CreateIndex
CREATE INDEX "repairs_repair_status_idx" ON "repairs"("repair_status");

-- CreateIndex
CREATE UNIQUE INDEX "asset_kits_name_key" ON "asset_kits"("name");

-- CreateIndex
CREATE INDEX "asset_kit_items_kit_id_idx" ON "asset_kit_items"("kit_id");

-- CreateIndex
CREATE INDEX "hr_requests_request_type_status_idx" ON "hr_requests"("request_type", "status");

-- CreateIndex
CREATE INDEX "hr_requests_employee_id_idx" ON "hr_requests"("employee_id");

-- CreateIndex
CREATE INDEX "hr_checklist_items_request_id_idx" ON "hr_checklist_items"("request_id");

-- AddForeignKey
ALTER TABLE "app_users" ADD CONSTRAINT "app_users_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_current_employee_id_fkey" FOREIGN KEY ("current_employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_assignments" ADD CONSTRAINT "asset_assignments_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_assignments" ADD CONSTRAINT "asset_assignments_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_events" ADD CONSTRAINT "asset_events_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repairs" ADD CONSTRAINT "repairs_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "asset_kit_items" ADD CONSTRAINT "asset_kit_items_kit_id_fkey" FOREIGN KEY ("kit_id") REFERENCES "asset_kits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_requests" ADD CONSTRAINT "hr_requests_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_requests" ADD CONSTRAINT "hr_requests_asset_kit_id_fkey" FOREIGN KEY ("asset_kit_id") REFERENCES "asset_kits"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_checklist_items" ADD CONSTRAINT "hr_checklist_items_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "hr_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hr_checklist_items" ADD CONSTRAINT "hr_checklist_items_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
