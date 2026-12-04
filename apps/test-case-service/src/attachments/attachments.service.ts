import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AttachTestCaseFileRequestDto, DetachTestCaseFileRequestDto, ListTestCaseAttachmentLinksRequestDto, TestCaseAttachmentLinkDto } from "@tms/contracts";
import { TestCaseAttachment } from "../generated/prisma/client";

@Injectable()
export class AttachmentsService {
    constructor(private readonly prisma: PrismaService) {}

    private toDto(row: TestCaseAttachment): TestCaseAttachmentLinkDto {
        return {
            id: row.id,
            testCaseId: row.testCaseId,
            fileId: row.fileId,
            createdAt: row.createdAt.toISOString()
        }
    }

    private async assetTestCaseExists(testCaseId: string): Promise<void> {
        const row = await this.prisma.testCase.findUnique({ where: { id: testCaseId } });

        if (!row) throw new NotFoundException('Test case not found');
    }

    async list(dto: ListTestCaseAttachmentLinksRequestDto): Promise<TestCaseAttachmentLinkDto[]> {
        await this.assetTestCaseExists(dto.testCaseId);

        const rows = await this.prisma.testCaseAttachment.findMany({
            where: { testCaseId: dto.testCaseId },
            orderBy: { createdAt: 'asc' }
        });

        return rows.map((row) => this.toDto(row));
    }

    async attach(_dto: AttachTestCaseFileRequestDto): Promise<TestCaseAttachmentLinkDto> {
        throw new Error('attach еще не написан');
    }

    async detach(_dto: DetachTestCaseFileRequestDto): Promise<TestCaseAttachmentLinkDto> {
        throw new Error('detach еще не написан');
    }
}