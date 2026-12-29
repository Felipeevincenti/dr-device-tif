import { MigrationInterface, QueryRunner } from 'typeorm';

export class CategoriesCaseInsensitiveUniqueName1797431113138 implements MigrationInterface {
  name = 'CategoriesCaseInsensitiveUniqueName1797431113138';

  async up(queryRunner: QueryRunner): Promise<void> {
    const duplicates: Array<{ has_duplicates: boolean }> = await queryRunner.query(`
      SELECT EXISTS (
        SELECT 1 FROM "categories"
        WHERE "deleted_at" IS NULL
        GROUP BY LOWER("name")
        HAVING COUNT(*) > 1
      ) AS has_duplicates
    `);
    if (duplicates[0]?.has_duplicates) {
      throw new Error('Existing active categories contain case-insensitive duplicate names');
    }

    await queryRunner.query(`DROP INDEX "public"."uq_categories_active_name"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_categories_active_name" ON "categories" (LOWER("name")) WHERE deleted_at IS NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."uq_categories_active_name"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_categories_active_name" ON "categories" ("name") WHERE deleted_at IS NULL`,
    );
  }
}
