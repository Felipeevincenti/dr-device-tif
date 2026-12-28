import type {
  DataSource,
  EntityTarget,
  FindOptionsWhere,
  ObjectLiteral,
  Repository,
} from 'typeorm';
import type { BaseRepository } from '../../../../domain/repositories/base.repository';

export abstract class BaseTypeOrmRepository<
  TModel extends ObjectLiteral,
  TDomain,
  TId = string,
> implements BaseRepository<TDomain, TId>
{
  protected abstract readonly target: EntityTarget<TModel>;
  protected abstract readonly idColumn: keyof TModel & string;
  protected abstract getDataSource(): Promise<DataSource>;
  protected abstract toDomain(model: TModel): TDomain;
  protected abstract toPersistence(domain: TDomain): TModel;

  protected async getRepository(): Promise<Repository<TModel>> {
    const dataSource = await this.getDataSource();
    return dataSource.getRepository(this.target);
  }

  async findById(id: TId): Promise<TDomain | null> {
    const repository = await this.getRepository();
    const where = { [this.idColumn]: id } as FindOptionsWhere<TModel>;
    const model = await repository.findOneBy(where);
    return model ? this.toDomain(model) : null;
  }

  async findAll(): Promise<TDomain[]> {
    const repository = await this.getRepository();
    const models = await repository.find();
    return models.map((model) => this.toDomain(model));
  }

  async save(domain: TDomain): Promise<TDomain> {
    const repository = await this.getRepository();
    const saved = await repository.save(this.toPersistence(domain));
    return this.toDomain(saved);
  }

  async delete(id: TId): Promise<void> {
    const repository = await this.getRepository();
    const where = { [this.idColumn]: id } as FindOptionsWhere<TModel>;
    await repository.delete(where);
  }
}
