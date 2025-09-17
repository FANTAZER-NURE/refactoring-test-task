-- CreateEnum
CREATE TYPE "LogSeverity" AS ENUM ('debug', 'info', 'warning', 'error', 'critical');

-- CreateTable
CREATE TABLE "Lead" (
    "id" SERIAL NOT NULL,
    "fb_token" TEXT,
    "pixel" TEXT,
    "link_id" TEXT,
    "api_token" TEXT,
    "fullPhone" TEXT,
    "funnel" TEXT,
    "offerId" TEXT,
    "flowId" TEXT,
    "buyerId" TEXT,
    "source" TEXT,
    "fname" TEXT,
    "lname" TEXT,
    "email" TEXT,
    "ip" TEXT,
    "buyer" TEXT,
    "domain" TEXT,
    "country" TEXT,
    "iso" TEXT,
    "language" TEXT,
    "utm_source" TEXT,
    "clickid" TEXT,
    "utm_campaign" TEXT,
    "utm_content" TEXT,
    "adsetName" TEXT,
    "adName" TEXT,
    "deviceInfoId" INTEGER,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FBData" (
    "id" TEXT NOT NULL,
    "em" TEXT,
    "fn" TEXT,
    "ln" TEXT,
    "ph" TEXT,
    "country" TEXT,
    "client_ip_address" TEXT,
    "client_user_agent" TEXT,
    "fbc" TEXT,
    "fbp" TEXT,
    "external_id" TEXT,
    "leadId" INTEGER,

    CONSTRAINT "FBData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversionEvent" (
    "id" SERIAL NOT NULL,
    "currency" TEXT,
    "value" DOUBLE PRECISION,
    "content_name" TEXT,
    "content_category" TEXT,
    "content_type" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leadId" INTEGER NOT NULL,

    CONSTRAINT "ConversionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeviceInfo" (
    "id" SERIAL NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deviceType" TEXT,
    "userAgent" TEXT,
    "os" TEXT,
    "osVersion" TEXT,
    "browser" TEXT,
    "browserVersion" TEXT,
    "ip" TEXT,
    "language" TEXT,

    CONSTRAINT "DeviceInfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Logs" (
    "id" SERIAL NOT NULL,
    "message" TEXT,
    "severity" "LogSeverity",
    "context" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leadId" INTEGER,
    "fBDataId" TEXT,
    "conversionEventId" INTEGER,

    CONSTRAINT "Logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TelegramSubscriber" (
    "id" SERIAL NOT NULL,
    "chatId" TEXT NOT NULL,
    "name" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TelegramSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FBData_leadId_key" ON "FBData"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "ConversionEvent_leadId_key" ON "ConversionEvent"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "TelegramSubscriber_chatId_key" ON "TelegramSubscriber"("chatId");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_deviceInfoId_fkey" FOREIGN KEY ("deviceInfoId") REFERENCES "DeviceInfo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FBData" ADD CONSTRAINT "FBData_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConversionEvent" ADD CONSTRAINT "ConversionEvent_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logs" ADD CONSTRAINT "Logs_fBDataId_fkey" FOREIGN KEY ("fBDataId") REFERENCES "FBData"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logs" ADD CONSTRAINT "Logs_conversionEventId_fkey" FOREIGN KEY ("conversionEventId") REFERENCES "ConversionEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Logs" ADD CONSTRAINT "Logs_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;
