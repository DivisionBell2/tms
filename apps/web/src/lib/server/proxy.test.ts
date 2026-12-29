import { beforeEach, describe, expect, it, vi } from "vitest";
import { gatewayFetch } from "./gateway";
import { forwardJson, jsonBody } from "./proxy";

vi.mock('$lib/server/gateway', () => ({ gatewayFetch: vi.fn() }));

const gateway = vi.mocked(gatewayFetch);
const cookies = {} as never;

function reply(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
    gateway.mockReset();
});

describe('jsonBody', () => {
    it('собирает запрос с JSON-телом', () => {
        expect(jsonBody('PATCH', { a: 1 })).toEqual({
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json'},
            body: '{"a":1}'
        });
    });
});

describe('forwardJson', () => {
    it('передает в gateway путь, параметры запроса и cookie', async () => {
        gateway.mockResolvedValueOnce(reply({}));
        const init = { method: 'DELETE' }

        await forwardJson('/checklists/c1', init, cookies);

        expect(gateway).toHaveBeenCalledWith('/checklists/c1', init, cookies);
    });

    it('возвращает тело и статус gateway как есть', async () => {
        gateway.mockResolvedValueOnce(reply({ id: 'c1' }, 201));

        const res = await forwardJson('/checklists', {}, cookies);

        expect(res.status).toBe(201);
        expect(await res.json()).toEqual({ id: 'c1' });
    });

    it('не прячет ошибку: статус и сообщение доходят до браузера', async () => {
        gateway.mockResolvedValueOnce(reply({ statusCode: 400, message: 'Title is required' }, 400));

        const res = await forwardJson('/chcklists', {}, cookies);

        expect(res.status).toBe(400);
        expect(await res.json()).toEqual({ statusCode: 400, message: 'Title is required' });
    });

    it('если тело не JSON, отдает пустой объект с тем же статусом', async () => {
        gateway.mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }));

        const res = await forwardJson('/checklists', {}, cookies);

        expect(res.status).toBe(502);
        expect(await res.json()).toEqual({});
    });

    it('если gateway недоступен, отвечает 503 с понятным тестом', async () => {
        gateway.mockRejectedValueOnce(new TypeError('fetch failed'));

        const res = await forwardJson('/checklists', {}, cookies);

        expect(res.status).toBe(503);
        expect(await res.json()).toEqual({ message: 'Сервис временно недоступен' });
    });
});