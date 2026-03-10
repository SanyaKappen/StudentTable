import type { TypeOrmModuleOptions } from '@nestjs/typeorm'
import { ConfigService } from '@nestjs/config'
import { Student } from '../students/student.entity'

export function createTypeOrmOptions(config: ConfigService): TypeOrmModuleOptions {
  const ssl = String(config.get('DB_SSL') ?? 'false').toLowerCase() === 'true'
  const synchronize = String(config.get('DB_SYNC') ?? 'false').toLowerCase() === 'true'

  return {
    type: 'postgres',
    host: String(config.get('DB_HOST') ?? 'localhost'),
    port: Number.parseInt(String(config.get('DB_PORT') ?? '5432'), 10),
    username: String(config.get('DB_USER') ?? 'students'),
    password: String(config.get('DB_PASSWORD') ?? 'students'),
    database: String(config.get('DB_NAME') ?? 'students'),
    ssl: ssl ? { rejectUnauthorized: false } : false,
    synchronize,
    entities: [Student],
  }
}
