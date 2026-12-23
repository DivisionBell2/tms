<script lang="ts">
	import { goto } from '$app/navigation';
	import { createChecklistsListController } from '$lib/checklists/checklists-list-controller.svelte';
	import DataTable from '$lib/components/ui/DataTable.svelte';
	import { onMount } from 'svelte';

	const list = createChecklistsListController();

	let newTitle = $state('');
	let creating = $state(false);

	async function create(e: SubmitEvent) {
		e.preventDefault();
		creating = true;

		try {
			const created = await list.create(newTitle);

			if (created) {
				newTitle = '';
				await goto(`/checklists/${created.id}`);
			}
		} finally {
			creating = false;
		}
	}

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
	<form class="create" onsubmit={create}>
		<input
			placeholder="Название нового чек-листа"
			aria-label="Название нового чек-листа"
			bind:value={newTitle}
			maxlength="200"
		/>
		<button type="submit" disabled={creating || !newTitle.trim()}>
			<span class="icon" aria-hidden="true">add</span>
			Создать чек-лист
		</button>
	</form>
	<DataTable
		{columns}
		rows={list.items}
		page={list.page}
		pageSize={list.pageSize}
		total={list.total}
		onPageChange={list.setPage}
		getRowKey={(c) => c.id}
	>
		{#snippet filterRow()}
			<th>
				<input
					placeholder="Поиск по названию"
					aria-label="Поиск по названию"
					oninput={(e) => list.setFilter(e.currentTarget.value)}
				/>
			</th>
			<th></th>
			<th></th>
		{/snippet}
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
