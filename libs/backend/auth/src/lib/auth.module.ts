import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PermissionsModule } from '@saas/permissions';
import { AuthService } from './application/auth.service';
import { UserPreferencesService } from './application/user-preferences.service';
import { OAuthProviderService } from './application/oauth-provider.service';
import { OAuthService } from './application/oauth.service';
import { PasswordService } from './application/password.service';
import { TokenService } from './application/token.service';
import { EmailService } from './infrastructure/email/email.service';
import { authRepositoryProvider } from './infrastructure/persistence/prisma-auth.repository';
import { tokenRepositoryProvider } from './infrastructure/persistence/prisma-token.repository';
import { JwtStrategy } from './infrastructure/strategies/jwt.strategy';
import { AuthController } from './presentation/auth.controller';
import { JwtAuthGuard } from './presentation/guards/jwt-auth.guard';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
    forwardRef(() => PermissionsModule),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UserPreferencesService,
    OAuthService,
    OAuthProviderService,
    PasswordService,
    TokenService,
    EmailService,
    JwtStrategy,
    JwtAuthGuard,
    authRepositoryProvider,
    tokenRepositoryProvider,
  ],
  exports: [
    AuthService,
    JwtAuthGuard,
    TokenService,
    EmailService,
    PasswordService,
  ],
})
export class AuthModule {}
