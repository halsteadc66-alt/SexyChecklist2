<script>
    import { onMount } from 'svelte';

    let todoItem = $state('');
    let todoList = $state([]);
    let activeFilter = $state('all');
    let lastRemoved = $state(null);
    let isCbatPlaying = $state(false);

    let cbatPlayer;

    const starters = [
        'Flirt a little',
        'Make a JoJo reference',
        'Kabedon',
        'Play CBAT',
        'Sex',
        'Prolonged eye contact'
    ];

    onMount(() => {
        const storedList = localStorage.getItem('storedList');
        if (storedList) {
            try {
                todoList = JSON.parse(storedList);
            } catch {
                todoList = [];
            }
        }
    });

    function updateStorage() {
        localStorage.setItem('storedList', JSON.stringify(todoList));
    }

    function addItem(event) {
        event.preventDefault();
        const text = todoItem.trim();
        if (!text) return;

        todoList = [...todoList, {
            id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
            text,
            done: false
        }];
        todoItem = '';
        updateStorage();
    }

    function toggleItem(item) {
        item.done = !item.done;
        updateStorage();
    }

    function removeItem(id) {
        const index = todoList.findIndex(item => item.id === id);
        if (index === -1) return;

        lastRemoved = { item: todoList[index], index };
        todoList = todoList.filter(item => item.id !== id);
        updateStorage();
    }

    function undoRemove() {
        if (!lastRemoved) return;

        todoList = [
            ...todoList.slice(0, lastRemoved.index),
            lastRemoved.item,
            ...todoList.slice(lastRemoved.index)
        ];
        lastRemoved = null;
        updateStorage();
    }

    function clearCompleted() {
        todoList = todoList.filter(item => !item.done);
        updateStorage();
    }

    function addStarter(text) {
        todoList = [...todoList, {
            id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
            text,
            done: false
        }];
        updateStorage();
    }

    function chooseStarter(text) {
        addStarter(text);

        if (text === 'Play CBAT') {
            if (isCbatPlaying) {
                stopCbat();
            } else {
                playCbat();
            }
        }
    }

    function stopCbat() {
        if (cbatPlayer) {
            cbatPlayer.pause();
            cbatPlayer.currentTime = 0;
        }
        isCbatPlaying = false;
    }

    function playCbat() {
        if (!cbatPlayer) {
            cbatPlayer = new Audio('/assets/sounds/cbat.mp3');
            cbatPlayer.addEventListener('ended', () => {
                isCbatPlaying = false;
            });
            cbatPlayer.addEventListener('error', () => {
                isCbatPlaying = false;
            });
        }

        cbatPlayer.currentTime = 0;
        cbatPlayer.play()
            .then(() => {
                isCbatPlaying = true;
            })
            .catch(() => {
                isCbatPlaying = false;
            });
    }

    function clearAll() {
        todoList = [];
        lastRemoved = null;
        updateStorage();
    }

    let completedCount = $derived(todoList.filter(item => item.done).length);
    let remainingCount = $derived(todoList.length - completedCount);
    let progress = $derived(todoList.length ? Math.round((completedCount / todoList.length) * 100) : 0);
    let visibleItems = $derived(
        activeFilter === 'open'
            ? todoList.filter(item => !item.done)
            : activeFilter === 'done'
                ? todoList.filter(item => item.done)
                : todoList
    );
</script>

