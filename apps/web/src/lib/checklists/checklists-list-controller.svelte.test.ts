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
    })
});