import 'reflect-metadata';
import { PATTERN_METADATA } from '@nestjs/microservices/constants';
import { CMD_TEST_CASE_ATTACHMENT_ATTACH, CMD_TEST_CASE_ATTACHMENT_DETACH, CMD_TEST_CASE_ATTACHMENT_LIST } from '@tms/contracts';
import { AttachmentsController } from './attachments.controller';

jest.mock('./attachments.service', () => ({ AttachmentsService: class {} }));

const patternOf = (method: keyof AttachmentsController) =>
    Reflect.getMetadata(PATTERN_METADATA, AttachmentsController.prototype[method]);

describe('AttachmentsController', () => {
    it.each([['list', CMD_TEST_CASE_ATTACHMENT_LIST]] as const) (
        'метод %s слушает сообщение %s',
        (method, pattern) => {
            expect(patternOf(method)).toEqual([pattern]);
        }
    );

    it.each(['list'] as const)('метод %s передает payload сервису', (method) => {
        const service = { list: jest.fn() };
        const controller = new AttachmentsController(service as never);
        const dto = { testCaseId: 'tc1' } as never;

        controller[method](dto);

        expect(service[method]).toHaveBeenCalledWith(dto);
    });

    it.each([
        ['list', CMD_TEST_CASE_ATTACHMENT_LIST],
        ['attach', CMD_TEST_CASE_ATTACHMENT_ATTACH]
    ] as const)('метод %s слушает сообщение %s', (method, pattern) => {
        expect(patternOf(method)).toEqual([pattern]);
    });

    it.each([
        ['list', CMD_TEST_CASE_ATTACHMENT_LIST],
        ['attach', CMD_TEST_CASE_ATTACHMENT_ATTACH],
        ['detach', CMD_TEST_CASE_ATTACHMENT_DETACH]
    ] as const)('метод %s слушает сообщение %s', (method, pattern) => {
        expect(patternOf(method)).toEqual([pattern]);
    });

    it.each(['list', 'attach', 'detach'] as const)('метод %s передает payload сервису', (method) => {
        const service = { list: jest.fn(), attach: jest.fn(), detach: jest.fn() };
        const controller = new AttachmentsController(service as never);
        const dto = { testCaseId: 'tc1' } as never;

        controller[method](dto);

        expect(service[method]).toHaveBeenCalledWith(dto);
    });
});