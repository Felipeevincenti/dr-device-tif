import type { DataSource, Repository } from 'typeorm';
import { User } from '../../src/domain/entities/user.entity';
import { Role } from '../../src/domain/enums/role.enum';
import { BaseTypeOrmRepository } from '../../src/infrastructure/persistence/typeorm/repositories/base.repository';
import { TypeOrmUserRepository } from '../../src/infrastructure/persistence/typeorm/repositories/user.repository';
import { UserEntity } from '../../src/infrastructure/persistence/typeorm/models/user.model';

interface DummyModel {
  code: string;
  label: string;
}

interface DummyDomain {
  code: string;
  label: string;
}

class DummyRepository extends BaseTypeOrmRepository<DummyModel, DummyDomain, string> {
  protected readonly target = class DummyEntity {};
  protected readonly idColumn = 'code' as const;

  constructor(private readonly dataSource: DataSource) {
    super();
  }

  protected async getDataSource(): Promise<DataSource> {
    return this.dataSource;
  }

  protected toDomain(model: DummyModel): DummyDomain {
    return { code: model.code, label: model.label };
  }

  protected toPersistence(domain: DummyDomain): DummyModel {
    return { code: domain.code, label: domain.label };
  }
}

describe('BaseTypeOrmRepository', () => {
  it('delegates findById, findAll, save, and delete to TypeORM using idColumn', async () => {
    const repo = {
      findOneBy: jest.fn().mockResolvedValue({ code: 'A1', label: 'Alpha' }),
      find: jest.fn().mockResolvedValue([{ code: 'A1', label: 'Alpha' }]),
      save: jest.fn().mockResolvedValue({ code: 'A1', label: 'Alpha' }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    } as unknown as jest.Mocked<Repository<DummyModel>>;
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(repo),
    } as unknown as DataSource;

    const dummyRepo = new DummyRepository(dataSource);
    await expect(dummyRepo.findById('A1')).resolves.toEqual({ code: 'A1', label: 'Alpha' });
    expect(repo.findOneBy).toHaveBeenCalledWith({ code: 'A1' });

    await expect(dummyRepo.findAll()).resolves.toEqual([{ code: 'A1', label: 'Alpha' }]);
    await expect(dummyRepo.save({ code: 'A1', label: 'Alpha' })).resolves.toEqual({
      code: 'A1',
      label: 'Alpha',
    });
    await dummyRepo.delete('A1');
    expect(repo.delete).toHaveBeenCalledWith({ code: 'A1' });
  });
});

describe('TypeOrmUserRepository (soft delete & active filtering)', () => {
  it('filters findById and findAll by isActive=true and performs soft delete on delete()', async () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    const model: UserEntity = {
      id: 'user-1',
      name: 'Ana',
      lastName: 'Gomez',
      userName: 'AnaGomez',
      email: 'ana@example.com',
      phone: null,
      role: [Role.CUSTOMER],
      emailVerified: false,
      isActive: true,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    const execute = jest.fn().mockResolvedValue({ affected: 1 });
    const qb = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      execute,
    };
    const ormRepo = {
      findOne: jest.fn().mockResolvedValue(model),
      find: jest.fn().mockResolvedValue([model]),
      delete: jest.fn(),
    } as unknown as jest.Mocked<Repository<UserEntity>>;
    const dataSource = {
      getRepository: jest.fn().mockReturnValue(ormRepo),
      createQueryBuilder: jest.fn().mockReturnValue(qb),
    } as unknown as DataSource;

    const userRepo = new TypeOrmUserRepository(dataSource);
    const found = await userRepo.findById('user-1');
    expect(found).toBeInstanceOf(User);
    expect(ormRepo.findOne).toHaveBeenCalledWith({ where: { id: 'user-1', isActive: true } });

    const all = await userRepo.findAll();
    expect(all).toHaveLength(1);
    expect(ormRepo.find).toHaveBeenCalledWith({ where: { isActive: true } });

    await userRepo.delete('user-1');
    expect(ormRepo.delete).not.toHaveBeenCalled();
    expect(qb.update).toHaveBeenCalledWith(UserEntity);
    expect(qb.set).toHaveBeenCalledWith(
      expect.objectContaining({ deletedAt: expect.any(Date), updatedAt: expect.any(Date) }),
    );
    expect(execute).toHaveBeenCalledTimes(1);
  });
});
