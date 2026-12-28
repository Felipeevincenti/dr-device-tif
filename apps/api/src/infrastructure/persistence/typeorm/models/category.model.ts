import { Column, Entity, Index } from 'typeorm';
import { SoftDeletedEntity } from './base.model';

@Entity('categories')
@Index('uq_categories_active_name', ['name'], { unique: true, where: 'deleted_at IS NULL' })
export class CategoryEntity extends SoftDeletedEntity {
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;
}
