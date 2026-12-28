import { MigrationInterface, QueryRunner } from 'typeorm';

export class StoredAssets1797431113135 implements MigrationInterface {
  name = 'StoredAssets1797431113135';

  async up(queryRunner: QueryRunner): Promise<void> {
    const legacy: Array<{ has_references: boolean }> = await queryRunner.query(`
      SELECT (
        EXISTS (SELECT 1 FROM "orders" WHERE cardinality("images") > 0) OR
        EXISTS (SELECT 1 FROM "certifications" WHERE cardinality("attachments") > 0)
      ) AS has_references
    `);
    if (legacy[0]?.has_references) {
      throw new Error('Legacy asset references must be migrated before dropping columns');
    }
    await queryRunner.query(`CREATE TABLE "stored_assets" (
      "asset_id" text PRIMARY KEY,
      "public_id" text NOT NULL,
      "resource_type" text NOT NULL,
      "secure_url" text NOT NULL,
      "purpose" text NOT NULL,
      "order_id" uuid NULL REFERENCES "orders"("id"),
      "certification_id" uuid NULL REFERENCES "certifications"("id"),
      CONSTRAINT "ck_stored_assets_purpose" CHECK ("purpose" IN ('ORDER', 'CERTIFICATION')),
      CONSTRAINT "ck_stored_assets_owner" CHECK ("order_id" IS NULL OR "certification_id" IS NULL),
      CONSTRAINT "ck_stored_assets_owner_purpose" CHECK (
        ("order_id" IS NULL OR "purpose" = 'ORDER') AND
        ("certification_id" IS NULL OR "purpose" = 'CERTIFICATION')
      )
    )`);
    await queryRunner.query('CREATE INDEX "idx_stored_assets_order" ON "stored_assets" ("order_id")');
    await queryRunner.query('CREATE INDEX "idx_stored_assets_certification" ON "stored_assets" ("certification_id")');
    await queryRunner.query('ALTER TABLE "orders" DROP COLUMN "images"');
    await queryRunner.query('ALTER TABLE "certifications" DROP COLUMN "attachments"');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    const existing: Array<{ count: string }> = await queryRunner.query('SELECT COUNT(*)::text AS count FROM "stored_assets"');
    if (Number(existing[0]?.count) > 0) {
      throw new Error('Cannot reverse stored assets migration while assets exist');
    }
    await queryRunner.query('ALTER TABLE "certifications" ADD COLUMN "attachments" text array');
    await queryRunner.query('ALTER TABLE "orders" ADD COLUMN "images" text array');
    await queryRunner.query('DROP TABLE "stored_assets"');
  }
}
