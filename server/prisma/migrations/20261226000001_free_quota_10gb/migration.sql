ALTER TABLE "users" ALTER COLUMN "storageQuota" SET DEFAULT 10737418240;
UPDATE "users" SET "storageQuota" = 10737418240
WHERE "storageQuota" = 549755813888
  AND "id" NOT IN (SELECT "userId" FROM "subscriptions" WHERE "status" = 'ACTIVE');
