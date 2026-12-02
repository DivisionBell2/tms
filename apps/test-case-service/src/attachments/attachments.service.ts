import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AttachTestCaseFileRequestDto, DetachTestCaseFileRequestDto, ListTestCaseAttachmentLinksRequestDto, TestCaseAttachmentLinkDto } from "@tms/contracts";

@Injectable()
export class AttachmentService {
    constructor(private readonly prisma: PrismaService) {}

    async list(_dto: ListTestCaseAttachmentLinksRequestDto): Promise<TestCaseAttachmentLinkDto[]> {
        throw new Error('list еще не написан');
    }

    async attach(_dto: AttachTestCaseFileRequestDto): Promise<TestCaseAttachmentLinkDto> {
        throw new Error('attach еще не написан');
    }

    async detach(_dto: DetachTestCaseFileRequestDto): Promise<TestCaseAttachmentLinkDto> {
        throw new Error('detach еще не написан');
    }
}