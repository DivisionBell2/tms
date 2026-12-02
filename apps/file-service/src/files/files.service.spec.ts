import { join } from "node:path";
import { rm } from 'node:fs/promises';
import { resolveStorageDir } from "../storage-path";
import { FilesService } from "./files.service";
import { Logger } from "@nestjs/common";

jest.mock('../prisma/prisma.service', () => ({ PrismaService: class { } }));
jest.mock('node:fs/promises');

const stored = (path: string) => join(resolveStorageDir(), path);

function setup() {
    const prisma = {
        file: {
            findMany: jest.fn().mockResolvedValue([]),
            deleteMany: jest.fn().mockResolvedValue({ count: 0 })
        }
    }

    return { prisma, service: new FilesService(prisma as never) };
}

const row = (overrides: Record<string, unknown> = {}) => ({
    id: 'f1',
    ownerId: 'u1',
    filename: 'report.pdf',
    mime: 'application/pdf',
    size: 5,
    path: 'f1',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides
});

describe('FileService.deleteMany', () => {
    beforeEach(() => jest.mocked(rm).mockClear());

    it('с пустым списком ничего не трогает', async () => {
        const { service, prisma } = setup();

        const result = await service.deleteMany({ fileIds: [] });

        expect(result).toEqual({ deleted: 0 });
        expect(prisma.file.findMany).not.toHaveBeenCalled();
        expect(prisma.file.deleteMany).not.toHaveBeenCalled();
    });

    it('ищет в БД только запрошенные id', async () => {
        const { service, prisma } = setup();

        await service.deleteMany({ fileIds: ['f1', 'f2'] });

        expect(prisma.file.findMany).toHaveBeenCalledWith({ where: { id: { in: ['f1', 'f2'] } } })
    });

    it('удаляет файл с диска и строку из БД', async () => {
        const { service, prisma } = setup();
        prisma.file.findMany.mockResolvedValue([{ id: 'f1', path: 'f1' }]);

        await service.deleteMany({ fileIds: ['f1'] });

        expect(rm).toHaveBeenCalledWith(stored('f1'), { force: true });
        expect(prisma.file.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['f1'] } } });
    });

    it('возвращает сколько файлов реально было', async () => {
        const { service, prisma } = setup();
        prisma.file.findMany.mockResolvedValue([{ id: 'f1', path: 'f1' }]);

        const result = await service.deleteMany({ fileIds: ['f1', 'already-gone'] });

        expect(result).toEqual({ deleted: 1 });
    });

    it('повторный вызов для уже удаленных файлов - не ошибка', async () => {
        const { service } = setup();

        await expect(service.deleteMany({ fileIds: ['gone'] })).resolves.toEqual({ deleted: 0 });
    });

    it('не пытается удалять "папку", если у строки путсой path', async () => {
        const { service, prisma } = setup();
        prisma.file.findMany.mockResolvedValue([{ id: 'f1', path: '' }]);

        await service.deleteMany({ fileIds: ['f1'] });

        expect(rm).not.toHaveBeenCalled();
        expect(prisma.file.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['f1'] } } });
    });
});

describe('FilesService.upload и getMeta: имя файла', () => {
    function setupUpload() {
        const prisma = {
            file: {
                create: jest.fn().mockResolvedValue(row({ path: '' })),
                update: jest.fn().mockResolvedValue(row()),
                findUnique: jest.fn().mockResolvedValue(row())
            }
        };

        return { prisma, service: new FilesService(prisma as never) };
    }

    beforeEach(() => jest.mocked(rm).mockClear());

    afterEach(() => jest.restoreAllMocks());

    const dto = {
        ownerId: 'u1',
        filename: 'report.pdf',
        mime: 'application/pdf',
        dataBase64: Buffer.from('hello').toString('base64')
    }

    it('upload записывает имя файла в БД', async () => {
        const { service, prisma } = setupUpload();

        await service.upload(dto);

        expect(prisma.file.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ filename: 'report.pdf', ownerId: 'u1', size: 5 })
        });
    });

    it('upload возвращает имя файла в метаданных', async () => {
        const { service } = setupUpload();

        const meta = await service.upload(dto);

        expect(meta.filename).toEqual('report.pdf');
    });

    it('getMeta отдает сохраненное имя', async () => {
        const { service } = setupUpload();

        const meta = await service.getMeta({ fileId: 'f1' });

        expect(meta).toEqual({
            id: 'f1',
            ownerId: 'u1',
            filename: 'report.pdf',
            mime: 'application/pdf',
            size: 5,
            createdAt: '2026-01-01T00:00:00.000Z'
        });
    });

    it('предупреждает, сколько файлов не нашлось', async () => {
        const { service, prisma } = setup();
        const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
        
        prisma.file.findMany.mockResolvedValue([{ id: 'f1', path: 'f1' }]);

        await service.deleteMany({ fileIds: ['f1', 'f2'] });

        expect(warn).toHaveBeenCalledWith('Файлы не найдены: 1');
    });

    it('не пишет предупреждение, если нашлись все файлы', async () => {
        const { service, prisma } = setup();
        const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();

        prisma.file.findMany.mockResolvedValue([
            { id: 'f1', path: 'f1' },
            { id: 'f2', path: 'f2' },
        ]);

        await service.deleteMany({ fileIds: ['f1', 'f2' ] });

        expect(warn).not.toHaveBeenCalled();
    });
});