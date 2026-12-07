import { ConflictException, NotFoundException } from "@nestjs/common";
import { AttachmentsController } from "./attachments.controller";
import { AttachmentsService } from "./attachments.service";

jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {} }));

const row = (overrides: Record<string, unknown> = {}) => ({
    id: 'a1',
    testCaseId: 'tc1',
    fileId: 'f1',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides
});

function setup() {
    const prisma = {
        testCase: { findUnique: jest.fn().mockResolvedValue({ id: 'tc1' }) },
        testCaseAttachment: {
            findMany: jest.fn().mockResolvedValue([]),
            findFirst: jest.fn().mockResolvedValue(row()),
            create: jest.fn().mockResolvedValue(row()),
            delete: jest.fn().mockResolvedValue(row())
        }
    };

    return { prisma, service: new AttachmentsService(prisma as never )};
}

describe('AttachmentsService.list', () => {
    it('читает связки нужного кейса по порядку добавления', async () => {
        const { service, prisma } = setup();

        await service.list({ testCaseId: 'tc1' });

        expect(prisma.testCaseAttachment.findMany).toHaveBeenCalledWith({
            where: { testCaseId: 'tc1' },
            orderBy: { createdAt: 'asc' }
        });
    });

    it('превращает строки БД в DTO с датой-строкой', async () => {
        const { service, prisma } = setup();
        prisma.testCaseAttachment.findMany.mockResolvedValue([row(), row({ id: 'a2', fileId: 'f2' })]);

        const result = await service.list({ testCaseId: 'tc1' });

        expect(result).toEqual([
            { id: 'a1', testCaseId: 'tc1', fileId: 'f1', createdAt: '2026-01-01T00:00:00.000Z' },
            { id: 'a2', testCaseId: 'tc1', fileId: 'f2', createdAt: '2026-01-01T00:00:00.000Z' },
        ]);
    });

    it('для несуществующего кейса бросает NotFound и не ходит в таблицу вложений', async () => {
        const { service, prisma } = setup();
        prisma.testCase.findUnique.mockResolvedValue(null);

        await expect(service.list({ testCaseId: 'nope' })).rejects.toThrow(NotFoundException);
        expect(prisma.testCaseAttachment.findMany).not.toHaveBeenCalled();
    });
});

describe('AttachmentsService.attach', () => {
    it('создает связку кейс - файл', async () => {
        const { service, prisma } = setup();
        prisma.testCaseAttachment.findFirst.mockResolvedValue(null);

        await service.attach({ testCaseId: 'tc1', fileId: 'f1' });

        expect(prisma.testCaseAttachment.create).toHaveBeenCalledWith({
            data: { testCaseId: 'tc1', fileId: 'f1' }
        });
    });

    it('возвращает созданную связку как DTO', async () => {
        const { service, prisma } = setup();
        prisma.testCaseAttachment.findFirst.mockResolvedValue(null);

        const result = await service.attach({ testCaseId: 'tc1', fileId: 'f1' });

        expect(result).toEqual({
            id: 'a1',
            testCaseId: 'tc1',
            fileId: 'f1',
            createdAt: '2026-01-01T00:00:00.000Z'
        });
    });

    it('для несуществующего кейса бросает NotFound и ничего не создает', async () => {
        const { service, prisma } = setup();
        prisma.testCase.findUnique.mockResolvedValue(null);
        prisma.testCaseAttachment.findFirst.mockResolvedValue(null);

        await expect(service.attach({ testCaseId: 'nope', fileId: 'f1' })).rejects.toThrow(NotFoundException);
        await expect(prisma.testCaseAttachment.create).not.toHaveBeenCalled();
    });

    it('нельзя привязать один и тот же файл к одному кейсу дважды', async () => {
        const { service, prisma } = setup();
        prisma.testCaseAttachment.findFirst.mockResolvedValue(row());

        await expect(service.attach({ testCaseId: 'tc1', fileId: 'f1' })).rejects.toThrow(new ConflictException('File already attached'));
        expect(prisma.testCaseAttachment.create).not.toHaveBeenCalled();
    });
});

describe('AttachmentsService.detach', () => {
    it('ищет вложение по паре id + testCaseId', async () => {
        const { service, prisma } = setup();

        await service.detach({ id: 'a1', testCaseId: 'tc1' });

        expect(prisma.testCaseAttachment.findFirst).toHaveBeenCalledWith({
            where: { id: 'a1', testCaseId: 'tc1' }
        });
    });

    it('удаляет связку и возвращает ее, чтобы вызывающий знал fileId', async () => {
        const { service, prisma } = setup();

        const result = await service.detach({ id: 'a1', testCaseId: 'tc1' });

        expect(prisma.testCaseAttachment.delete).toHaveBeenCalledWith({ where: { id: 'a1' } });
        expect(result.fileId).toBe('f1');
    });

    it('если вложение чужого кейса - бросает NotFound и ничего не удаляет', async () => {
        const { service, prisma } = setup();
        prisma.testCaseAttachment.findFirst.mockResolvedValue(null);

        await expect(service.detach({ id: 'a1', testCaseId: 'other' })).rejects.toThrow(NotFoundException);
        expect(prisma.testCaseAttachment.delete).not.toHaveBeenCalled();
    });
});