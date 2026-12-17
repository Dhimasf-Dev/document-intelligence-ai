import 'dotenv/config'
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AppController } from './app.controller'
import { AuthGuard } from './auth.guard'
import { SupabaseService } from './supabase.service'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env.local', '../../.env', '.env'],
    }),
  ],
  controllers: [AppController],
  providers: [AuthGuard, SupabaseService],
})
export class AppModule {}
