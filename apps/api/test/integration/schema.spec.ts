import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { DataSource } from 'typeorm';
import { createDataSource } from '../../src/infrastructure/database/data-source';
import { seedDevelopment } from '../../src/infrastructure/database/seed-development';

jest.setTimeout(180_000);

describe('initial database migration', () => {
  let container: StartedPostgreSqlContainer;
  let dataSource: DataSource;
  let appliedMigrations = 0;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine')
      .withDatabase('dr_device_test')
      .start();
    dataSource = createDataSource({
      host: container.getHost(),
      port: container.getPort(),
      user: container.getUsername(),
      password: container.getPassword(),
      name: container.getDatabase(),
    });
    await dataSource.initialize();
    appliedMigrations = (await dataSource.runMigrations()).length;
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) await dataSource.destroy();
    if (container) await container.stop();
  });

  it('creates all tables and enums from an empty database', async () => {
    expect(appliedMigrations).toBe(5);
    const tables: Array<{ tablename: string }> = await dataSource.query(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
    );
    expect(tables.map(({ tablename }) => tablename)).toEqual(
      expect.arrayContaining([
        'users', 'provider_accounts', 'certifications', 'categories',
        'orders', 'offers', 'payments', 'certifications_categories', 'stored_assets',
        'auth_sessions', 'auth_accounts', 'auth_verifications',
        'history_provider_accounts', 'history_certifications',
        'history_categories', 'history_orders', 'history_offers', 'history_payments',
      ]),
    );

    const enumNames: Array<{ typname: string }> = await dataSource.query(
      "SELECT typname FROM pg_type WHERE typtype = 'e' ORDER BY typname",
    );
    expect(enumNames.map(({ typname }) => typname)).toEqual(
      expect.arrayContaining([
        'role', 'status_certifications', 'status_order', 'status_offers',
        'status_payments', 'status_provider_accounts', 'provider',
        'storage_resource_type', 'storage_purpose',
      ]),
    );

    const uuidPrimaryKeys: Array<{ table_name: string }> = await dataSource.query(
      "SELECT c.table_name FROM information_schema.columns c JOIN information_schema.table_constraints tc ON tc.table_name = c.table_name AND tc.constraint_type = 'PRIMARY KEY' JOIN information_schema.key_column_usage kcu ON kcu.constraint_name = tc.constraint_name AND kcu.table_name = c.table_name AND kcu.column_name = c.column_name WHERE c.table_schema = 'public' AND c.column_name = 'id' AND c.data_type = 'uuid'",
    );
    expect(uuidPrimaryKeys).toHaveLength(16);

    const userColumns: Array<{ column_name: string }> = await dataSource.query(
      "SELECT column_name FROM information_schema.columns WHERE table_name = 'users'",
    );
    expect(userColumns.map(({ column_name }) => column_name)).toContain('email_verified');
    expect(userColumns.map(({ column_name }) => column_name)).not.toContain('password');

    const assetColumns: Array<{ column_name: string; data_type: string; udt_name: string }> = await dataSource.query(
      "SELECT column_name, data_type, udt_name FROM information_schema.columns WHERE table_name = 'stored_assets' ORDER BY column_name",
    );
    expect(assetColumns).toEqual(expect.arrayContaining([
      { column_name: 'asset_id', data_type: 'text', udt_name: 'text' },
      { column_name: 'resource_type', data_type: 'USER-DEFINED', udt_name: 'storage_resource_type' },
      { column_name: 'purpose', data_type: 'USER-DEFINED', udt_name: 'storage_purpose' },
      { column_name: 'order_id', data_type: 'uuid', udt_name: 'uuid' },
      { column_name: 'certification_id', data_type: 'uuid', udt_name: 'uuid' },
    ]));
    await expect(
      dataSource.query(
        "INSERT INTO stored_assets (asset_id, public_id, resource_type, secure_url, purpose) VALUES ('bad-1', 'p', 'video', 'https://example.test/v', 'ORDER')",
      ),
    ).rejects.toThrow();
    await expect(
      dataSource.query(
        "INSERT INTO stored_assets (asset_id, public_id, resource_type, secure_url, purpose) VALUES ('bad-2', 'p', 'image', 'https://example.test/i', 'OTHER')",
      ),
    ).rejects.toThrow();
    const legacyColumns: Array<{ table_name: string; column_name: string }> = await dataSource.query(
      "SELECT table_name, column_name FROM information_schema.columns WHERE (table_name = 'orders' AND column_name = 'images') OR (table_name = 'certifications' AND column_name = 'attachments')",
    );
    expect(legacyColumns).toEqual([]);
  });

  it('enforces active-only identity uniqueness and the rating range', async () => {
    const indexes: Array<{ indexname: string; indexdef: string }> = await dataSource.query(
      "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'users'",
    );
    for (const column of ['email', 'user_name']) {
      const index = indexes.find(({ indexname }) => indexname === `uq_users_${column}_active`);
      expect(index?.indexdef).toContain('UNIQUE');
      expect(index?.indexdef).toContain('WHERE (is_active = true)');
    }

    const checks: Array<{ conname: string; definition: string }> = await dataSource.query(
      "SELECT conname, pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid = 'offers'::regclass AND contype = 'c'",
    );
    expect(checks).toEqual(expect.arrayContaining([
      expect.objectContaining({ conname: 'ck_offers_rating_range' }),
    ]));

    await dataSource.query(
      "INSERT INTO users (name, last_name, user_name, email, role, is_active) VALUES ('Old', 'User', 'same-name', 'same@example.test', ARRAY['CUSTOMER']::role[], false)",
    );
    await dataSource.query(
      "INSERT INTO users (name, last_name, user_name, email, role) VALUES ('New', 'User', 'same-name', 'same@example.test', ARRAY['CUSTOMER']::role[])",
    );
    await expect(dataSource.query(
      "INSERT INTO users (name, last_name, user_name, email, role) VALUES ('Duplicate', 'User', 'same-name', 'other@example.test', ARRAY['CUSTOMER']::role[])",
    )).rejects.toThrow();
    await expect(dataSource.query(
      "INSERT INTO users (name, last_name, user_name, email, role) VALUES ('Duplicate', 'User', 'other-name', 'same@example.test', ARRAY['CUSTOMER']::role[])",
    )).rejects.toThrow();
  });

  it('has foreign keys and does not replay the initial migration', async () => {
    const foreignKeys: Array<{ count: string }> = await dataSource.query(
      "SELECT COUNT(*)::text AS count FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace",
    );
    expect(Number(foreignKeys[0]?.count)).toBeGreaterThanOrEqual(14);
    expect(await dataSource.runMigrations()).toHaveLength(0);
  });

  it('preserves the technician link after deactivation and rejects out-of-range ratings', async () => {
    const [category]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO categories (name) VALUES ('Test repair') RETURNING id",
    );
    const [customer]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO users (name, last_name, user_name, email, role) VALUES ('Customer', 'Test', 'customer-test', 'customer@example.test', ARRAY['CUSTOMER']::role[]) RETURNING id",
    );
    const [technician]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO users (name, last_name, user_name, email, role) VALUES ('Technician', 'Test', 'technician-test', 'technician@example.test', ARRAY['TECHNICIAN']::role[]) RETURNING id",
    );
    const [order]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO orders (customer_id, technician_id, category_id, title, description, status, completed_at) VALUES ($1, $2, $3, 'Test repair', 'Completed repair', 'COMPLETED', now()) RETURNING id",
      [customer.id, technician.id, category.id],
    );
    const [offer]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO offers (technician_id, order_id, price, status, rating) VALUES ($1, $2, 100, 'ACCEPTED', 1) RETURNING id",
      [technician.id, order.id],
    );

    await dataSource.query('UPDATE users SET is_active = false WHERE id = $1', [technician.id]);
    for (const invalidRating of [0, 6]) {
      await expect(dataSource.query(
        'UPDATE offers SET rating = $1 WHERE id = $2',
        [invalidRating, offer.id],
      )).rejects.toThrow();
    }
    const [retained]: Array<{ technician_id: string; rating: number }> = await dataSource.query(
      'SELECT technician_id, rating FROM offers WHERE id = $1',
      [offer.id],
    );
    expect(retained).toEqual({ technician_id: technician.id, rating: 1 });
    await dataSource.query('UPDATE offers SET rating = 5 WHERE id = $1', [offer.id]);
  });

  it('runs the development seed twice without duplicate active categories', async () => {
    await seedDevelopment(dataSource);
    await seedDevelopment(dataSource);
    const rows: Array<{ name: string }> = await dataSource.query(
      "SELECT name FROM categories WHERE deleted_at IS NULL AND name IN ('Computers', 'Mobile devices') ORDER BY name",
    );
    expect(rows.map(({ name }) => name)).toEqual(['Computers', 'Mobile devices']);
  });

  it('enforces case-insensitive active-only category name uniqueness and handles rollback safely', async () => {
    const indexes: Array<{ indexname: string; indexdef: string }> = await dataSource.query(
      "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'categories'",
    );
    const activeNameIndex = indexes.find(
      ({ indexname }) => indexname === 'uq_categories_active_name',
    );
    expect(activeNameIndex?.indexdef).toContain('UNIQUE');
    expect(activeNameIndex?.indexdef.toLowerCase()).toContain('lower');
    expect(activeNameIndex?.indexdef).toContain('WHERE (deleted_at IS NULL)');

    const [laptops]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO categories (name) VALUES ('Laptops') RETURNING id",
    );
    await expect(
      dataSource.query("INSERT INTO categories (name) VALUES ('laptops')"),
    ).rejects.toThrow();

    await dataSource.query('UPDATE categories SET deleted_at = now() WHERE id = $1', [laptops.id]);
    const [laptopsLower]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO categories (name) VALUES ('laptops') RETURNING id",
    );

    await dataSource.undoLastMigration();
    const revertedIndexes: Array<{ indexname: string; indexdef: string }> = await dataSource.query(
      "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'categories'",
    );
    const revertedIndex = revertedIndexes.find(
      ({ indexname }) => indexname === 'uq_categories_active_name',
    );
    expect(revertedIndex?.indexdef).toContain('UNIQUE');
    expect(revertedIndex?.indexdef.toLowerCase()).not.toContain('lower');
    expect(revertedIndex?.indexdef).toContain('WHERE (deleted_at IS NULL)');

    await dataSource.query("INSERT INTO categories (name) VALUES ('Phones')");
    const [phonesLower]: Array<{ id: string }> = await dataSource.query(
      "INSERT INTO categories (name) VALUES ('phones') RETURNING id",
    );

    await expect(dataSource.runMigrations()).rejects.toThrow(
      'Existing active categories contain case-insensitive duplicate names',
    );

    await dataSource.query('DELETE FROM categories WHERE id = $1', [phonesLower.id]);
    expect(await dataSource.runMigrations()).toHaveLength(1);

    await dataSource.query("DELETE FROM categories WHERE name IN ('Phones') OR id IN ($1, $2)", [
      laptops.id,
      laptopsLower.id,
    ]);
  });

  it('refuses to reverse auth migration while users exist', async () => {
    await dataSource.undoLastMigration();
    await dataSource.undoLastMigration();
    await expect(dataSource.undoLastMigration()).rejects.toThrow(
      'Cannot reverse auth tables migration while user or auth records exist',
    );
    expect(await dataSource.runMigrations()).toHaveLength(2);
  });

  it('reverses and reapplies stored_assets enum migration preserving existing rows', async () => {
    await dataSource.query(
      "INSERT INTO stored_assets (asset_id, public_id, resource_type, secure_url, purpose) VALUES ('asset-enum-1', 'dr-device/orders/a', 'image', 'https://example.test/a.png', 'ORDER')",
    );
    await dataSource.undoLastMigration();
    await dataSource.undoLastMigration();
    const reverted: Array<{ column_name: string; data_type: string }> = await dataSource.query(
      "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'stored_assets' AND column_name IN ('resource_type', 'purpose') ORDER BY column_name",
    );
    expect(reverted).toEqual([
      { column_name: 'purpose', data_type: 'text' },
      { column_name: 'resource_type', data_type: 'text' },
    ]);
    await dataSource.runMigrations();
    const [row]: Array<{ resource_type: string; purpose: string }> = await dataSource.query(
      "SELECT resource_type::text, purpose::text FROM stored_assets WHERE asset_id = 'asset-enum-1'",
    );
    expect(row).toEqual({ resource_type: 'image', purpose: 'ORDER' });
    await dataSource.query("DELETE FROM stored_assets WHERE asset_id = 'asset-enum-1'");
  });

  it('refuses to discard populated legacy image references and passwords on upgrade', async () => {
    await dataSource.query('CREATE DATABASE dr_device_upgrade_test');
    const upgradeSource = createDataSource({
      host: container.getHost(),
      port: container.getPort(),
      user: container.getUsername(),
      password: container.getPassword(),
      name: 'dr_device_upgrade_test',
    });
    await upgradeSource.initialize();
    try {
      await upgradeSource.runMigrations();
      await upgradeSource.undoLastMigration();
      await upgradeSource.undoLastMigration();
      await upgradeSource.undoLastMigration();
      await upgradeSource.query(
        "INSERT INTO users (name, last_name, user_name, email, password, role) VALUES ('Legacy', 'User', 'legacy-user', 'legacy@example.test', 'legacy-hash', ARRAY['CUSTOMER']::role[])",
      );
      await expect(upgradeSource.runMigrations()).rejects.toThrow(
        'Existing users must be migrated before moving passwords to auth_accounts',
      );
      await upgradeSource.query('DELETE FROM users');
      await upgradeSource.undoLastMigration();
      await upgradeSource.query(
        "INSERT INTO categories (name) VALUES ('Legacy category')",
      );
      const [category]: Array<{ id: string }> = await upgradeSource.query(
        "SELECT id FROM categories WHERE name = 'Legacy category'",
      );
      await upgradeSource.query(
        "INSERT INTO users (name, last_name, user_name, email, password, role) VALUES ('Order', 'Owner', 'order-owner', 'owner@example.test', 'legacy-hash', ARRAY['CUSTOMER']::role[])",
      );
      const [owner]: Array<{ id: string }> = await upgradeSource.query(
        "SELECT id FROM users WHERE user_name = 'order-owner'",
      );
      await upgradeSource.query(
        "INSERT INTO orders (customer_id, category_id, title, description, status, images) VALUES ($1, $2, 'Legacy repair', 'Repair', 'SEARCHING', ARRAY['legacy-image']::text[])",
        [owner.id, category.id],
      );
      await expect(upgradeSource.runMigrations()).rejects.toThrow(
        'Legacy asset references must be migrated before dropping columns',
      );
      const rows: Array<{ images: string[] }> = await upgradeSource.query(
        "SELECT images FROM orders WHERE title = 'Legacy repair'",
      );
      expect(rows[0]?.images).toEqual(['legacy-image']);
    } finally {
      if (upgradeSource.isInitialized) await upgradeSource.destroy();
    }
  });
});
