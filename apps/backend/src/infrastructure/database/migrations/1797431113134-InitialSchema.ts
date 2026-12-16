import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1797431113134 implements MigrationInterface {
    name = 'InitialSchema1797431113134'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."role" AS ENUM('CUSTOMER', 'TECHNICIAN', 'SUPERVISOR', 'ADMINISTRATOR')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "user_name" character varying(50) NOT NULL, "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "phone" character varying(30), "role" "public"."role" array NOT NULL, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_users_user_name_active" ON "users" ("user_name") WHERE is_active = true`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_users_email_active" ON "users" ("email") WHERE is_active = true`);
        await queryRunner.query(`CREATE TYPE "public"."provider" AS ENUM('MERCADO_PAGO')`);
        await queryRunner.query(`CREATE TYPE "public"."status_provider_accounts" AS ENUM('DISCONNECTED', 'NEEDS_REAUTH', 'ACTIVE')`);
        await queryRunner.query(`CREATE TABLE "provider_accounts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "provider" "public"."provider" NOT NULL, "external_provider_account_id" character varying(100) NOT NULL, "status" "public"."status_provider_accounts" NOT NULL, "access_token" text, "refresh_token" text, "expires_at" TIMESTAMP WITH TIME ZONE, "technician_id" uuid NOT NULL, CONSTRAINT "PK_30803043b7efd4483786901ddc0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_provider_accounts_external" ON "provider_accounts" ("provider", "external_provider_account_id") `);
        await queryRunner.query(`CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "name" character varying(100) NOT NULL, "description" text, CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_categories_active_name" ON "categories" ("name") WHERE deleted_at IS NULL`);
        await queryRunner.query(`CREATE TYPE "public"."status_certifications" AS ENUM('REJECTED', 'PENDING', 'APPROVED')`);
        await queryRunner.query(`CREATE TABLE "certifications" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "reviewed_at" TIMESTAMP WITH TIME ZONE, "review_notes" text, "issuer" character varying(150) NOT NULL, "external_id" character varying(100), "external_url" character varying(500), "name" character varying(150) NOT NULL, "description" text, "status" "public"."status_certifications" NOT NULL, "start_date" date NOT NULL, "end_date" date, "attachments" text array, "technician_id" uuid NOT NULL, "reviewed_by" uuid, CONSTRAINT "PK_fd763d412e4a1fb1b6dadd6e72b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."status_order" AS ENUM('SEARCHING', 'PENDING', 'IN_PROGRESS', 'WORKING', 'CANCELED', 'READY_TO_PAY', 'COMPLETED')`);
        await queryRunner.query(`CREATE TABLE "orders" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "title" character varying(50) NOT NULL, "description" text NOT NULL, "status" "public"."status_order" NOT NULL, "images" text array, "completed_at" TIMESTAMP WITH TIME ZONE, "canceled_at" TIMESTAMP WITH TIME ZONE, "customer_id" uuid NOT NULL, "technician_id" uuid, "category_id" uuid NOT NULL, CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."status_offers" AS ENUM('PENDING', 'ACCEPTED', 'DISCARDED', 'CANCELED', 'REVOKED')`);
        await queryRunner.query(`CREATE TABLE "offers" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "description" text, "price" numeric(12,2) NOT NULL, "status" "public"."status_offers" NOT NULL, "rating" smallint, "review" text, "canceled_at" TIMESTAMP WITH TIME ZONE, "technician_id" uuid NOT NULL, "order_id" uuid NOT NULL, CONSTRAINT "ck_offers_rating_range" CHECK ("rating" >= 1 AND "rating" <= 5), CONSTRAINT "PK_4c88e956195bba85977da21b8f4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."status_payments" AS ENUM('REJECTED', 'PENDING', 'ACCREDITED')`);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "provider" "public"."provider" NOT NULL, "operation_id" character varying(100) NOT NULL, "platform_fee" numeric(5,2) NOT NULL, "provider_fee" numeric(5,2) NOT NULL, "status" "public"."status_payments" NOT NULL, "amount" numeric(12,2) NOT NULL, "order_id" uuid, CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_payments_operation" ON "payments" ("provider", "operation_id") `);
        await queryRunner.query(`CREATE TABLE "history_provider_accounts" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "old_data" jsonb, "new_data" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "provider_account_id" uuid NOT NULL, CONSTRAINT "PK_9a1a5c6340620c5911ab0fbd80e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "history_certifications" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "old_data" jsonb, "new_data" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "certification_id" uuid NOT NULL, CONSTRAINT "PK_2405ce70ba63b2988f25f73c90e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "history_categories" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "old_data" jsonb, "new_data" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "category_id" uuid NOT NULL, CONSTRAINT "PK_fb65ef1797a89e04eabdf91beda" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "history_orders" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "old_data" jsonb, "new_data" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "order_id" uuid NOT NULL, CONSTRAINT "PK_56434e76b339303e2e8b7932f4c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "history_offers" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "old_data" jsonb, "new_data" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "offer_id" uuid NOT NULL, CONSTRAINT "PK_17e2d63780ed3546c38babbe81c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "history_payments" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "old_data" jsonb, "new_data" jsonb NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "payment_id" uuid NOT NULL, CONSTRAINT "PK_09a3927681adfef22cbfa6e9154" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "certifications_categories" ("certification_id" uuid NOT NULL, "category_id" uuid NOT NULL, CONSTRAINT "PK_713c85818a3b1e13fb48faaa4c6" PRIMARY KEY ("certification_id", "category_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_4f55fd291d755f5faacd1095f2" ON "certifications_categories" ("certification_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_5cab8e999016c6c5d58cddac80" ON "certifications_categories" ("category_id") `);
        await queryRunner.query(`ALTER TABLE "provider_accounts" ADD CONSTRAINT "FK_09c51b7f05e2c4289a7eb136bad" FOREIGN KEY ("technician_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "certifications" ADD CONSTRAINT "FK_3d42442d13140eee73727e899f0" FOREIGN KEY ("technician_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "certifications" ADD CONSTRAINT "FK_de4175a987673891fd11db08072" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_772d0ce0473ac2ccfa26060dbe9" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_b7e583d6a31942d7b55458e4b27" FOREIGN KEY ("technician_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "orders" ADD CONSTRAINT "FK_37c2e3e825c219a7c4f3e3be04b" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "offers" ADD CONSTRAINT "FK_58fcad8aa9503da4534416ebd7d" FOREIGN KEY ("technician_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "offers" ADD CONSTRAINT "FK_4e8903a1e1291f81ee5a92f0522" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_b2f7b823a21562eeca20e72b006" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_provider_accounts" ADD CONSTRAINT "FK_9f75850279c4ae08f60d19accab" FOREIGN KEY ("provider_account_id") REFERENCES "provider_accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_certifications" ADD CONSTRAINT "FK_2fd58c15c9ce170bf73b42ac1d3" FOREIGN KEY ("certification_id") REFERENCES "certifications"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_categories" ADD CONSTRAINT "FK_65f8b38b9f8242d52736833aa4c" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_orders" ADD CONSTRAINT "FK_c198e5d47f8506861cf9510f99f" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_offers" ADD CONSTRAINT "FK_cda81cfbfe2e52db2592778c18b" FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_payments" ADD CONSTRAINT "FK_fcb1abebf6054d9646230d5cd28" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "certifications_categories" ADD CONSTRAINT "FK_4f55fd291d755f5faacd1095f21" FOREIGN KEY ("certification_id") REFERENCES "certifications"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "certifications_categories" ADD CONSTRAINT "FK_5cab8e999016c6c5d58cddac804" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "certifications_categories" DROP CONSTRAINT "FK_5cab8e999016c6c5d58cddac804"`);
        await queryRunner.query(`ALTER TABLE "certifications_categories" DROP CONSTRAINT "FK_4f55fd291d755f5faacd1095f21"`);
        await queryRunner.query(`ALTER TABLE "history_payments" DROP CONSTRAINT "FK_fcb1abebf6054d9646230d5cd28"`);
        await queryRunner.query(`ALTER TABLE "history_offers" DROP CONSTRAINT "FK_cda81cfbfe2e52db2592778c18b"`);
        await queryRunner.query(`ALTER TABLE "history_orders" DROP CONSTRAINT "FK_c198e5d47f8506861cf9510f99f"`);
        await queryRunner.query(`ALTER TABLE "history_categories" DROP CONSTRAINT "FK_65f8b38b9f8242d52736833aa4c"`);
        await queryRunner.query(`ALTER TABLE "history_certifications" DROP CONSTRAINT "FK_2fd58c15c9ce170bf73b42ac1d3"`);
        await queryRunner.query(`ALTER TABLE "history_provider_accounts" DROP CONSTRAINT "FK_9f75850279c4ae08f60d19accab"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_b2f7b823a21562eeca20e72b006"`);
        await queryRunner.query(`ALTER TABLE "offers" DROP CONSTRAINT "FK_4e8903a1e1291f81ee5a92f0522"`);
        await queryRunner.query(`ALTER TABLE "offers" DROP CONSTRAINT "FK_58fcad8aa9503da4534416ebd7d"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_37c2e3e825c219a7c4f3e3be04b"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_b7e583d6a31942d7b55458e4b27"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_772d0ce0473ac2ccfa26060dbe9"`);
        await queryRunner.query(`ALTER TABLE "certifications" DROP CONSTRAINT "FK_de4175a987673891fd11db08072"`);
        await queryRunner.query(`ALTER TABLE "certifications" DROP CONSTRAINT "FK_3d42442d13140eee73727e899f0"`);
        await queryRunner.query(`ALTER TABLE "provider_accounts" DROP CONSTRAINT "FK_09c51b7f05e2c4289a7eb136bad"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5cab8e999016c6c5d58cddac80"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4f55fd291d755f5faacd1095f2"`);
        await queryRunner.query(`DROP TABLE "certifications_categories"`);
        await queryRunner.query(`DROP TABLE "history_payments"`);
        await queryRunner.query(`DROP TABLE "history_offers"`);
        await queryRunner.query(`DROP TABLE "history_orders"`);
        await queryRunner.query(`DROP TABLE "history_categories"`);
        await queryRunner.query(`DROP TABLE "history_certifications"`);
        await queryRunner.query(`DROP TABLE "history_provider_accounts"`);
        await queryRunner.query(`DROP INDEX "public"."uq_payments_operation"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."status_payments"`);
        await queryRunner.query(`DROP TABLE "offers"`);
        await queryRunner.query(`DROP TYPE "public"."status_offers"`);
        await queryRunner.query(`DROP TABLE "orders"`);
        await queryRunner.query(`DROP TYPE "public"."status_order"`);
        await queryRunner.query(`DROP TABLE "certifications"`);
        await queryRunner.query(`DROP TYPE "public"."status_certifications"`);
        await queryRunner.query(`DROP INDEX "public"."uq_categories_active_name"`);
        await queryRunner.query(`DROP TABLE "categories"`);
        await queryRunner.query(`DROP INDEX "public"."uq_provider_accounts_external"`);
        await queryRunner.query(`DROP TABLE "provider_accounts"`);
        await queryRunner.query(`DROP TYPE "public"."status_provider_accounts"`);
        await queryRunner.query(`DROP TYPE "public"."provider"`);
        await queryRunner.query(`DROP INDEX "public"."uq_users_email_active"`);
        await queryRunner.query(`DROP INDEX "public"."uq_users_user_name_active"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."role"`);
    }

}
