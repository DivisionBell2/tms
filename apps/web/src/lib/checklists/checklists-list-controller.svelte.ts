import type { ChecklistDto } from "@tms/contracts";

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
    setPage: ( page: number ) => Promise<void>;
    setFilter: (filter: string) => Promise<void>;
    create: (title: string) => Promise<ChecklistDto | null>;
}

export function createChecklistsListController(
    _deps: ChecklistsListDeps = {}
): ChecklistsListController {
    return {
        get items() {
            return [];
        },
        get total() {
            return 0;
        },
        get page() {
            return 1;
        },
        get pageSize() {
            return 20;
        },
        get loading() {
            return false;
        },
        get error() {
            return '';
        },
        load: async () => {},
        setPage: async () => {},
        setFilter: async () => {},
        create: async () => null,
    }
}