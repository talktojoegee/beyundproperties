import { Module } from '@nestjs/common';
import { AddonAccountingModule } from '@saas/addon-accounting';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { ProjectFinanceService } from './application/project-finance.service';
import { ProjectsService } from './application/projects.service';
import { ProjectsAddon, projectsAddonProvider } from './projects.addon';
import { ProjectFinanceController } from './presentation/project-finance.controller';
import { ProjectsController } from './presentation/projects.controller';

@Module({
  imports: [AuthModule, TenancyModule, AddonAccountingModule],
  controllers: [ProjectsController, ProjectFinanceController],
  providers: [
    ProjectsAddon,
    projectsAddonProvider,
    ProjectsService,
    ProjectFinanceService,
  ],
  exports: [projectsAddonProvider, ProjectsService],
})
export class AddonProjectsModule {}
