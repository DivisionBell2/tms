import type { ChecklistDto } from "@tms/contracts";
import { vi } from "vitest";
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