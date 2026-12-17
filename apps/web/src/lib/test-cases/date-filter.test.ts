import { describe, expect, it } from "vitest";
import { dateBounds, type DateOp } from "./date-filter";

function local(iso: string): string {
    const d = new Date(iso);
    const p = (n: number, len = 2) => String(n).padStart(len, '0');

    return (
        `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
        `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`
    );
}

describe('dateBounds', () => {
    describe('без фильтра', () => {
        it.each(['', 'eq', 'gte', 'lte'] as DateOp[])('пустая дата при операторое "%s" - фильтра нет', (op) => {
            expect(dateBounds(op, '')).toStrictEqual({});
        });

        it('оператор "не фильтровать" - фильтра нет, даже если дата заполнена', () => {
            expect(dateBounds('', '2026-12-15')).toStrictEqual({})
        });
    });

    describe('= точно', () => {
        it('весь выбранный день: от 00:00:00:000 до 23.59.59.999', () => {
            const { from, to } = dateBounds('eq', '2026-12-15');

            expect(local(from!)).toBe('2026-12-15 00:00:00.000');
            expect(local(to!)).toBe('2026-12-15 23:59:59.999');
        });
    });

    describe('>= не раньше', () => {
        it('начинается с 00:00:00.000 ВЫБРАННОГО дня', () => {
            const { from } = dateBounds('gte', '2026-12-15');

            expect(local(from!)).toBe('2026-12-15 00:00:00.000');
        });

        it('нижняя граница одна: верхней нет', () => {
            const bounds = dateBounds('gte', '2026-12-15');

            expect(Object.keys(bounds)).toStrictEqual(['from']);
        });
    });
});