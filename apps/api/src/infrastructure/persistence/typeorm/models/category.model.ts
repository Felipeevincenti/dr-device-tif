import { Column, Entity } from 'typeorm';
import { SoftDeletedEntity } from './base.model';

// Unique index uq_categories_active_name on LOWER(name) WHERE deleted_at IS NULL is managed by migration 1797431113138-CategoriesCaseInsensitiveUniqueName.ts.
@Entity('categories')
export class CategoryEntity extends SoftDeletedEntity {
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;
}
