import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'

function parseCorsOrigins(raw: string | undefined): string[] | boolean {
  if (!raw) return true
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '*') return true
  return trimmed
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const port = Number.parseInt(process.env.PORT ?? '3001', 10)

  app.enableCors({
    origin: parseCorsOrigins(process.env.CORS_ORIGINS),
    credentials: false,
  })

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )

  await app.listen(port)
}

bootstrap()

