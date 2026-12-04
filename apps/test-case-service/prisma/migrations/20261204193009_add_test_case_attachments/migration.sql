-- CreateTable
CREATE TABLE "test_case_attachments" (
    "id" TEXT NOT NULL,
    "testCaseId" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,

    CONSTRAINT "test_case_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "test_case_attachments_testCaseId_idx" ON "test_case_attachments"("testCaseId");

-- AddForeignKey
ALTER TABLE "test_case_attachments" ADD CONSTRAINT "test_case_attachments_testCaseId_fkey" FOREIGN KEY ("testCaseId") REFERENCES "test_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
