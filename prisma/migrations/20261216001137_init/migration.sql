-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'OWNER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "count" INTEGER NOT NULL,
    "resetAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Guest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "anonymizedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reference" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "origin" TEXT NOT NULL DEFAULT 'WEBSITE',
    "paymentStatus" TEXT NOT NULL DEFAULT 'UNPAID',
    "arrival" TEXT NOT NULL,
    "departure" TEXT NOT NULL,
    "adults" INTEGER NOT NULL,
    "children" INTEGER NOT NULL DEFAULT 0,
    "guestId" TEXT NOT NULL,
    "guestMessage" TEXT,
    "internalNotes" TEXT,
    "statusReason" TEXT,
    "consentAt" DATETIME,
    "holdExpiresAt" DATETIME,
    "confirmedAt" DATETIME,
    "closedAt" DATETIME,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Booking_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BookingPrice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "nights" INTEGER NOT NULL,
    "accommodationCents" INTEGER NOT NULL,
    "cleaningCents" INTEGER NOT NULL,
    "touristTaxCents" INTEGER NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "depositPercent" INTEGER NOT NULL,
    "depositCents" INTEGER NOT NULL,
    "balanceCents" INTEGER NOT NULL,
    "breakdown" JSONB NOT NULL,
    "isDemoPricing" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "BookingPrice_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OccupiedNight" (
    "night" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT,
    "blockedDateId" TEXT,
    CONSTRAINT "OccupiedNight_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OccupiedNight_blockedDateId_fkey" FOREIGN KEY ("blockedDateId") REFERENCES "BlockedDate" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BlockedDate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "reason" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SeasonalRate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "season" TEXT NOT NULL,
    "pricePerNightCents" INTEGER NOT NULL,
    "minNights" INTEGER NOT NULL DEFAULT 1,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "recurring" BOOLEAN NOT NULL DEFAULT true,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "IcalSource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'AIRBNB',
    "urlEncrypted" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "syncStartedAt" DATETIME,
    "lastSyncAt" DATETIME,
    "lastSuccessAt" DATETIME,
    "lastStatus" TEXT,
    "lastMessage" TEXT,
    "emptyReads" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ExternalEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "externalKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'RESERVATION',
    "summary" TEXT,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExternalEvent_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "IcalSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IcalFeed" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "targetPlatform" TEXT NOT NULL DEFAULT 'AIRBNB',
    "nonce" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastReadAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rotatedAt" DATETIME
);

-- CreateTable
CREATE TABLE "SyncLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "trigger" TEXT NOT NULL,
    "created" INTEGER NOT NULL DEFAULT 0,
    "updated" INTEGER NOT NULL DEFAULT 0,
    "removed" INTEGER NOT NULL DEFAULT 0,
    "conflicts" INTEGER NOT NULL DEFAULT 0,
    "message" TEXT,
    "durationMs" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SyncLog_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "IcalSource" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PropertySettings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "ownerEmail" TEXT,
    "maxGuests" INTEGER NOT NULL DEFAULT 6,
    "checkInTime" TEXT NOT NULL DEFAULT '16:00',
    "checkOutTime" TEXT NOT NULL DEFAULT '10:00',
    "cleaningFeeCents" INTEGER NOT NULL DEFAULT 0,
    "cleaningMandatory" BOOLEAN NOT NULL DEFAULT false,
    "touristTaxPerAdultCents" INTEGER NOT NULL DEFAULT 0,
    "depositPercent" INTEGER NOT NULL DEFAULT 30,
    "minNights" INTEGER NOT NULL DEFAULT 2,
    "bookingHorizonMonths" INTEGER NOT NULL DEFAULT 18,
    "holdHours" INTEGER NOT NULL DEFAULT 48,
    "syncIntervalMinutes" INTEGER NOT NULL DEFAULT 60,
    "demoPricing" BOOLEAN NOT NULL DEFAULT true,
    "retentionMonths" INTEGER NOT NULL DEFAULT 36,
    "legalName" TEXT,
    "legalAddress" TEXT,
    "legalRegistration" TEXT,
    "hostingProvider" TEXT,
    "mediatorInfo" TEXT,
    "cancellationPolicy" TEXT,
    "welcomeAddress" TEXT,
    "welcomeArrival" TEXT,
    "welcomeRules" TEXT,
    "welcomeDeparture" TEXT,
    "welcomeContacts" TEXT,
    "wifiName" TEXT,
    "wifiPasswordEncrypted" TEXT,
    "keyBoxCodeEncrypted" TEXT,
    "welcomeVisibleDaysBefore" INTEGER NOT NULL DEFAULT 3,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "stripeSessionId" TEXT,
    "stripePaymentId" TEXT,
    "amountCents" INTEGER NOT NULL,
    "refundedCents" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PROCESSING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Payment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StripeEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "processedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "EmailLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT,
    "recipient" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "error" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailLog_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ContactMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "StayLogistics" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "arrivalTime" TEXT,
    "departureTime" TEXT,
    "preparation" TEXT NOT NULL DEFAULT 'TODO',
    "instructions" TEXT,
    CONSTRAINT "StayLogistics_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CleaningTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "logisticsId" TEXT,
    "doneAt" DATETIME,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "CleaningTask_logisticsId_fkey" FOREIGN KEY ("logisticsId") REFERENCES "StayLogistics" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LinenInventory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "minimum" INTEGER NOT NULL DEFAULT 0,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Inspection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "logisticsId" TEXT,
    "inspectedOn" TEXT NOT NULL,
    "equipmentOk" BOOLEAN NOT NULL DEFAULT true,
    "observations" TEXT,
    "photos" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Inspection_logisticsId_fkey" FOREIGN KEY ("logisticsId") REFERENCES "StayLogistics" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaintenanceIssue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" DATETIME
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

