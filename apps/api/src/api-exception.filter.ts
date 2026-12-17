import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common'
import type { Request, Response } from 'express'
import { MulterError } from 'multer'

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp()
    const request = http.getRequest<Request>()
    const response = http.getResponse<Response>()
    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let code = 'INTERNAL_ERROR'
    let message = 'Something went wrong. Please try again.'

    if (exception instanceof MulterError) {
      status =
        exception.code === 'LIMIT_FILE_SIZE' ? HttpStatus.PAYLOAD_TOO_LARGE : HttpStatus.BAD_REQUEST
      code = exception.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'INVALID_UPLOAD'
      message =
        exception.code === 'LIMIT_FILE_SIZE'
          ? 'This file is larger than the configured upload limit.'
          : 'The file upload could not be completed.'
    } else if (exception instanceof HttpException) {
      status = exception.getStatus()
      const body = exception.getResponse()
      const normalized =
        typeof body === 'string' ? { message: body } : (body as Record<string, unknown>)
      code = typeof normalized.code === 'string' ? normalized.code : 'REQUEST_ERROR'
      message =
        typeof normalized.message === 'string'
          ? normalized.message
          : Array.isArray(normalized.message)
            ? normalized.message.join(' ')
            : message
    }
    if (status >= 500)
      console.error('API request failed', {
        method: request.method,
        path: request.path,
        code,
        error: exception instanceof Error ? exception.message : String(exception),
      })
    response.status(status).json({ error: { code, message, details: null } })
  }
}
