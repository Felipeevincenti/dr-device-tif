import type { DataSource } from 'typeorm';

const developmentCategories = [
  { name: 'Computers', description: 'Desktop and laptop computers' },
  { name: 'Mobile devices', description: 'Phones and tablets' },
];

export async function seedDevelopment(dataSource: DataSource): Promise<void> {
  for (const category of developmentCategories) {
    await dataSource.query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2)
       ON CONFLICT (LOWER(name)) WHERE deleted_at IS NULL DO NOTHING`,
      [category.name, category.description],
    );
  }
}
