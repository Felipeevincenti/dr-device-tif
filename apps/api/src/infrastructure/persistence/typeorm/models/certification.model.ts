import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne } from 'typeorm';
import { CertificationStatus } from '../../../../domain/enums/certification-status.enum';
import { SoftDeletedEntity } from './base.model';
import { CategoryEntity } from './category.model';
import { UserEntity } from './user.model';

@Entity('certifications')
export class CertificationEntity extends SoftDeletedEntity {
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'technician_id' })
  technician!: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'reviewed_by' })
  reviewedBy!: UserEntity | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt!: Date | null;

  @Column({ name: 'review_notes', type: 'text', nullable: true })
  reviewNotes!: string | null;

  @Column({ type: 'varchar', length: 150 })
  issuer!: string;

  @Column({ name: 'external_id', type: 'varchar', length: 100, nullable: true })
  externalId!: string | null;

  @Column({ name: 'external_url', type: 'varchar', length: 500, nullable: true })
  externalUrl!: string | null;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'enum', enum: CertificationStatus, enumName: 'status_certifications' })
  status!: CertificationStatus;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate!: string | null;

  @ManyToMany(() => CategoryEntity)
  @JoinTable({
    name: 'certifications_categories',
    joinColumn: { name: 'certification_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' },
  })
  categories!: CategoryEntity[];
}
