import 'reflect-metadata';
import { PATTERN_HANDLER_METADATA, PATTERN_METADATA } from '@nestjs/microservices/constants';
import { PatternHandler } from '@nestjs/microservices/enums/pattern-handler.enum';
import { CMD_FILE_DELETE_MANY, EVENT_TEST_CASE_DELETED } from '@tms/contracts';
import { FilesController } from './files.controller';

jest.mock('./files.service', () => ({ FilesService: class {}}));

const meta = (key: string, method: keyof FilesController) =>
    Reflect.getMetadata(key, FilesController.prototype[method]);

describe('FilesController: удаление нескольких файлов', () => {
    it('команда cmd.file.delete-many - это MessagePattern (на нее отвечают)', () => {
        expect(meta(PATTERN_METADATA, 'deleteMany')).toEqual([CMD_FILE_DELETE_MANY]);
        expect(meta(PATTERN_HANDLER_METADATA, 'deleteMany')).toBe(PatternHandler.MESSAGE);
    });

    it('обработчик команды передает список сервису и возвращает его ответ', async () => {
        const service = { deleteMany: jest.fn().mockResolvedValue({ deleted: 2 }) };
        const controller = new FilesController(service as never);

        const result = await controller.deleteMany({ fileIds: ['f1', 'f2' ] });

        expect(service.deleteMany).toHaveBeenCalledWith({ fileIds: ['f1', 'f2'] });
        expect(result).toEqual({ deleted: 2 });
    });

    it('событие event.test-case.deleted - это EventPattern (ответа нет)', () => {
        expect(meta(PATTERN_METADATA, 'onTestCaseDeleted')).toEqual([EVENT_TEST_CASE_DELETED]);
        expect(meta(PATTERN_HANDLER_METADATA, 'onTestCaseDeleted')).toBe(PatternHandler.EVENT);
    });

    it('обработчик события берет fileIds из события и удаляет эти файлы', async () => {
        const service = { deleteMany: jest.fn() };
        const controller = new FilesController(service as never);

        controller.onTestCaseDeleted({ id: 'tc1', fileIds: ['f1', 'f2'] });
        expect(service.deleteMany).toHaveBeenCalledWith({ fileIds: ['f1', 'f2'] });
    });
});