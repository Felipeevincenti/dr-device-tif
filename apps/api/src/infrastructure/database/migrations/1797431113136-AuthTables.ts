import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuthTables1797431113136 implements MigrationInterface {
  name = 'AuthTables1797431113136';

  async up(queryRunner: QueryRunner): Promise<void> {
    const existingUsers: Array<{ has_users: boolean }> = await queryRunner.query(
      'SELECT EXISTS (SELECT 1 FROM "users") AS has_users',
    );
    if (existingUsers[0]?.has_users) {
      throw new Error('Existing users must be migrated before moving passwords to auth_accounts');
    }

    await queryRunner.query('ALTER TABLE "users" DROP COLUMN "password"');
    await queryRunner.query(
      'ALTER TABLE "users" ADD COLUMN "email_verified" boolean NOT NULL DEFAULT false',
    );

    await queryRunner.query(`CREATE TABLE "auth_sessions" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "user_id" uuid NOT NULL REFERENCES "users"("id"),
      "token" text NOT NULL UNIQUE,
      "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
      "ip_address" text,
      "user_agent" text,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "pk_auth_sessions" PRIMARY KEY ("id")
    )`);
    await queryRunner.query(
      'CREATE INDEX "idx_auth_sessions_user_id" ON "auth_sessions" ("user_id")',
    );

    await queryRunner.query(`CREATE TABLE "auth_accounts" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "account_id" text NOT NULL,
      "provider_id" text NOT NULL,
      "user_id" uuid NOT NULL REFERENCES "users"("id"),
      "access_token" text,
      "refresh_token" text,
      "id_token" text,
      "access_token_expires_at" TIMESTAMP WITH TIME ZONE,
      "refresh_token_expires_at" TIMESTAMP WITH TIME ZONE,
      "scope" text,
      "password" text,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "pk_auth_accounts" PRIMARY KEY ("id")
    )`);
    await queryRunner.query(
      'CREATE INDEX "idx_auth_accounts_user_id" ON "auth_accounts" ("user_id")',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "uq_auth_accounts_provider_account" ON "auth_accounts" ("provider_id", "account_id")',
    );

    await queryRunner.query(`CREATE TABLE "auth_verifications" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "identifier" text NOT NULL,
      "value" text NOT NULL,
      "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "pk_auth_verifications" PRIMARY KEY ("id")
    )`);
    await queryRunner.query(
      'CREATE INDEX "idx_auth_verifications_identifier" ON "auth_verifications" ("identifier")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const existing: Array<{ has_data: boolean }> = await queryRunner.query(`
      SELECT (
        EXISTS (SELECT 1 FROM "auth_sessions") OR
        EXISTS (SELECT 1 FROM "auth_accounts") OR
        EXISTS (SELECT 1 FROM "auth_verifications") OR
        EXISTS (SELECT 1 FROM "users")
      ) AS has_data
    `);
    if (existing[0]?.has_data) {
      throw new Error('Cannot reverse auth tables migration while user or auth records exist');
    }

    await queryRunner.query('DROP INDEX "public"."idx_auth_verifications_identifier"');
    await queryRunner.query('DROP TABLE "auth_verifications"');
    await queryRunner.query('DROP INDEX "public"."uq_auth_accounts_provider_account"');
    await queryRunner.query('DROP INDEX "public"."idx_auth_accounts_user_id"');
    await queryRunner.query('DROP TABLE "auth_accounts"');
    await queryRunner.query('DROP INDEX "public"."idx_auth_sessions_user_id"');
    await queryRunner.query('DROP TABLE "auth_sessions"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN "email_verified"');
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN "password" character varying(255) NOT NULL');
  }
}
