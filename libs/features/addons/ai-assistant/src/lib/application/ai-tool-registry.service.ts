import { Injectable } from '@nestjs/common';
import {
  ADDON_SLUGS,
  AI_ACTION_CLASSIFICATIONS,
  AI_ASSISTANT_PERMISSIONS,
} from '@saas/constants';
import type { AiRegisteredTool } from '../domain/ai.types';
import { AiKnowledgeService } from './ai-knowledge.service';
import { AiReadToolsService } from './ai-read-tools.service';
import { AiWriteToolsService } from './ai-write-tools.service';

const CRM_READ = 'crm:read';
const CRM_CREATE = 'crm:create';
const HR_READ = 'hr:read';
const LEAVE_READ = 'leave:read';
const PAYROLL_READ = 'payroll:read';
const WORKFLOW_READ = 'workflow:read';
const WORKFLOW_APPROVE = 'workflow:approve';
const WORKFLOW_CREATE = 'workflow:create';
const ACCOUNTING_READ = 'accounting:read';
const PROJECTS_READ = 'projects:read';
const PROJECTS_MANAGE = 'projects:manage';

@Injectable()
export class AiToolRegistryService {
  private readonly tools: Map<string, AiRegisteredTool>;

  constructor(
    private readonly reads: AiReadToolsService,
    private readonly writes: AiWriteToolsService,
    private readonly knowledge: AiKnowledgeService,
  ) {
    this.tools = new Map(this.buildTools().map((tool) => [tool.name, tool]));
  }

  list(): AiRegisteredTool[] {
    return [...this.tools.values()];
  }

  get(name: string): AiRegisteredTool | undefined {
    return this.tools.get(name);
  }

