import 'reflect-metadata'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { NestFactory } from '@nestjs/core'
import { ExpressAdapter } from '@nestjs/platform-express'
import express from 'express'
import { AppModule } from '../apps/api/src/app.module'
import { ApiExceptionFilter } from '../apps/api/src/api-exception.filter'

const server = express()
let ready: Promise<void> | undefined

async function init() {
  const app = await NestFactory.create(AppModule, new ExpressAdapter(server), { bodyParser: true })
  app.setGlobalPrefix('api')
  app.enableCors({ origin: process.env.WEB_ORIGIN || true, credentials: true })
  app.use((_req: IncomingMessage, res: ServerResponse, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    next()
  })
  app.useGlobalFilters(new ApiExceptionFilter())
  await app.init()
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  ready ||= init()
  await ready
  return server(req, res)
}
