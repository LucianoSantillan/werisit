import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Item } from './entities';
import { ReplicacheClient, ReplicacheSpace } from './replicache-entities';

declare global {
  // eslint-disable-next-line no-var
  var __datasource__: DataSource | undefined;
}

export const getDataSource = async () => {
  if (!global.__datasource__) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Missing env DATABASE_URL (e.g., mysql://user:pass@localhost:3306/replicache_demo)');
    global.__datasource__ = new DataSource({
      type: 'mysql',
      url,
      // WARNING: synchronize is OK for a local prototype. Use migrations in production.
      synchronize: true,
      logging: false,
      entities: [Item, ReplicacheClient, ReplicacheSpace],
      extra: {
        // Better defaults for local dev; adjust for prod
        connectionLimit: 10,
      },
    });
    await global.__datasource__.initialize();
    // Ensure single “space” row exists for global version
    const spaceRepo = global.__datasource__.getRepository(ReplicacheSpace);
    if (!(await spaceRepo.findOne({ where: { id: 1 } }))) {
      await spaceRepo.insert({ id: 1, version: 0 });
    }
  }
  return global.__datasource__;
};

