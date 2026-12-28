import type { ChecklistDto } from "@tms/contracts";
import { describe, expect, it, vi } from "vitest";
import { createChecklistsListController } from "./checklists-list-controller.svelte";

function makeChecklist(id: string, overrides: Partial<ChecklistDto> = {}): ChecklistDto {
    return {
        id,
        authorId: 'u1',
        authorName: 'Анна',
        title: `Чек-лист ${id}`,
        description: '',
        preconditions: '',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        ...overrides
    }
}

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status });
}

const emptyPage = { items: [], total: 0, page: 1, pageSize: 20 }

function setup() {
    const request = vi.fn<typeof fetch>(async () => jsonResponse(emptyPage));
    const list = createChecklistsListController({ request });

    return { list, request };
}

describe('load', () => {
    it('просит первую страницу по 20 штук', async () => {
        const { list, request } = setup();

        await list.load();

        expect(request).toHaveBeenCalledWith('/api/checklists?page=1&pageSize=20')
    });

    it('кладет полученные чек-листы и общее количество', async () => {
        const { list, request } = setup();
        request.mockResolvedValueOnce(
            jsonResponse({ items: [makeChecklist('c1'), makeChecklist('c2')], total: 42, page: 1, pageSize: 20 })
        );

        await list.load();

        expect(list.items.map((c) => c.id)).toEqual(['c1', 'c2']);
        expect(list.total).toBe(42);
    });

    it('при ошибке сервера пишет сообщение и не трогает список', async () => {
        const { list, request } = setup();
        request.mockResolvedValueOnce(jsonResponse({}, 500));

        await list.load();

        expect(list.error).toBe('Не удалось загрузить чек-листы');
        expect(list.items).toEqual([]);
    });

    it('при обрыве сети не падает, а пишет ошибку', async () => {
        const { list, request } = setup();
        request.mockRejectedValueOnce(new TypeError('fetch failed'));

        await list.load();

        expect(list.error).not.toBe('');
    });

    it('пока идет запрос, loading = true, потом false', async () => {
        const { list, request } = setup();
        let finish: (res: Response) => void = () => {};

        request.mockImplementationOnce(
            () => new Promise<Response>((resolve) => {
                finish = resolve;
            })
        );

        const pending = list.load();
        expect(list.loading).toBe(true);

        finish(jsonResponse(emptyPage));
        await pending;
        expect(list.loading).toBe(false);
    });
});

describe('setPage', () => {
    it('запоминает страницу и грузит ее', async () => {
        const { list, request } = setup();

        await list.setPage(3);

        expect(list.page).toBe(3);
        expect(request).toHaveBeenLastCalledWith('/api/checklists?page=3&pageSize=20');
    });
});

describe('setFilter', () => {
    it('ищет по обрезанному тексту и возвращается на первую страницу', async () => {
        const { list, request } = setup();
        await list.setPage(3);

        await list.setFilter('  login ');
        expect(list.page).toBe(1);
        expect(request).toHaveBeenLastCalledWith('/api/checklists?page=1&pageSize=20&filter=login');
    });

    it('пустой поиск не попадает в адрес', async () => {
        const { list, request } = setup();
        await list.setFilter('login');
        await list.setFilter('   ');

        expect(request).toHaveBeenLastCalledWith('/api/checklists?page=1&pageSize=20');
    });
});

describe('create', () => {
    it('шлет POST с обрезанным названием', async () => {
        const { list, request } = setup();
        request.mockResolvedValueOnce(jsonResponse(makeChecklist('new'), 201));

        await list.create('  Smoke  ');

        expect(request).toHaveBeenCalledWith('/api/checklists', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'Smoke' })
        });
    });

    it('возвращает созданный чек-лист', async () => {
        const { list, request } = setup();
        request.mockResolvedValueOnce(jsonResponse(makeChecklist('new'), 201));

        const created = await list.create('Smoke');

        expect(created?.id).toBe('new');
    });

    it('пустое назваие не отправляет и возвращает null', async () => {
        const { list, request } = setup();

        const created = await list.create('   ');

        expect(created).toBeNull();
        expect(request).not.toHaveBeenCalled();
    });

    it('при отказе показыавает сообщение сервера и возвращает null', async () => {
        const { list, request } = setup();
        request.mockResolvedValueOnce(jsonResponse({ message: 'Title is required' }, 400));

        const created = await list.create('x');

        expect(created).toBeNull();
        expect(list.error).toBe('Title is required');
    });

    it('без сообщения сервера пишет текст по-умолчанию', async () => {
        const { list, request } = setup();
        request.mockResolvedValueOnce(jsonResponse({}, 500));

        await list.create('x');

        expect(list.error).toBe('Не удалось создать чек-лист');
    });
});