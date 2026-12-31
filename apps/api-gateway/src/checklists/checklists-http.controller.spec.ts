import { defer, of, throwError } from "rxjs";
import { ChecklistsHttpController } from "./checklists-http.controller";
import { CMD_CHECKLIST_CREATE, CMD_CHECKLIST_LIST, CMD_USER_GET_BY_ID } from "@tms/contracts";

type Replies = Record<string, (payload: any) => unknown>;

const checklist = (overrides: Record<string, unknown> = {}) => ({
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

    return { send, controller: new ChecklistsHttpController({ send } as never)};
}

const req = { userId: 'u1' };

describe('POST create', () => {
    const happy = (): Replies => ({
        [CMD_USER_GET_BY_ID]: () => ({ id: 'u1', email: 'a@a.ru', displayName: 'Анна' }),
        [CMD_CHECKLIST_CREATE]: (dto) => checklist(dto)
    });

    it('спрашивает у auth-service текущего пользователя', async () => {
        const { controller, send } = setup(happy());

        await controller.create(req, { title: 'Smoke' });

        expect(send).toHaveBeenNthCalledWith(1, CMD_USER_GET_BY_ID, { userId: 'u1' });
    });

    it('отправляет в сервис название, id и имя автора', async () => {
        const { controller, send } = setup(happy());

        await controller.create(req, { title: 'Smoke' });

        expect(send).toHaveBeenNthCalledWith(2, CMD_CHECKLIST_CREATE, {
            title: 'Smoke',
            authorId: 'u1',
            authorName: 'Анна'
        });
    });

    it('не дает подменить автора через тело запроса', async () => {
        const { controller, send } = setup(happy());
        const body = { title: 'Smoke', authorId: 'hacker', authorName: 'Хакер' } as never;

        await controller.create(req, body);

        expect(send).toHaveBeenNthCalledWith(2, CMD_CHECKLIST_CREATE, expect.objectContaining({
            authorId: 'u1',
            authorName: 'Анна'
        }));
    });

    it('возвращает ответ сервиса', async () => {
        const { controller } = setup(happy());

        await expect(controller.create(req, { title: 'Smoke' })).resolves.toEqual(
            checklist({ title: 'Smoke', authorId: 'u1', authorName: 'Анна' })
        );
    });

    it('если auth-service не нашел пользователя, имя автора пустое', async () => {
        const { controller, send } = setup({ ...happy(), [CMD_USER_GET_BY_ID]: () => null });

        await controller.create(req, { title: 'Smoke' });

        expect(send).toHaveBeenNthCalledWith(2, CMD_CHECKLIST_CREATE, expect.objectContaining({
            authorName: ''
        }));
    });
});

describe('GET list', () => {
    const happy = (): Replies => ({
        [CMD_CHECKLIST_LIST]: (dto) => ({ items: [], total: 0, page: dto.page, pageSize: dto.pageSize })
    });

    it('без параметров просит первую страницу по 20', async () => {
        const { controller, send } = setup(happy());

        await controller.list();

        expect(send).toHaveBeenCalledWith(CMD_CHECKLIST_LIST, { page: 1, pageSize: 20 });
    });

    it('превращает строки в числа и обрезает поиск', async () => {
        const { controller, send } = setup(happy());

        await controller.list('2', '50', ' login ');

        expect(send).toHaveBeenCalledWith(CMD_CHECKLIST_LIST, { page: 2, pageSize: 50, filter: 'login' });
    });

    it('мусор в номере страницы превращает в значения по-умолчанию', async () => {
        const { controller, send } = setup(happy());

        await controller.list('abc', 'x', ' ');

        expect(send).toHaveBeenCalledWith(CMD_CHECKLIST_LIST, { page: 1, pageSize: 20 });
    });

    it('возвращает ответ сервиса', async () => {
        const { controller } = setup(happy());

        await expect(controller.list('3', '10')).resolves.toEqual({
            items: [],
            total: 0,
            page: 3,
            pageSize: 10
        });
    });
});