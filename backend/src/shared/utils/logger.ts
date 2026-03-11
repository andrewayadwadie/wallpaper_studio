import pino from 'pino'
import { env } from '../config/env.js'

const isDev = env.NODE_ENV !== 'production'

export const logger = isDev
  ? pino({
      level: 'debug',
      transport: {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:standard' },
      },
      base: { service: 'wallpaper-studio-api' },
      timestamp: pino.stdTimeFunctions.isoTime,
    })
  : pino({
      level: 'info',
      base: { service: 'wallpaper-studio-api' },
      timestamp: pino.stdTimeFunctions.isoTime,
    })
