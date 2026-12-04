-- HTML version of an email, kept so a retried message looks the same as the first attempt.
ALTER TABLE "outbox_messages" ADD COLUMN "html" TEXT;
