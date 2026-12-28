import { readMessage } from "$lib/http";
import type { ChecklistDto, ListChecklistsResponseDto } from "@tms/contracts";

export interface ChecklistsListDeps {
    request?: typeof fetch;
    pageSize?: number;
}

export interface ChecklistsListController {
    readonly items: ChecklistDto[];
    readonly total: number;
    readonly page: number;
    readonly pageSize: number;
    readonly loading: boolean;
    readonly error: string;
    load: () => Promise<void>;
    setPage: (page: number) => Promise<void>;
    setFilter: (filter: string) => Promise<void>;
    create: (title: string) => Promise<ChecklistDto | null>;
}

export function createChecklistsListController(
    deps: ChecklistsListDeps = {}
): ChecklistsListController {
    const request = deps.request ?? fetch;
    const pageSize = deps.pageSize ?? 20;

    let items = $state<ChecklistDto[]>([]);
    let total = $state(0);
    let page = $state(1);
    let filter = '';
    let loading = $state(false);
    let error = $state('');

    function buildUrl(): string {
        const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });

        if (filter) qs.set('filter', filter);

        return `/api/checklists?${qs.toString()}`;
    }

    async function load(): Promise<void> {
        loading = true;
        error = '';

        try {
            const res = await request(buildUrl());

            if (!res.ok) throw new Error('Не удалось загрузить чек-листы');

            const data = (await res.json()) as ListChecklistsResponseDto;

            items = data.items;
            total = data.total;
        } catch (e) {
            error = e instanceof Error ? e.message : 'Не удалось загрузить чек-листы';
        } finally {
            loading = false;
        }
    }

    async function setPage(next: number): Promise<void> {
        page = next;
        await load();
    }

    async function setFilter(next: string): Promise<void> {
        filter = next.trim();
        page = 1;
        await load();
    }

    async function create(title: string): Promise<ChecklistDto | null> {
        const clean = title.trim();

        if (!clean) return null;

        try {
            const res = await request('/api/checklists', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: title.trim() })
            });

            if (!res.ok) throw new Error(await readMessage(res, 'Не удалось создать чек-лист'));

            return (await res.json()) as ChecklistDto;
        } catch (e) {
            error = e instanceof Error ? e.message : 'Не удалось создать чек-лист';

            return null;
        }
    }

    return {
        get items() {
            return items;
        },
        get total() {
            return total;
        },
        get page() {
            return page;
        },
        get pageSize() {
            return pageSize;
        },
        get loading() {
            return loading;
        },
        get error() {
            return error;
        },
        load,
        setPage,
        setFilter,
        create
    }
}