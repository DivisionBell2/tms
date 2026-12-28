import { describe, expect, it } from "vitest";
import { readMessage } from "./http";

describe('readMessage', () => {
    it('возвращает сообщение из тела ответа', async () => {
        const res = new Response(JSON.stringify({ message: 'test' }), { status: 200 });
        const message = await readMessage(res, 'fallback');

        expect(message).toBe('test');
    });

    it('возвращает fallback, если в теле ответа нет свойства message', async () => {
        const res = new Response(JSON.stringify({}), { status: 200 });
        const message = await readMessage(res, 'fallback');

        expect(message).toBe('fallback');
    });

    it('возвращает fallback, если тело ответа не является JSON', async () => {
        const res = new Response('test', { status: 200 });
        const message = await readMessage(res, 'fallback');

        expect(message).toBe('fallback');
    });
});