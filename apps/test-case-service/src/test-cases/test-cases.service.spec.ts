import { NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { TestCasesService } from "./test-cases.service";
import { EVENT_TEST_CASE_DELETED } from "@tms/contracts";

jest.mock('../prisma/prisma.service', () => ({ PrismaService: class {}}));

function setup() {
    const prisma = {
        testCase: {
            findUnique: jest.fn().mockResolvedValue({ id: 'tc1' }),
            delete: jest.fn().mockResolvedValue({ id: 'tc1' })
        },
        testCaseAttachment: {
            findMany: jest.fn().mockResolvedValue([])
        }
    };
    const nats = { emit: jest.fn() };

    return { prisma, nats, service: new TestCasesService(prisma as never, nats as never)};
}

describe('TestCasesService.delete', () => {
    it('возвращает { ok: true }', async () => {
        const { service } = setup();

        await expect(service.delete({ id: 'tc1' })).resolves.toEqual({ ok: true });
    });

    it('для несуществующего кейса бросает NotFound и ничего не удаляет и не шлет', async () => {
        const { service, prisma, nats } = setup();
        prisma.testCase.findUnique.mockResolvedValue(null);

        await expect(service.delete({ id: 'nope' })).rejects.toThrow(NotFoundException);
        expect(prisma.testCase.delete).not.toHaveBeenCalled();
        expect(nats.emit).not.toHaveBeenCalled();
    });

    it('после удаления шлет event.test-case.deleted с id кейса и id файлов', async () => {
        const { service, prisma, nats } = setup();
        prisma.testCaseAttachment.findMany.mockResolvedValue([{ fileId: 'f1' }, { fileId: 'f2' }]);

        await service.delete({ id: 'tc1' });

        expect(nats.emit).toHaveBeenCalledWith(EVENT_TEST_CASE_DELETED, { id: 'tc1', fileIds: ['f1', 'f2'] });
    });

    it('читает id файлов ДО удаления кейса, а событие шлет ПОСЛЕ', async () => {
        const { service, prisma, nats } = setup();
        const calls: string[] = [];

        prisma.testCaseAttachment.findMany.mockImplementation(async () => {
            calls.push('findMany');
            return [{ fileId: 'f1' }]
        });

        prisma.testCase.delete.mockImplementation(async () => {
            calls.push('delete');
            return { id: 'tc1' }
        });
        
        nats.emit.mockImplementation(() => {
            calls.push('emit');
        });

        await service.delete({ id: 'tc1' });

        expect(prisma.testCaseAttachment.findMany).toHaveBeenCalledWith({
            where: { testCaseId: 'tc1' },
            select: { fileId: true }
        });

        expect(calls).toEqual(['findMany', 'delete', 'emit']);
    });

    it('если у кейса нет вложений, шлет пстой список fileIds', async () => {
        const { service, nats } = setup();

        await service.delete({ id: 'tc1' });

        expect(nats.emit).toHaveBeenCalledWith(EVENT_TEST_CASE_DELETED, { id: 'tc1', fileIds: [] });
    });

    it('если БД не смогла удалить кейс, событие не шлется', async () => {
        const { service, prisma, nats } = setup();

        prisma.testCase.delete.mockRejectedValue(new Error('db down'));

        await expect(service.delete({ id: 'tc1' })).rejects.toThrow('db down');
        
        expect(nats.emit).not.toHaveBeenCalled();
    });

    it('если nats.emit бросил исключение, кейс все равно счиатется удаленным', async () => {
        const { service, prisma, nats } = setup();

        nats.emit.mockImplementation(() => { throw new Error('nats down'); });

        await expect(service.delete({ id: 'tc1' })).resolves.toEqual({ ok: true });
    });
});