  toProviderDefinitions(tools: AiRegisteredTool[]) {
    return tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema,
    }));
  }

  listAvailable(input: {
    addons: string[];
    permissions: string[];
    allowedTools?: unknown;
  }): AiRegisteredTool[] {
    const allowedList = Array.isArray(input.allowedTools)
      ? (input.allowedTools as string[])
      : [];

    return this.list().filter((tool) => {
      if (allowedList.length > 0 && !allowedList.includes(tool.name)) {
        return false;
      }
      if (tool.requiredAddon && !input.addons.includes(tool.requiredAddon)) {
        return false;
      }
      return tool.requiredPermissions.every((permission) =>
        input.permissions.includes(permission),
      );
    });
  }

  private buildTools(): AiRegisteredTool[] {
    return [
      {
        name: 'get_daily_briefing',
        description:
          'Get a permission-aware daily briefing with pending items and insights for the current user. Never invent counts.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [AI_ASSISTANT_PERMISSIONS.CHAT],
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        handler: async (_input, context) => this.reads.getDailyBriefing(context),
      },
      {
        name: 'get_pending_approvals',
        description: 'List workflow requests awaiting approval by the current user.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [WORKFLOW_READ, WORKFLOW_APPROVE],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        inputSchema: {
          type: 'object',
          properties: { limit: { type: 'integer', minimum: 1, maximum: 50 } },
          additionalProperties: false,
        },
        handler: async (input, context) =>
          this.reads.getPendingApprovals(context, Number(input['limit'] ?? 10)),
      },
      {
        name: 'get_workflow_status',
        description: 'Get status and approval chain for a workflow request by ID or reference number.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [WORKFLOW_READ],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        inputSchema: {
          type: 'object',
          properties: {
            requestId: { type: 'string', format: 'uuid' },
            referenceNumber: { type: 'string' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.getWorkflowStatus(context, input),
      },
      {
        name: 'summarize_workflow_request',
        description: 'Summarize a workflow request: status, requester, amount, approvers, outstanding action.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [WORKFLOW_READ],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        inputSchema: {
          type: 'object',
          properties: {
            requestId: { type: 'string', format: 'uuid' },
            referenceNumber: { type: 'string' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) =>
          this.reads.summarizeWorkflowRequest(context, input),
      },
      {
        name: 'search_workflow_requests',
        description: 'Search tenant workflow requests by status or title/reference keywords.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [WORKFLOW_READ],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        inputSchema: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            query: { type: 'string' },
            limit: { type: 'integer', minimum: 1, maximum: 50 },
          },
          additionalProperties: false,
        },
        handler: async (input, context) =>
          this.reads.searchWorkflowRequests(context, input),
      },
      {
        name: 'get_workflow_performance',
        description: 'Workflow approval performance metrics for a recent period. Uses actual request counts only.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [WORKFLOW_READ],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        inputSchema: {
          type: 'object',
          properties: { periodDays: { type: 'integer', minimum: 1, maximum: 366 } },
          additionalProperties: false,
        },
        handler: async (input, context) =>
          this.reads.getWorkflowPerformance(context, input),
      },
      {
        name: 'search_invoices',
        description:
          'Search invoices. Supports overdueOnly and minAmount filters. Example: unpaid invoices above 1000000.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [CRM_READ],
        requiredAddon: ADDON_SLUGS.CRM,
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            overdueOnly: { type: 'boolean' },
            minAmount: { type: 'number', minimum: 0 },
            limit: { type: 'integer', minimum: 1, maximum: 50 },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.searchInvoices(context, input),
      },
      {
        name: 'get_invoice',
        description: 'Get a single invoice by ID or invoice number, including outstanding balance.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [CRM_READ],
        requiredAddon: ADDON_SLUGS.CRM,
        inputSchema: {
          type: 'object',
          properties: {
            invoiceId: { type: 'string', format: 'uuid' },
            invoiceNumber: { type: 'string' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.getInvoice(context, input),
      },
      {
        name: 'get_invoice_summary',
        description: 'Invoice report for a recent period: issued, overdue, and paid totals from stored data.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [CRM_READ],
        requiredAddon: ADDON_SLUGS.CRM,
        inputSchema: {
          type: 'object',
          properties: { periodDays: { type: 'integer', minimum: 1, maximum: 366 } },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.getInvoiceSummary(context, input),
      },
      {
        name: 'search_records',
        description: 'Search CRM contacts and HR employees. Only modules the user can access are searched.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [AI_ASSISTANT_PERMISSIONS.CHAT],
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', minLength: 2 },
            module: { type: 'string', enum: ['crm', 'hr', 'all'] },
            limit: { type: 'integer', minimum: 1, maximum: 25 },
          },
          required: ['query'],
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.searchRecords(context, input),
      },
      {
        name: 'get_employee',
        description:
          'Get an employee profile by ID, email, name, or employee number. Salary is included only when the user has payroll:read.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [HR_READ],
        requiredAddon: ADDON_SLUGS.HR,
        inputSchema: {
          type: 'object',
          properties: {
            employeeId: { type: 'string' },
            query: { type: 'string' },
            email: { type: 'string' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.getEmployee(context, input),
      },
      {
        name: 'get_employee_activity',
        description:
          'Recent system activity for an employee: attendance, leave, HR changes, workflow requests, and login sessions. Use for follow-ups like "what were his/her recent activities" after discussing an employee.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [HR_READ],
        requiredAddon: ADDON_SLUGS.HR,
        inputSchema: {
          type: 'object',
          properties: {
            employeeId: { type: 'string' },
            query: { type: 'string' },
            email: { type: 'string' },
            periodDays: { type: 'integer', minimum: 1, maximum: 90 },
          },
          additionalProperties: false,
        },
        handler: async (input, context) =>
          this.reads.getEmployeeActivity(context, input),
      },
      {
        name: 'get_employee_salary',
        description: 'Get salary fields for an employee. Requires payroll permission.',
        classification: AI_ACTION_CLASSIFICATIONS.SENSITIVE,
        requiredPermissions: [HR_READ, PAYROLL_READ],
        requiredAddon: ADDON_SLUGS.PAYROLL,
        inputSchema: {
          type: 'object',
          properties: {
            employeeId: { type: 'string', format: 'uuid' },
            query: { type: 'string' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.getEmployee(context, input),
      },
      {
        name: 'get_leave_summary',
        description: 'Summarize leave activity: pending, approved, and rejected counts.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [LEAVE_READ],
        requiredAddon: ADDON_SLUGS.LEAVE,
        inputSchema: {
          type: 'object',
          properties: { periodDays: { type: 'integer', minimum: 1, maximum: 366 } },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.getLeaveSummary(context, input),
      },
      {
        name: 'get_accounting_summary',
        description: 'Count journal entries created this month. Does not invent financial figures.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [ACCOUNTING_READ],
        requiredAddon: ADDON_SLUGS.ACCOUNTING,
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        handler: async (_input, context) => this.reads.getAccountingSummary(context),
      },
      {
        name: 'search_knowledge',
        description:
          "Answer from the organization's uploaded policies and documents. If nothing matches, say so. Never invent policy.",
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [AI_ASSISTANT_PERMISSIONS.CHAT],
        inputSchema: {
          type: 'object',
          properties: { query: { type: 'string', minLength: 3 } },
          required: ['query'],
          additionalProperties: false,
        },
        handler: async (input, context) => this.knowledge.search(context, input),
      },
      {
        name: 'prepare_leave_request',
        description: 'Prepare a leave request draft. Does not submit or create a record.',
        classification: AI_ACTION_CLASSIFICATIONS.PREPARE,
        requiredPermissions: [LEAVE_READ],
        requiredAddon: ADDON_SLUGS.LEAVE,
        inputSchema: {
          type: 'object',
          properties: {
            leaveType: { type: 'string' },
            startDate: { type: 'string' },
            endDate: { type: 'string' },
            reason: { type: 'string' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.reads.prepareLeaveRequest(context, input),
      },
      {
        name: 'approve_workflow_requests',
        description:
          'Approve pending workflow requests assigned to the current user. Can approve all pending or specific requests by ID. This performs a final approval.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [WORKFLOW_APPROVE],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            scope: {
              type: 'string',
              enum: ['all', 'selected'],
              description: 'Approve all pending or only selected requests',
            },
            requestIds: {
              type: 'array',
              items: { type: 'string' },
              description: 'Specific request IDs to approve (when scope is selected)',
            },
            comment: { type: 'string', description: 'Optional approval comment' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) =>
          this.writes.approveWorkflowRequests(context, input),
      },
      {
        name: 'reject_workflow_request',
        description:
          'Reject a pending workflow request assigned to the current user. A reason is required.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [WORKFLOW_APPROVE],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            requestId: { type: 'string', format: 'uuid' },
            referenceNumber: { type: 'string' },
            reason: { type: 'string', description: 'Required rejection reason' },
          },
          required: ['reason'],
          additionalProperties: false,
        },
        handler: async (input, context) =>
          this.writes.rejectWorkflowRequest(context, input),
      },
      // ── CRM Write Tools ──────────────────────────────────────────────
      {
        name: 'create_contact',
        description:
          'Create a new CRM contact with first name, last name, and optional email/phone/company/type.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [CRM_CREATE],
        requiredAddon: ADDON_SLUGS.CRM,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            firstName: { type: 'string', description: 'First name (required)' },
            lastName: { type: 'string', description: 'Last name (required)' },
            email: { type: 'string', description: 'Email address' },
            phone: { type: 'string', description: 'Phone number' },
            company: { type: 'string', description: 'Company name' },
            type: { type: 'string', enum: ['client', 'lead', 'vendor', 'other'], description: 'Contact type' },
            notes: { type: 'string' },
          },
          required: ['firstName', 'lastName'],
          additionalProperties: false,
        },
        handler: async (input, context) => this.writes.createContact(context, input),
      },
      {
        name: 'add_lead',
        description:
          'Add a new CRM lead. Automatically creates or links a contact if email/name provided.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [CRM_CREATE],
        requiredAddon: ADDON_SLUGS.CRM,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Lead title (required)' },
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            company: { type: 'string' },
            source: { type: 'string', enum: ['website', 'referral', 'walk_in', 'social_media', 'advertisement', 'agent', 'other'] },
            value: { type: 'number', description: 'Estimated deal value' },
            notes: { type: 'string' },
            contactId: { type: 'string', format: 'uuid', description: 'Link to existing contact' },
          },
          required: ['title'],
          additionalProperties: false,
        },
        handler: async (input, context) => this.writes.addLead(context, input),
      },
      {
        name: 'create_invoice',
        description:
          'Create a new CRM invoice. Accepts product/title, quantity, unitPrice, customerEmail, dates, and location. Automatically generates invoice number.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [CRM_CREATE],
        requiredAddon: ADDON_SLUGS.CRM,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Invoice title or product name' },
            product: { type: 'string', description: 'Alias for title / product name' },
            customerEmail: { type: 'string', description: 'Customer email to auto-link contact' },
            quantity: { type: 'number', minimum: 1, description: 'Quantity (default 1)' },
            unitPrice: { type: 'number', minimum: 0, description: 'Price per unit' },
            amount: { type: 'number', minimum: 0, description: 'Total amount (if no unitPrice)' },
            discountAmount: { type: 'number', minimum: 0 },
            taxAmount: { type: 'number', minimum: 0 },
            invoiceDate: { type: 'string', description: 'Invoice date (YYYY-MM-DD or "today")' },
            dueDate: { type: 'string', description: 'Due date (YYYY-MM-DD or "7 days from today")' },
            location: { type: 'string', description: 'Location name' },
            notes: { type: 'string' },
            contactId: { type: 'string', format: 'uuid' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.writes.createInvoice(context, input),
      },
      // ── Project Write Tools ──────────────────────────────────────────
      {
        name: 'create_project',
        description:
          'Create a new project with name, optional description, dates, budget, priority, and currency.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [PROJECTS_MANAGE],
        requiredAddon: ADDON_SLUGS.PROJECTS,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Project name (required)' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['planning', 'active', 'on_hold', 'completed', 'cancelled'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
            startDate: { type: 'string', description: 'YYYY-MM-DD or "today"' },
            dueDate: { type: 'string', description: 'YYYY-MM-DD' },
            budget: { type: 'number', minimum: 0 },
            currency: { type: 'string', enum: ['NGN', 'USD', 'EUR', 'GBP'] },
          },
          required: ['name'],
          additionalProperties: false,
        },
        handler: async (input, context) => this.writes.createProject(context, input),
      },
      {
        name: 'analyse_project_performance',
        description:
          'Analyse project performance: task completion rate, overdue tasks, budget usage, milestones. Provide projectId or projectName for a single project, or omit for a portfolio overview.',
        classification: AI_ACTION_CLASSIFICATIONS.READ,
        requiredPermissions: [PROJECTS_READ],
        requiredAddon: ADDON_SLUGS.PROJECTS,
        inputSchema: {
          type: 'object',
          properties: {
            projectId: { type: 'string', format: 'uuid' },
            projectName: { type: 'string', description: 'Search by project name' },
          },
          additionalProperties: false,
        },
        handler: async (input, context) => this.writes.analyseProjectPerformance(context, input),
      },
      // ── Leave Write Tools ────────────────────────────────────────────
      {
        name: 'submit_leave_application',
        description:
          'Submit a leave application for the current user. Requires leave type, start date, and end date.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [LEAVE_READ],
        requiredAddon: ADDON_SLUGS.LEAVE,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            leaveType: { type: 'string', description: 'e.g. "annual", "sick", "casual"' },
            startDate: { type: 'string', description: 'YYYY-MM-DD' },
            endDate: { type: 'string', description: 'YYYY-MM-DD' },
            reason: { type: 'string' },
          },
          required: ['leaveType', 'startDate', 'endDate'],
          additionalProperties: false,
        },
        handler: async (input, context) => this.writes.submitLeaveApplication(context, input),
      },
      // ── Workflow Write Tools ─────────────────────────────────────────
      {
        name: 'create_workflow_request',
        description:
          'Create a new workflow request (draft). Specify workflow type by name or ID, title, optional description, and amount.',
        classification: AI_ACTION_CLASSIFICATIONS.WRITE,
        requiredPermissions: [WORKFLOW_CREATE],
        requiredAddon: ADDON_SLUGS.WORKFLOW,
        confirmationRequired: true,
        inputSchema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Request title (required)' },
            workflowTypeId: { type: 'string', format: 'uuid' },
            typeName: { type: 'string', description: 'Search for workflow type by name' },
            workflowType: { type: 'string', description: 'Alias for typeName' },
            description: { type: 'string' },
            amount: { type: 'number', minimum: 0 },
            currency: { type: 'string' },
          },
          required: ['title'],
          additionalProperties: false,
        },
        handler: async (input, context) => this.writes.createWorkflowRequest(context, input),
      },
    ];
  }
}
