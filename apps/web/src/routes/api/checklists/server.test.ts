import { forwardJson } from '$lib/server/proxy';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST, PUT } from './+server';

vi.mock('$lib/server/proxy', async (importOriginal) => ({
    ...(await importOriginal<typeof import('$lib/server/proxy')>()),
    forwardJson: vi.fn()
}));

const forward = vi.mocked(forwardJson);
const cookies = {} as never;

beforeEach(() => {
    forward.mockReset();
    forward.mockResolvedValue(new Response('{}'));
});

describe('GET /api/checklists', () => {
    it('пересылает в gateway строку запроса как есть', async () => {
        const url = new URL('http://localhost/api/checklists?page=2&pageSize=20&filter=login');

        await GET({ url, cookies } as never);

        expect(forward).toHaveBeenCalledWith('/checklists?page=2&pageSize=20&filter=login', {}, cookies);
    });
});

describe('POST /api/checklists', () => {
    it('пересылает тело запроса методом POST', async () => {
        const request = new Request('http://localhost/api/checklists', {
            method: 'POST',
            body: JSON.stringify({ title: 'Smoke' })
        });

        await POST({ request, cookies } as never);

        expect(forward).toHaveBeenCalledWith('/checklists', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'Smoke' })
        },
            cookies
        );
    });

    it('возвращает браузеру ответ помощника без изменений', async () => {
        const answer = new Response('{"id": "c1"}', { status: 201 });
        forward.mockResolvedValueOnce(answer);
        const request = new Request('http://localhost/api/checklists', { method: 'POST', body: '{}' });

        const res = await POST({ request, cookies } as never);

        expect(res).toBe(answer);
    });
});

describe('PUT  /api/checklists/c1', () => {
    it('пересылает тело запроса методом PUT', async () => {
        const request = new Request('http://localhost/api/checklists/c1', {
            method: 'PUT',
            body: JSON.stringify({ title: 'Smoke' })
        });

        await PUT({ request, cookies, params: { id: 'c1' } } as never);

        expect(forward).toHaveBeenCalledWith('/checklists/c1', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'Smoke' })
        },
            cookies
        );
    });
});