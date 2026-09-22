import { Global, Module } from '@nestjs/common';
import { AddonAiAssistantModule } from '@saas/addon-ai-assistant';
import { CreditsFacadeService } from './credits-facade.service';

@Global()
@Module({
  imports: [AddonAiAssistantModule],
  providers: [CreditsFacadeService],
  exports: [CreditsFacadeService],
})
export class CreditsModule {}

export {
  mapEndpointToPricingModelId,
  rethrowPricingError,
} from './credits-facade.service';
