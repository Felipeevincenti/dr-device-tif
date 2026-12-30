import { QueryFailedError, type DataSource } from 'typeorm';
import { TypeOrmUserRepository } from '../../src/infrastructure/persistence/typeorm/repositories/user.repository';

function repositoryFailingWith(constraint: string): TypeOrmUserRepository {
  const driverError = Object.assign(new Error('duplicate key'), { code: '23505', constraint });
  const builder = {
    update: () => builder,
    set: () => builder,
    where: () => builder,
    andWhere: () => builder,
    execute: async () => {
      throw new QueryFailedError('UPDATE users', [], driverError);
    },
  };
  return new TypeOrmUserRepository({
    createQueryBuilder: () => builder,
  } as unknown as DataSource);
}

describe('TypeOrmUserRepository.updateProfile (RN-42 race)', () => {
  it.each([
    ['uq_users_email_active', 'EMAIL_ALREADY_EXISTS'],
    ['uq_users_user_name_active', 'USER_NAME_ALREADY_EXISTS'],
  ])('maps a violation of %s to %s', async (constraint, code) => {
    const repository = repositoryFailingWith(constraint);

    await expect(repository.updateProfile('id', { name: 'Ana' })).rejects.toMatchObject({
      code,
      category: 'CONFLICT',
    });
  });
});