<main class="app-shell">
    <header class="hero">
        <div>
            <p class="eyebrow">THE SEXY</p>
            <h1><span>TO DO</span><br /><em>or don’t.</em></h1>
        </div>
        <div class="progress-ring" style={`--progress:${progress * 3.6}deg`} aria-label={`${progress}% complete`}>
            <span>{progress}<small>%</small></span>
        </div>
    </header>

    <section class="card" aria-label="Sexy checklist">
        <form class="add-form" onsubmit={addItem}>
            <label for="todo-item">Add a little something</label>
            <div class="input-row">
                <input
                    type="text"
                    id="todo-item"
                    name="todo-item"
                    bind:value={todoItem}
                    placeholder="Type your next move…"
                    maxlength="80"
                    autocomplete="off"
                />
                <button class="add-button" type="submit" aria-label="Add item">
                    <span>+</span>
                </button>
            </div>
        </form>

        {#if todoList.length === 0}
            <div class="empty-state">
                <p class="empty-kicker">NEED HELP BEING LESS AWKWARD?</p>
                <div class="starter-grid">
                    {#each starters as starter}
                        <button type="button" onclick={() => chooseStarter(starter)}>
                            {starter === 'Play CBAT' && isCbatPlaying ? 'Stop CBAT' : starter}
                        </button>
                    {/each}
                </div>
                {#if lastRemoved}
                    <button class="empty-undo-button" type="button" onclick={undoRemove}>Undo remove</button>
                {/if}
            </div>
        {:else}
            <div class="list-toolbar">
                <div class="filters" aria-label="Filter checklist">
                    <button class:active={activeFilter === 'all'} onclick={() => activeFilter = 'all'}>All <b>{todoList.length}</b></button>
                    <button class:active={activeFilter === 'open'} onclick={() => activeFilter = 'open'}>To do <b>{remainingCount}</b></button>
                    <button class:active={activeFilter === 'done'} onclick={() => activeFilter = 'done'}>Done <b>{completedCount}</b></button>
                </div>
                <div class="toolbar-actions">
                    {#if lastRemoved}
                        <button class="undo-button" type="button" onclick={undoRemove}>Undo remove</button>
                    {/if}
                    {#if completedCount > 0}
                        <button class="clear-button" type="button" onclick={clearCompleted}>Clear done</button>
                    {/if}
                </div>
            </div>

            <ul class="todo-list">
                {#each visibleItems as item (item.id)}
                    <li class:completed={item.done}>
                        <button class="check-button" type="button" aria-label={item.done ? `Mark ${item.text} incomplete` : `Mark ${item.text} complete`} onclick={() => toggleItem(item)}>
                            <span>{item.done ? '✓' : ''}</span>
                        </button>
                        <span class="item-text">{item.text}</span>
                        <button class="remove-button" type="button" aria-label={`Remove ${item.text}`} onclick={() => removeItem(item.id)}>×</button>
                    </li>
                {/each}
            </ul>

            {#if visibleItems.length === 0}
                <p class="no-items">
                    {activeFilter === 'done' ? 'Nothing finished yet. The tension builds…' : 'All done. Look at you.'}
                </p>
            {/if}

            <footer class="card-footer">
                <p>{remainingCount === 0 ? 'A very good night.' : `${remainingCount} ${remainingCount === 1 ? 'move' : 'moves'} remain`}</p>
                <button type="button" onclick={clearAll}>Reset the night</button>
            </footer>
        {/if}
    </section>
</main>

<style>
    :global(*) { box-sizing: border-box; }

    :global(body) {
        min-height: 100vh;
        background:
            radial-gradient(ellipse at 15% 82%, rgba(154, 8, 52, .28), transparent 32%),
            radial-gradient(circle at 78% 8%, rgba(212, 29, 93, .22), transparent 24%),
            radial-gradient(circle at 50% 46%, rgba(255, 212, 220, .045), transparent 28%),
            repeating-linear-gradient(115deg, rgba(255, 255, 255, .012) 0, rgba(255, 255, 255, .012) .0625rem, transparent .0625rem, transparent .375rem),
            linear-gradient(145deg, #09090a 0%, #030303 58%, #16060a 100%);
        background-attachment: fixed;
        color: #211b1d;
    }

    :global(body)::before {
        content: '';
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        background:
            radial-gradient(circle at 50% -10%, rgba(255, 238, 242, .09), transparent 32%),
            linear-gradient(90deg, rgba(255, 255, 255, .018), transparent 18%, transparent 82%, rgba(255, 255, 255, .018));
        box-shadow: inset 0 0 9rem rgba(0, 0, 0, .72);
    }

    .app-shell {
        width: min(62rem, calc(100% - 2rem));
        min-height: 100vh;
        margin: 0 auto;
        padding: 3.375rem 0 5rem;
        display: flex;
        flex-direction: column;
        justify-content: center;
    }

    .hero {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        margin-bottom: 1.75rem;
        padding: 0 .5rem;
    }

    .eyebrow {
        margin: 0 0 .75rem;
        color: #9b1738;
        font-size: .6875rem;
        font-weight: 800;
        letter-spacing: .24em;
        text-transform: uppercase;
    }

    h1 {
        margin: 0;
        font-family: Georgia, 'Times New Roman', serif;
        font-size: clamp(3.625rem, 8vw, 6rem);
        line-height: .72;
        letter-spacing: -.07em;
        text-transform: uppercase;
    }

    h1 span { display: inline-block; color: #fff; }

    h1 em {
        display: inline-block;
        margin-left: 4.5rem;
        color: #bd153f;
        font-family: 'Brush Script MT', 'Segoe Script', cursive;
        font-size: .58em;
        font-weight: 400;
        line-height: 1.2;
        letter-spacing: -.04em;
        text-transform: none;
        transform: rotate(-5deg);
    }

    .progress-ring {
        flex: 0 0 auto;
        display: grid;
        width: 5.25rem;
        height: 5.25rem;
        margin: 0 0 .25rem 1.25rem;
        place-items: center;
        border-radius: 50%;
        background: radial-gradient(circle, #f7eee9 58%, transparent 60%), conic-gradient(#b40e37 var(--progress), #decfd0 0);
        box-shadow: 0 .875rem 2.1875rem rgba(117, 22, 48, .09);
    }

    .progress-ring span {
        color: #9e1537;
        font-family: Georgia, serif;
        font-size: 1.6875rem;
        font-style: italic;
    }

    .progress-ring small { font-size: .75rem; }

    .card {
        width: 100%;
        overflow: hidden;
        border: .0625rem solid rgba(92, 45, 57, .1);
        border-radius: 1.75rem;
        background: rgba(255, 253, 249, .92);
        box-shadow: 0 1.5rem 4.375rem rgba(77, 38, 48, .12);
        backdrop-filter: blur(.75rem);
    }

    .add-form { padding: 1.625rem 1.875rem 1.5rem; }

    .add-form label {
        display: block;
        margin: 0 0 .625rem .125rem;
        color: #826d72;
        font-size: .75rem;
        font-weight: 800;
        letter-spacing: .12em;
        text-transform: uppercase;
    }

    .input-row { display: flex; gap: .625rem; }

    input {
        width: 100%;
        height: 3.625rem;
        border: .0625rem solid #dfd2d3;
        border-radius: .9375rem;
        outline: none;
        background: #fff;
        padding: 0 1.125rem;
        color: #2c2023;
        font: 600 1rem Georgia, serif;
        transition: border-color .2s, box-shadow .2s;
    }

    input::placeholder { color: #b5a7a9; font-style: italic; }
    input:focus { border-color: #c24a69; box-shadow: 0 0 0 .25rem rgba(194, 74, 105, .08); }

    .add-button {
        flex: 0 0 3.625rem;
        width: 3.625rem;
        height: 3.625rem;
        border: 0;
        border-radius: .9375rem;
        background: #b30e38;
        color: white;
        cursor: pointer;
        box-shadow: 0 .625rem 1.5rem rgba(179, 14, 56, .22);
        transition: transform .18s, background .18s;
    }

    .add-button span { display: block; font-size: 2.125rem; font-weight: 300; line-height: 3rem; }
    .add-button:hover { background: #94072e; transform: translateY(-.125rem); }

    .empty-state { border-top: .0625rem solid #eee5e3; padding: 1.5rem 1.875rem 1.875rem; }
    .empty-kicker { margin: 0 0 .875rem; color: #9a898c; font-size: .8125rem; font-style: italic; }

    .starter-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; }
    .starter-grid button {
        border: .0625rem solid #eadde0;
        border-radius: .75rem;
        background: #fcf8f6;
        padding: .8125rem .75rem;
        color: #694f55;
        font-family: Georgia, serif;
        cursor: pointer;
        transition: .18s;
    }
    .starter-grid button:hover { border-color: #bd153f; background: #fff; color: #a20d34; transform: translateY(-.0625rem); }
    .empty-undo-button {
        display: block;
        margin: .875rem auto 0;
        border: 0;
        background: transparent;
        color: #4f7a66;
        cursor: pointer;
        font-size: .75rem;
        font-weight: 800;
    }

    .list-toolbar { display: flex; align-items: center; justify-content: space-between; border-top: .0625rem solid #eee5e3; border-bottom: .0625rem solid #eee5e3; padding: .75rem 1.125rem; }
    .filters { display: flex; gap: .25rem; }
    .filters button, .clear-button, .card-footer button {
        border: 0;
        background: transparent;
        color: #98868a;
        cursor: pointer;
        font-size: .75rem;
        font-weight: 800;
    }
    .filters button { border-radius: 62.4375rem; padding: .5rem .625rem; }
    .filters button b { margin-left: .1875rem; color: #c0b1b3; }
    .filters button.active { background: #f2e7e8; color: #9d1537; }
    .filters button.active b { color: #9d1537; }
    .toolbar-actions { display: flex; align-items: center; gap: .625rem; }
    .undo-button { border: 0; background: transparent; color: #4f7a66; cursor: pointer; font-size: .75rem; font-weight: 800; }
    .clear-button { color: #ad1a40; }

    .todo-list { min-height: 6rem; list-style: none; margin: 0; padding: .5rem 1.875rem; }
    .todo-list li { display: flex; align-items: center; min-height: 3.875rem; border-bottom: .0625rem solid #f0e8e6; }
    .todo-list li:last-child { border-bottom: 0; }

    .check-button {
        flex: 0 0 1.625rem;
        width: 1.625rem;
        height: 1.625rem;
        border: .09375rem solid #cbbabd;
        border-radius: 50%;
        background: white;
        color: white;
        cursor: pointer;
        padding: 0;
        transition: .18s;
    }

    .check-button span { display: grid; height: 100%; place-items: center; font-size: .875rem; }
    .completed .check-button { border-color: #b30e38; background: #b30e38; }
    .item-text { flex: 1; margin: 0 .875rem; color: #33282a; font-family: Georgia, serif; font-size: 1.0625rem; }
    .completed .item-text { color: #aaa0a1; text-decoration: line-through; text-decoration-thickness: .0625rem; }

    .remove-button {
        width: 2rem;
        height: 2rem;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: #bbaeaf;
        cursor: pointer;
        font-size: 1.375rem;
        opacity: 0;
        transition: .18s;
    }
    .todo-list li:hover .remove-button, .remove-button:focus { opacity: 1; }
    .remove-button:hover { background: #f6ecee; color: #a10d33; }

    .no-items { margin: 0; padding: 2rem 1.875rem 2.625rem; color: #9e8d90; font-family: Georgia, serif; font-style: italic; text-align: center; }

    .card-footer { display: flex; align-items: center; justify-content: space-between; border-top: .0625rem solid #eee5e3; background: #fcf8f6; padding: .875rem 1.875rem; }
    .card-footer p { margin: 0; color: #9c898d; font-size: .75rem; }
    .card-footer button { color: #a29396; text-decoration: underline; text-underline-offset: .1875rem; }

    @media (max-width: 35rem) {
        .app-shell { width: calc(100% - 1.375rem); min-height: 100vh; padding-top: 2rem; }
        .hero { align-items: center; }
        h1 { font-size: 3.25rem; }
        h1 em { margin-left: 2.625rem; }
        .progress-ring { width: 4.25rem; height: 4.25rem; }
        .progress-ring span { font-size: 1.375rem; }
        .card { border-radius: 1.375rem; }
        .add-form { padding: 1.25rem 1.125rem; }
        .empty-state { padding: 1.25rem 1.125rem 1.5rem; }
        .starter-grid { grid-template-columns: 1fr; }
        .list-toolbar { align-items: flex-start; padding: .625rem .75rem; }
        .filters button { padding: .5rem .4375rem; }
        .todo-list { padding: .375rem 1.125rem; }
        .remove-button { opacity: 1; }
        .card-footer { padding: .875rem 1.125rem; }
    }
</style>