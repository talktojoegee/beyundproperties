import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { AgentsAddon, agentsAddonProvider } from './agents.addon';
import { PropertyAgentAssignmentService } from './application/property-agent-assignment.service';
import { PropertyAgentCommissionService } from './application/property-agent-commission.service';
import { PropertyAgentPayoutService } from './application/property-agent-payout.service';
import { PropertyAgentService } from './application/property-agent.service';
import {
  PropertyAgentTerritoryService,
  PropertyAgentVisitService,
} from './application/property-agent-visit.service';
import { AgentsController } from './presentation/agents.controller';

@Module({
  imports: [AuthModule, TenancyModule],
  controllers: [AgentsController],
  providers: [
    AgentsAddon,
    agentsAddonProvider,
    PropertyAgentService,
    PropertyAgentAssignmentService,
    PropertyAgentCommissionService,
    PropertyAgentPayoutService,
    PropertyAgentVisitService,
    PropertyAgentTerritoryService,
  ],
  exports: [agentsAddonProvider, PropertyAgentService],
})
export class AddonAgentsModule {}
