import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '@saas/auth';
import { PrismaService } from '@saas/database';
import {
  getCalendarCategoryLabel,
  getCalendarEntryTypeLabel,
} from '@saas/constants';

const POLL_INTERVAL_MS = 60_000;
const BATCH_SIZE = 50;

function displayName(
  firstName: string | null,
  lastName: string | null,
  email: string,
) {
  const name = [firstName, lastName].filter(Boolean).join(' ').trim();
  return name || email;
}

function formatEventDate(date: Date, allDay: boolean) {
  if (allDay) {
    return date.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  return date.toLocaleString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

@Injectable()
export class CalendarReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CalendarReminderService.name);
  private timer?: NodeJS.Timeout;
  private processing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    void this.processDueReminders();
    this.timer = setInterval(() => {
      void this.processDueReminders();
    }, POLL_INTERVAL_MS);
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  async processDueReminders() {
    if (this.processing) {
      return;
    }

    this.processing = true;
    try {
      const now = new Date();
      const entries = await this.prisma.calendarEntry.findMany({
        where: {
          reminderMinutesBefore: { not: null },
          reminderEmailSentAt: null,
          startAt: { gt: now },
        },
        orderBy: { startAt: 'asc' },
        take: BATCH_SIZE,
        include: {
          tenant: { select: { name: true } },
          createdBy: {
            include: {
              user: {
                select: {
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });

      for (const entry of entries) {
        const minutesBefore = entry.reminderMinutesBefore;
        if (minutesBefore == null) {
          continue;
        }

        const remindAt = new Date(
          entry.startAt.getTime() - minutesBefore * 60_000,
        );
        if (now < remindAt) {
          continue;
        }

        const recipientEmail = entry.createdBy?.user.email;
        if (!recipientEmail) {
          this.logger.warn(
            `Skipping calendar reminder for entry ${entry.id}: no creator email`,
          );
          await this.prisma.calendarEntry.update({
            where: { id: entry.id },
            data: { reminderEmailSentAt: now },
          });
          continue;
        }

        try {
          const appUrl = this.config.get<string>(
            'APP_URL',
            'http://localhost:4300',
          );

          await this.email.sendCalendarReminderEmail(recipientEmail, {
            recipientName: displayName(
              entry.createdBy!.user.firstName,
              entry.createdBy!.user.lastName,
              recipientEmail,
            ),
            tenantName: entry.tenant.name,
            title: entry.title,
            entryType:
              getCalendarEntryTypeLabel(entry.type) ?? entry.type,
            category:
              getCalendarCategoryLabel(entry.category) ?? entry.category,
            startsAtLabel: formatEventDate(entry.startAt, entry.allDay),
            endsAtLabel: formatEventDate(entry.endAt, entry.allDay),
            allDay: entry.allDay,
            location: entry.location,
            description: entry.description,
            minutesBefore,
            calendarUrl: `${appUrl}/dashboard/calendar`,
          });

          await this.prisma.calendarEntry.update({
            where: { id: entry.id },
            data: { reminderEmailSentAt: now },
          });

          this.logger.log(
            `Calendar reminder emailed for entry ${entry.id} to ${recipientEmail}`,
          );
        } catch (error) {
          const detail =
            error instanceof Error ? error.message : 'Unknown email error';
          this.logger.error(
            `Failed to send calendar reminder for entry ${entry.id}: ${detail}`,
          );
        }
      }
    } finally {
      this.processing = false;
    }
  }
}
