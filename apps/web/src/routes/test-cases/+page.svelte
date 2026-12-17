<script lang="ts">
	import Button from "$lib/components/ui/Button.svelte";
	import CreateTestCaseModal from "$lib/components/test-cases/CreateTestCaseModal.svelte";
	import DataTable from "$lib/components/ui/DataTable.svelte";
	import StatusBadge from "$lib/components/test-cases/StatusBadge.svelte";
	import { type TestCaseSectionDto, TestCaseStatus, type CreateTestCaseRequestDto, type ListTestCasesResponseDto, type TestCaseDto, type ListTestCaseSectionsResponseDto } from "@tms/contracts";
	import { TEST_CASE_STATUS_OPTIONS } from "$lib/test-cases/status";
	import SectionRow from "$lib/components/test-cases/SectionRow.svelte";
	import { buildTree, collectDescendantIds, flattenVisible, persistExpanded, restoreExpanded, type SectionNode, type SectionTableRow } from "$lib/test-cases/sections";
	import { onMount, untrack } from "svelte";
	import { createSectionsController } from "$lib/test-cases/sections-controller.svelte";
	import { resolveCreateHotkey } from "$lib/test-cases/hotkeys";
	import CreateSectionModal from "$lib/components/test-cases/CreateSectionModal.svelte";
    
    let rows = $state<TestCaseDto[]>([]);
    let page = $state(1);
    const pageSize = 20;
    let sort = $state<'createdAt' | 'updatedAt' | 'title'>('createdAt');
    let order = $state<'asc' | 'desc'>('desc');
    let total = $state(0);
    let loading = $state(false);
    let error = $state('');

    let modalOpen = $state(false);

    let authorFilter = $state('');
    let titleFilter = $state('');
    let statusFilter = $state<'' | TestCaseStatus>('');
    type DateOp = '' | 'eq' | 'gte' | 'lte';
    let createdOp = $state<DateOp>('');
    let createdDate = $state('');
    let updatedOp = $state<DateOp>('');
    let updatedDate = $state('');

    let tagFilter = $state('');
    let criticalFilter = $state<'' | 'true' | 'false'>('');

    let sections = $state<TestCaseSectionDto[]>([]);
    let expanded = $state<Set<string>>(new Set());

    let sectionCases = $state<Record<string, TestCaseDto[]>>({});
    let sectionTotals = $state<Record<string, number>>({});
    let sectionLoading = $state<Record<string, boolean>>({});

    const SECTION_CASES_LIMIT = 100;

    function onDateOpChange(which: 'created' | 'updated', op: DateOp) {
        if (which === 'created' && createdOp === op) createdDate = '';
        if (which === 'updated' && updatedOp === op) updatedDate = '';
        
        page = 1;
    }

    const columns = [
        { key: 'title', label: 'Название', sortable: true },
        { key: 'status', label: 'Статус' },
        { key: 'tags', label: 'Теги' },
        { key: 'isCritical', label: 'Критичность' },
        { key: 'authorName', label: 'Автор'},
        { key: 'createdAt', label: 'Создан', sortable: true },
        { key: 'updatedAt', label: 'Изменен', sortable: true },
    ];

    let tree = $derived(buildTree(sections));

    const sectionsView = createSectionsController({
        getSections: () => sections,
        getTree: () => tree,
        getExpanded: () => expanded,
        getSectionCases: (id) => sectionCases[id] ?? [],
        getRootCases: () => rows,
        reloadSections: loadSections,
        reloadSectionCases: loadSectionCases,
        reloadRootCases: async () => {
            page = 1;
            await loadList();
        },
        onError: (message) => {
            error = message;
        }
    });

    let sectionModalOpen = $state(false);

    let sectionSort = $derived<'name' | 'createdAt'>(sort === 'createdAt' ? 'createdAt' : 'name');
    let sectionOrder = $derived<'asc' | 'desc'>(sort === 'title' || sort === 'createdAt' ? order : 'asc');

    const STATUS_FILTER_OPTIONS: { value: '' | TestCaseStatus; label: string }[] = [
        { value: '', label: 'Все статусы' },
        ...TEST_CASE_STATUS_OPTIONS
    ]

    const isMac = typeof navigator !== 'undefined' && /mac/i.test(navigator.userAgent);
    const shortcutLabel = isMac ? '% + N' : 'Ctrl + N';
    const sectionShortcutLabel = isMac ? '⌘ + ⌥ + N' : 'Ctrl + Alt + N';

    function dateBounds(op: DateOp, date: string): { from?: string; to?: string } {
        if (!op || !date) return {};

        const [y, m, d] = date.split('-').map(Number);

        const start = new Date(y, m - 1, d);
        const next = new Date(y, m - 1, d + 1);
        const endOfDay = new Date(next.getTime() - 1);

        if (op === 'eq') {
            const end = new Date(`${date}T23:59:59.999`);
            
            return { from: start.toISOString(), to: new Date(next.getTime() - 1).toISOString() };
        }

        if (op === 'gte') {
            return { from: start.toISOString() };
        }

        return { to: endOfDay.toISOString() };
    }

    function buildQuery(): URLSearchParams {
        const qs = new URLSearchParams({ sort, order });

        if (titleFilter.trim()) qs.set('filter', titleFilter.trim());
        if (statusFilter) qs.set('status', statusFilter);
        if (authorFilter.trim()) qs.set('author', authorFilter.trim());

        const created = dateBounds(createdOp, createdDate);

        if (created.from) qs.set('createdFrom', created.from);
        if (created.to) qs.set('createdTo', created.to);

        const updated = dateBounds(updatedOp, updatedDate);

        if (updated.from) qs.set('updatedFrom', updated.from);
        if (updated.to) qs.set('updatedTo', updated.to);

        if (tagFilter.trim()) qs.set('tag', tagFilter.trim());
        if (criticalFilter === 'true' || criticalFilter === 'false') {
            qs.set('isCritical', criticalFilter);
        }

        return qs;
    }

    async function loadList() {
        loading = true;
        error = '';

        try {
            const qs = buildQuery();

            qs.set('page', String(page));
            qs.set('pageSize', String(pageSize));
            qs.set('sectionId', 'root');

            const res = await fetch(`/api/test-cases?${qs.toString()}`);

            if (!res.ok) throw new Error('Не удалось загрузить список тест-кейсов');

            const data = (await res.json()) as ListTestCasesResponseDto;
            rows = data.items;
            total = data.total;
        } catch (e) {
            error = e instanceof Error ? e.message : 'Ошибка';
        } finally {
            loading = false;
        }
    }

    async function loadSections() {
        try {
            const qs = new URLSearchParams({ sort: sectionSort, order: sectionOrder });
            const res = await fetch(`/api/test-case-sections?${qs.toString()}`);

            if (!res.ok) throw new Error('Не удалось загрузить разделы');

            const data = (await res.json()) as ListTestCaseSectionsResponseDto;
            sections = data.items;
        } catch (e) {
            error = e instanceof Error ? e.message : 'Ошибка';
        }
    }

    $effect(() => {
        void page;
        void sort;
        void order;
        void titleFilter;
        void statusFilter;
        void authorFilter;
        void createdOp;
        void createdDate;
        void updatedOp;
        void updatedDate;
        void tagFilter;
        void criticalFilter;

        loadList();

        for (const id of untrack(() => [...expanded])) void loadSectionCases(id);
    });

    $effect(() => {
        void sectionSort;
        void sectionOrder;

        loadSections()
    });

    const SORTABLE = ['title', 'status', 'authorName', 'createdAt', 'updatedAt'] as const;

    function onSort(key: string) {
        if (!SORTABLE.includes(key as (typeof SORTABLE)[number])) return;

        if (sort === key) {
            order = order === 'asc' ? 'desc' : 'asc';
        } else {
            sort = key as typeof sort;
            order = 'desc'
        }
        page = 1;
    }

    function onPageChange(next: number) {
        page = next;
    }

    function fmtDate(iso: string) {
        return new Date(iso).toLocaleString();
    }

    function toggleSection(node: SectionNode) {
        const next = new Set(expanded);

        if (next.has(node.id)) {
            next.delete(node.id);

            for (const id of collectDescendantIds(node)) next.delete(id);

            sectionsView.onCollapsed(node);
        } else {
            next.add(node.id);

            if (!sectionCases[node.id]) void loadSectionCases(node.id);
        }

        expanded = next;
        persistExpanded(expanded);
    }

    function onKeydown(e: KeyboardEvent) {
        const target = resolveCreateHotkey(e);

        if (!target) return;

        e.preventDefault();

        if (target === 'section') sectionModalOpen = true;
        else modalOpen = true;
    }

    onMount(() => {
        expanded = restoreExpanded();

        for (const id of expanded) void loadSectionCases(id);
    });

    async function loadSectionCases(sectionId: string) {
        sectionLoading[sectionId] = true;

        try {
            const qs = buildQuery();

            qs.set('page', '1');
            qs.set('pageSize', String(SECTION_CASES_LIMIT));
            qs.set('sectionId', sectionId);

            const res = await fetch(`/api/test-cases?${qs.toString()}`);

            if (!res.ok) throw new Error('Не удалось загрузить кейсы раздела');

            const data = (await res.json()) as ListTestCasesResponseDto;
            sectionCases[sectionId] = data.items;
            sectionTotals[sectionId] = data.total;
        } catch (e) {
            error = e instanceof Error ? e.message : 'Ошибка';
        } finally {
            sectionLoading[sectionId] = false;;
        }
    }
