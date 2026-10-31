-- Allow CRM conversation logs to record outbound SMS.

ALTER TYPE "CrmActivityType" ADD VALUE IF NOT EXISTS 'sms';
