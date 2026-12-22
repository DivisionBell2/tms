<script lang="ts">
	import { createChecklistsListController } from '$lib/checklists/checklists-list-controller.svelte';
	import DataTable from '$lib/components/ui/DataTable.svelte';
	import { onMount } from 'svelte';

	const list = createChecklistsListController();

	onMount(() => {
		list.load();
	});

	const columns = [
		{ key: 'title', label: 'Название' },
		{ key: 'authorName', label: 'Автор' },
		{ key: 'updatedAt', label: 'Изменен' }
	];

	function fmtDate(iso: string) {
		return new Date(iso).toLocaleString();
	}
</script>

<div>
	<header class="page-head">
		<h1>Чек-листы</h1>
	</header>
	{#if list.error}
		<p class="text-danger" role="alert">{list.error}</p>
	{/if}
	<DataTable
		{columns}
		rows={list.items}
		page={list.page}
		pageSize={list.pageSize}
		total={list.total}
		onPageChange={list.setPage}
		getRowKey={(c) => c.id}
	>
		{#snippet row(c)}
			<td><a class="title-link" href={`/checklists/${c.id}`}>{c.title}</a></td>
			<td>{c.authorName || '-'}</td>
			<td class="cell-date">{fmtDate(c.updatedAt)}</td>
		{/snippet}

		{#snippet empty()}
			{list.loading ? 'Загрузка...' : 'Чек-листов пока нет'}
		{/snippet}
	</DataTable>
</div>