</script>

<svelte:window onkeydown={onKeydown} />

<div class="page">
    <header class="page-head">
        <h1>Тест-кейсы</h1>
    </header>

    {#if error}<p class="text-danger">{error}</p>{/if}

    <button type="button" class="create-btn secondary" onclick={() => (sectionModalOpen = true)}>
        <span class="icon" aria-hidden="true">create_new_folder</span>
        Создать раздел ({sectionShortcutLabel})
    </button>
    <button type="button" class="create-btn" onclick={() => (modalOpen = true)}>
        <span class="icon" aria-hidden="true">add</span>
        Создать тест-кейс ({shortcutLabel})
    </button>
    {#if sectionsView.highlightedSectionId}
        <p class="selected-hint">
            <span class="icon" aria-hidden="true">folder_open</span>
            Выбран раздел: <strong>{sectionsView.selectedPath}</strong> - новый тест-кейс попадет в него
        </p>
    {/if}

    <!-- <div class="toolbar">
        <label class="search">
            <span class="icon" aria-hidden="true">search</span>
            <input
                placeholder="Поиск по названию"
                bind:value={filter}
                oninput={() => (page = 1)}
            />
        </label>
    </div> -->
    <DataTable
        {columns}
        rows={sectionsView.tableRows}
        sortKey={sort}
        {order}
        {onSort}
        {page}
        {pageSize}
        {total}
        {onPageChange}
        getRowKey={(r) => r.id}
        getRowClass={sectionsView.rowClass}
    >
        {#snippet filterRow()}
            <th>
                <input placeholder="Название" bind:value={titleFilter} oninput={() => (page = 1)} />
            </th>
            <th>
                <select bind:value={statusFilter} onchange={() => page = 1} aria-label="Фильтр по статусу">
                    {#each STATUS_FILTER_OPTIONS as opt (opt.value)}
                        <option value={opt.value}>{opt.label}</option>
                    {/each}
                </select>
            </th>
            <th>
                <input
                    placeholder="Тег"
                    bind:value={tagFilter}
                    onchange={() => (page = 1)}
                    aria-label="Фильтр по тегу"
                />                
            </th>
            <th>
                <select
                    bind:value={criticalFilter}
                    onchange={() => (page = 1)}
                    aria-label="Фильтр по критичности"
                >
                    <option value="">Все</option>
                    <option value="true">Только критичные</option>
                    <option value="false">Только обычные</option>

                </select>
            </th>
            <th><input  placeholder="Автор" bind:value={authorFilter} oninput={() => (page = 1)} /></th>
            <th>
                <div class="date-cell">
                    <select bind:value={createdOp} onchange={() => page = 1} aria-label="Условие по дате создания">
                        <option value="">— не фильтровать</option>
                        <option value="eq">= точно</option>
                        <option value="gte">&gt;= не раньше</option>
                        <option value="lte">&lt;= не позже</option>
                    </select>
                    <input type="date" bind:value={createdDate} oninput={() => (page = 1)} />
                </div>
            </th>
            <th>
                <div class="date-cell">
                    <select bind:value={updatedOp} onchange={() => page = 1} aria-label="Условие по дате создания">
                        <option value="">— не фильтровать</option>
                        <option value="eq">= точно</option>
                        <option value="gte">&gt;= не раньше</option>
                        <option value="lte">&lt;= не позже</option>
                    </select>
                    <input type="date" bind:value={updatedDate} oninput={() => (page = 1)} />
                </div>
            </th>
        {/snippet}
        {#snippet row(r)}
            {#if r.kind === 'section'}
                <SectionRow
                    node={r.node}
                    depth={r.depth}
                    colspan={columns.length}
                    expanded={expanded.has(r.node.id)}
                    loading={sectionLoading[r.node.id] ?? false}
                    label={sectionsView.labelOf(r.node)}
                    selected={sectionsView.highlightedSectionId === r.node.id}
                    onToggle={() => toggleSection(r.node)}
                    onSelect={() => sectionsView.selectSection(r.node)}
                    onTogglePin={() => sectionsView.togglePin(r.node)}
                />
            {:else}
                <td style={`--depth: ${r.depth}`}>
                    <a class="title-link" href={`/test-cases/${r.testCase.id}`}>{r.testCase.title}</a>
                </td>
                <td><StatusBadge status={r.testCase.status} /></td>
                <td>
                    <div class="tags">
                        {#each [...new Set(r.testCase.tags)] as tag (tag)}
                            <span class="tag-chip">{tag}</span>
                        {:else}
                            <span class="tags-empty">-</span>
                        {/each}
                    </div>
                </td>
                <td>{r.testCase.isCritical ? 'Да' : '-'}</td>
                <td>{r.testCase.authorName || '-'}</td>
                <td class="cell-date">{fmtDate(r.testCase.createdAt)}</td>
                <td class="cell-date">{fmtDate(r.testCase.updatedAt)}</td>
            {/if}
        {/snippet}

        {#snippet empty()}
            {loading ? 'Загрузка...' : 'Пока нет тест-кейсов. Нажмите кнопку "+".'}
        {/snippet}
    </DataTable>
</div>

<CreateTestCaseModal
    open={modalOpen}
    onClose={() => (modalOpen = false)}
    onCreate={sectionsView.createTestCase}
/>
<CreateSectionModal
    open={sectionModalOpen}
    {sections}
    defaultParentId={sectionsView.highlightedSectionId}
    onClose={() => (sectionModalOpen = false)}
    onCreate={sectionsView.createSection}
/>

<style>
    .page {
        display: flex;
        flex-direction: column;
        gap: var(--space-md);
    }

    .page-head h1 {
        margin: 0;
    }

    .create-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--space-sm);
        width: 100%;
        padding: var(--space-sm) var(--space-lg);
        border: none;
        border-radius: var(--radius-md);
        background: var(--accent);
        color: var(--text);
        font: inherit;
        font-weight: 500;
        cursor: pointer;
        box-shadow: var(--shadow-1);
        transition: box-shadow 0.2s ease;
    }

    .create-btn:hover {
        box-shadow: var(--shadow-2);
        filter: brightness(0.9);
    }

    .page :global(tbody td) {
        vertical-align: middle;
    }

    .cell-date {
        font-size: 0.875rem;
        color: var(--text-muted);
    }

    .date-cell {
        display: flex;
        flex-direction: column;
        gap: var(--space-xs);
    }

    .tags {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-xs);
    }

    .tag-chip {
        display: inline-block;
        padding: 0.1rem 0.45rem;
        border-radius: var(--radius-sm);
        background: color-mix(in srgb, var(--accent) 80%, var(--bg));
        color: var(--text);
        font-size: 0.8rem;
        white-space: nowrap;
    }

    .tags-empty {
        color: var(--text-muted);
    }

    .page :global(tr.row-critical) {
        background: color-mix(in srgb, #c62828 25%, var(--bg));
    }

    .page :global(tr.row-critical:hover) {
        background: color-mix(in srgb, #c62828 50%, var(--bg));
    }

    .page :global(td[style*='--depth']) {
        padding-left: calc(var(--space-md) + var(--space-lg) * var(--depth));
    }

    .title-link {
        color: var(--text);
        font-weight: 500;
        text-decoration: none;
    }

    .title-link:hover {
        color: var(--info);
    }

    .page :global(tr.in-group td:first-child) {
        border-left: 3px solid var(--info);
    }

    .page :global(tr.in-group td:last-child) {
        border-right: 3px solid var(--info);
    }

    .page :global(tr.group-start td) {
        border-top: 3px solid var(--info);
    }

    .page :global(tr.group-end td) {
        border-bottom: 3px solid var(--info);
    }

    .create-btn.secondary {
        background: color-mix(in srgb, var(--accent) 55%, var(--bg));
    }

    .selected-hint {
        display: flex;
        align-items: center;
        gap: var(--space-xs);
        margin: 0;
        color: var(--text-muted);
        font-size: 0.9rem;
    }
</style>