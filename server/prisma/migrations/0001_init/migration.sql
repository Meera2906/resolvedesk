CREATE TABLE IF NOT EXISTS "Ticket" (
  "id"          INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "title"       TEXT NOT NULL CHECK (length(trim("title")) BETWEEN 1 AND 150),
  "description" TEXT NOT NULL CHECK (length(trim("description")) BETWEEN 1 AND 5000),
  "priority"    TEXT NOT NULL CHECK ("priority" IN ('Low','Medium','High')),
  "status"      TEXT NOT NULL DEFAULT 'Open' CHECK ("status" IN ('Open','In Progress','Resolved')),
  "createdAt"   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   DATETIME NOT NULL
);
CREATE INDEX IF NOT EXISTS "Ticket_status_createdAt_idx" ON "Ticket"("status", "createdAt");
