import { describe, expect, it } from "vitest";
import { DATE_OP_OPTIONS as DATE_OP_OPTIONS, dateBounds, type DateOp } from "./date-filter";

function local(iso: string): string {
    const d = new Date(iso);
    const p = (n: number, len = 2) => String(n).padStart(len, '0');

    return (
        `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
        `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`
    );
}

const moment = new Date(2026, 11, 15, 10, 30).getTime();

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

        it('дата попадает не попадает в нижнюю границы календаря', () => {
            const { from } = dateBounds('eq', '2026-12-16');

            expect(new Date(from!).getTime()).not.lessThan(moment);
        });
    });

    describe('<= не позже', () => {
        it('заканчивается в 23:59:59.999 ВЫБРАННОГО дня', () => {
            const { to } = dateBounds('lte', '2026-12-15');

            expect(local(to!)).toBe('2026-12-15 23:59:59.999');
        });

        it('верхняя граница одна: нижней нет', () => {
            const bounds = dateBounds('lte', '2026-12-15');

            expect(Object.keys(bounds)).toStrictEqual(['to']);
        });

        it('дата попадает не попадает в верхнюю границы календаря', () => {
            const { to } = dateBounds('eq', '2026-12-14');

            expect(new Date(to!).getTime()).not.greaterThan(moment);
        });
    });

    describe('связь операторов между собой', () => {
        it('= - это нижняя граница от >= и верхняя от <= для того же дня', () => {
            const eq = dateBounds('eq', '2026-12-15');

            expect(eq.from).toBe(dateBounds('gte', '2026-12-15').from);
            expect(eq.to).toBe(dateBounds('lte', '2026-12-15').to);
        });

        it('<= по вчера и >= по сегодня стыкуются без дыр и без наложения', () => {
            const yesterdayEnd = new Date(dateBounds('lte', '2026-12-14').to!).getTime();
            const todayStart = new Date(dateBounds('gte', '2026-12-15').from!).getTime();

            expect(todayStart - yesterdayEnd).toBe(1);
        });
    });

    describe('границы календаря', () => {
        it.each([
            ['конец месяца и года', '2026-12-31'],
            ['начало года', '2027-01-01'],
            ['29 февраля', '2028-02-29'],
            ['переход на летнее время (Европа)', '2026-03-29'],
            ['переход на зимнее время (Европа)', '2026-10-25']
        ])('%s: %s - день целиком, без смещения на соседний', (_name, date) => {
            const { from, to } = dateBounds('eq', date);

            expect(local(from!)).toBe(`${date} 00:00:00.000`);
            expect(local(to!)).toBe(`${date} 23:59:59.999`);
        });

        it('дата попадает в границы календаря', () => {
            const { from, to } = dateBounds('eq', '2026-12-15');

            expect(new Date(from!).getTime()).lessThan(moment);
            expect(new Date(to!).getTime()).greaterThan(moment);
        });
    });

    describe('формат ответа', () => {
        it('границы - ISO-строки в UTC (c Z), как ждет бэкенд', () => {
            const { from, to } = dateBounds('eq', '2026-12-15');

            expect(from).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
            expect(to).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
        });
    });

    describe('неизвестный оператор', () => {
        it.each(['gt', 'lt', 'foo'])('%s не фильтрует, а не превращается в <=', (op) => {
            expect(dateBounds(op as DateOp, '2026-12-15')).toStrictEqual({})
        });
    });

    describe('DATE_OP_OPTIONS', () => {
        it('значения - ровно те, что понимает DateOp, в привычном порядке', () => {
            expect(DATE_OP_OPTIONS.map((o) => o.value)).toStrictEqual(['', 'eq', 'gte', 'lte']);
        });

        it('подписи включительных операторов говорят про не раньше и не позже', () => {
            const labels = Object.fromEntries(DATE_OP_OPTIONS.map((o) => [o.value, o.label]));

            expect(labels['gte']).toBe('>= не раньше');
            expect(labels['lte']).toBe('<= не позже');
        });

        it('у каждого пункта своя непустая подпись', () => {
            const labels = DATE_OP_OPTIONS.map((o) => o.label);

            expect(labels.every((l) => l.trim() !== '')).toBe(true);
            expect(new Set(labels).size).toBe(labels.length);
        });

        it.each(DATE_OP_OPTIONS.filter((o) => o.value !== ''))(
            'выбор $label действительно задает границу',
            ({ value }) => {
                expect(Object.keys(dateBounds(value, '2026-12-15')).length).toBeGreaterThan(0);
            }
        );
    });
});