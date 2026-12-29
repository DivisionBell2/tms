import { forwardJson } from '$lib/server/proxy';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PUT } from './+server';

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

describe('PUT /api/test-cases/tc1/steps', () => {
    it('пересылает тело запроса методом PUT', async () => {
        const request = new Request('http://localhost/api/test-cases/tc1/steps', {
            method: 'PUT',
            body: JSON.stringify({ title: 'Smoke' })
        });

        await PUT({ request, cookies, params: { id: 'tc1' } } as never);

        expect(forward).toHaveBeenCalledWith('/test-cases/tc1/steps', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'Smoke' })
        },
            cookies
        );
    });
});