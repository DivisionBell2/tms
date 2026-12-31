import { defer, of, throwError } from "rxjs";
import { CMD_TEST_CASE_CREATE, CMD_USER_GET_BY_ID } from "@tms/contracts";
import { TestCasesHttpController } from "./test-cases-http.controller";

type Replies = Record<string, (payload: any) => unknown>;

const testCase = (overrides: Record<string, unknown> = {}) => ({
    id: 'c1',
    authorId: 'u1',
    authorName: 'Анна',
    title: 'Smoke',
    description: '',
    preconditions: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
});

function setup(replies: Replies = {}) {
    const send = jest.fn((pattern: string, payload: unknown) => {
        const reply = replies[pattern];

        if (!reply) return throwError(() => new Error(`Нет ответа для ${pattern}`));

        return defer(() => of(reply(payload)));
    });

    return { send, controller: new TestCasesHttpController({ send } as never)};
}

const req = { userId: 'u1' };

describe('POST create', () => {
    const happy = (): Replies => ({
        [CMD_USER_GET_BY_ID]: () => ({ id: 'u1', email: 'a@a.ru', displayName: 'Анна' }),
        [CMD_TEST_CASE_CREATE]: (dto) => testCase(dto)
    });

    it('не дает подменить автора через тело запроса', async () => {
        const { controller, send } = setup(happy());
        const body = { title: 'Smoke', authorId: 'hacker', authorName: 'Хакер' } as never;

        await controller.create(req, body);

        expect(send).toHaveBeenNthCalledWith(2, CMD_TEST_CASE_CREATE, expect.objectContaining({
            authorId: 'u1',
            authorName: 'Анна'
        }));
    });
});