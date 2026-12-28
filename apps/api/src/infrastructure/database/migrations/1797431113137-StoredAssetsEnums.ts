import { MigrationInterface, QueryRunner } from 'typeorm';

export class StoredAssetsEnums1797431113137 implements MigrationInterface {
  name = 'StoredAssetsEnums1797431113137';

  async up(queryRunner: QueryRunner): Promise<void> {
    const invalid: Array<{ has_invalid: boolean }> = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM "stored_assets"
        WHERE "resource_type" NOT IN ('image', 'raw')
           OR "purpose" NOT IN ('ORDER', 'CERTIFICATION')
      ) AS has_invalid
    `);
    if (invalid[0]?.has_invalid) {
      throw new Error('Existing stored_assets contain values incompatible with storage enums');
    }

    await queryRunner.query(
      `CREATE TYPE "public"."storage_resource_type" AS ENUM('image', 'raw')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."storage_purpose" AS ENUM('ORDER', 'CERTIFICATION')`,
    );
    await queryRunner.query(
      `ALTER TABLE "stored_assets" DROP CONSTRAINT "ck_stored_assets_purpose"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stored_assets" DROP CONSTRAINT "ck_stored_assets_owner_purpose"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stored_assets" ALTER COLUMN "resource_type" TYPE "public"."storage_resource_type" USING "resource_type"::"public"."storage_resource_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stored_assets" ALTER COLUMN "purpose" TYPE "public"."storage_purpose" USING "purpose"::"public"."storage_purpose"`,
    );
    await queryRunner.query(`
      ALTER TABLE "stored_assets" ADD CONSTRAINT "ck_stored_assets_owner_purpose" CHECK (
        ("order_id" IS NULL OR "purpose" = 'ORDER'::"public"."storage_purpose") AND
        ("certification_id" IS NULL OR "purpose" = 'CERTIFICATION'::"public"."storage_purpose")
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "stored_assets" DROP CONSTRAINT "ck_stored_assets_owner_purpose"`,
    );
    await queryRunner.query(
      `ALTER TABLE "stored_assets" ALTER COLUMN "purpose" TYPE text USING "purpose"::text`,
    );
    await queryRunner.query(
      `ALTER TABLE "stored_assets" ALTER COLUMN "resource_type" TYPE text USING "resource_type"::text`,
    );
    await queryRunner.query(
      `ALTER TABLE "stored_assets" ADD CONSTRAINT "ck_stored_assets_purpose" CHECK ("purpose" IN ('ORDER', 'CERTIFICATION'))`,
    );
    await queryRunner.query(`
      ALTER TABLE "stored_assets" ADD CONSTRAINT "ck_stored_assets_owner_purpose" CHECK (
        ("order_id" IS NULL OR "purpose" = 'ORDER') AND
        ("certification_id" IS NULL OR "purpose" = 'CERTIFICATION')
      )
    `);
    await queryRunner.query(`DROP TYPE "public"."storage_purpose"`);
    await queryRunner.query(`DROP TYPE "public"."storage_resource_type"`);
  }
}
