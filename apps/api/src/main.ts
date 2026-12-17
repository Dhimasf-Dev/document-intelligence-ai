import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ApiExceptionFilter } from './api-exception.filter'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: true })
  app.setGlobalPrefix('api')
  app.enableCors({ origin: process.env.WEB_ORIGIN || 'http://localhost:5173', credentials: true })
  app.use((_request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('X-Frame-Options', 'DENY')
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    next()
  })
  app.useGlobalFilters(new ApiExceptionFilter())
  await app.listen(Number(process.env.API_PORT) || 3000)
  console.log(
    `AI Document Intelligence API listening on port ${Number(process.env.API_PORT) || 3000}`,
  )
}
void bootstrap()
