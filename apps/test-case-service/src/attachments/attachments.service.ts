import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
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

    private async assertTestCaseExists(testCaseId: string): Promise<void> {
        const row = await this.prisma.testCase.findUnique({ where: { id: testCaseId } });

        if (!row) throw new NotFoundException('Test case not found');
    }

    async list(dto: ListTestCaseAttachmentLinksRequestDto): Promise<TestCaseAttachmentLinkDto[]> {
        await this.assertTestCaseExists(dto.testCaseId);

        const rows = await this.prisma.testCaseAttachment.findMany({
            where: { testCaseId: dto.testCaseId },
            orderBy: { createdAt: 'asc' }
        });

        return rows.map((row) => this.toDto(row));
    }

    async attach(dto: AttachTestCaseFileRequestDto): Promise<TestCaseAttachmentLinkDto> {
        await this.assertTestCaseExists(dto.testCaseId);

        const existing = await this.prisma.testCaseAttachment.findFirst({
            where: { testCaseId: dto.testCaseId, fileId: dto.fileId }
        });

        if (existing) throw new ConflictException('File already attached');

        const row = await this.prisma.testCaseAttachment.create({
            data: { testCaseId: dto.testCaseId, fileId: dto.fileId }
        });

        return this.toDto(row);
    }

    async detach(dto: DetachTestCaseFileRequestDto): Promise<TestCaseAttachmentLinkDto> {
        const existing = await this.prisma.testCaseAttachment.findFirst({
            where: { id: dto.id, testCaseId: dto.testCaseId }
        });

        if (!existing) throw new NotFoundException('Attachment not found');

        await this.prisma.testCaseAttachment.delete({ where: { id: dto.id }});

        return this.toDto(existing);
    }
}