-- CreateIndex
CREATE INDEX "Guest_email_idx" ON "Guest"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_reference_key" ON "Booking"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_idempotencyKey_key" ON "Booking"("idempotencyKey");

-- CreateIndex
CREATE INDEX "Booking_status_arrival_idx" ON "Booking"("status", "arrival");

-- CreateIndex
CREATE INDEX "Booking_arrival_departure_idx" ON "Booking"("arrival", "departure");

-- CreateIndex
CREATE UNIQUE INDEX "BookingPrice_bookingId_key" ON "BookingPrice"("bookingId");

-- CreateIndex
CREATE INDEX "OccupiedNight_bookingId_idx" ON "OccupiedNight"("bookingId");

-- CreateIndex
CREATE INDEX "OccupiedNight_blockedDateId_idx" ON "OccupiedNight"("blockedDateId");

-- CreateIndex
CREATE INDEX "BlockedDate_startDate_endDate_idx" ON "BlockedDate"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "SeasonalRate_startDate_endDate_idx" ON "SeasonalRate"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "ExternalEvent_startDate_endDate_idx" ON "ExternalEvent"("startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "ExternalEvent_sourceId_externalKey_key" ON "ExternalEvent"("sourceId", "externalKey");

-- CreateIndex
CREATE UNIQUE INDEX "IcalFeed_nonce_key" ON "IcalFeed"("nonce");

-- CreateIndex
CREATE INDEX "SyncLog_sourceId_createdAt_idx" ON "SyncLog"("sourceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_stripeSessionId_key" ON "Payment"("stripeSessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_stripePaymentId_key" ON "Payment"("stripePaymentId");

-- CreateIndex
CREATE INDEX "Payment_bookingId_idx" ON "Payment"("bookingId");

-- CreateIndex
CREATE INDEX "EmailLog_createdAt_idx" ON "EmailLog"("createdAt");

-- CreateIndex
CREATE INDEX "ContactMessage_createdAt_idx" ON "ContactMessage"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StayLogistics_bookingId_key" ON "StayLogistics"("bookingId");

-- CreateIndex
CREATE INDEX "CleaningTask_logisticsId_position_idx" ON "CleaningTask"("logisticsId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "LinenInventory_label_key" ON "LinenInventory"("label");

-- CreateIndex
CREATE INDEX "Inspection_inspectedOn_idx" ON "Inspection"("inspectedOn");

-- CreateIndex
CREATE INDEX "MaintenanceIssue_status_idx" ON "MaintenanceIssue"("status");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");
