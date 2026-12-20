export type DateOp = '' | 'eq' | 'gte' | 'lte';

export interface DateBounds {
    from?: string;
    to?: string;
}

export const DATE_OP_OPTIONS: { value: DateOp; label: string }[] = [
    { value: '', label: '- не фильтровать' },
    { value: 'eq', label: '= точно' },
    { value: 'gte', label: '>= не раньше' },
    { value: 'lte', label: '<= не позже' },
];

export function dateBounds(op: DateOp, date: string): { from?: string; to?: string } {
    if (!op || !date) return {};

    const [y, m, d] = date.split('-').map(Number);

    const start = new Date(y, m - 1, d);
    const next = new Date(y, m - 1, d + 1);
    const endOfDay = new Date(next.getTime() - 1);

    if (op === 'eq') {
        return { from: start.toISOString(), to: endOfDay.toISOString() }
    }

    if (op === 'gte') {
        return { from: start.toISOString() };
    }

    if (op === 'lte') {
        return { to: endOfDay.toISOString() };
    }

    return {};
}