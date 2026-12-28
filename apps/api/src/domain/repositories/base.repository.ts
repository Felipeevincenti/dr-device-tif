export interface BaseRepository<TDomain, TId = string> {
  findById(id: TId): Promise<TDomain | null>;
  findAll(): Promise<TDomain[]>;
  save(entity: TDomain): Promise<TDomain>;
  delete(id: TId): Promise<void>;
}
