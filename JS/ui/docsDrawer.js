function normalizeText(value) {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    document.body.removeChild(area);
}

function copyText(text, button) {
    const markCopied = () => {
        const original = button.textContent;
        button.textContent = 'Zkopírováno';
        setTimeout(() => {
            button.textContent = original;
        }, 1400);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied).catch(() => {
            fallbackCopy(text);
            markCopied();
        });
    } else {
        fallbackCopy(text);
        markCopied();
    }
}

function createExampleCaption(text) {
    if (!text) return null;
    const caption = document.createElement('p');
    caption.className = 'doc-example-caption';
    caption.textContent = text;
    return caption;
}

function createCodeExampleBlock(code, exampleDescription) {
    const wrap = document.createElement('div');
    wrap.className = 'doc-example-wrap';

    const bar = document.createElement('div');
    bar.className = 'doc-example-bar';

    const label = document.createElement('span');
    label.textContent = 'Ukázka';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'doc-copy-btn';
    copyBtn.textContent = 'Kopírovat';
    copyBtn.addEventListener('click', () => copyText(code, copyBtn));

    bar.appendChild(label);
    bar.appendChild(copyBtn);

    const pre = document.createElement('pre');
    pre.className = 'doc-example-code';
    const codeEl = document.createElement('code');
    codeEl.textContent = code;
    pre.appendChild(codeEl);

    wrap.appendChild(bar);
    wrap.appendChild(pre);

    const caption = createExampleCaption(exampleDescription);
    if (caption) {
        wrap.appendChild(caption);
    }
    return wrap;
}

function createBlockExampleSection(blockState, renderBlockPreview, exampleDescription) {
    const wrap = document.createElement('div');
    wrap.className = 'doc-block-example-wrap';

    const bar = document.createElement('div');
    bar.className = 'doc-block-example-bar';
    bar.textContent = 'Ukázka bloků';

    const stage = document.createElement('div');
    stage.className = 'doc-block-example-stage';
    stage.appendChild(renderBlockPreview(blockState));

    wrap.appendChild(bar);
    wrap.appendChild(stage);

    const caption = createExampleCaption(exampleDescription);
    if (caption) {
        wrap.appendChild(caption);
    }
    return wrap;
}

export function createDocsDrawer({ documentation, renderBlockPreview }) {
    const toggleBtn = document.getElementById('docs-toggle-button');
    const closeBtn = document.getElementById('docs-close-button');
    const drawer = document.getElementById('docs-drawer');
    const backdrop = document.getElementById('docs-backdrop');
    const sectionsEl = document.getElementById('docs-sections');
    const searchInput = document.getElementById('docs-search');
    const filtersEl = document.getElementById('docs-filters');
    const listEl = document.getElementById('docs-list');
    const subtitleEl = drawer.querySelector('.docs-subtitle');

    const tankSubsections = documentation.tankSubsections || [];
    const basicsSubsections = documentation.basicsSubsections || [];
    const functionsDoc = documentation.functions || [];
    const tankGuidesDoc = documentation.tankGuides || [];
    const basicsDoc = documentation.basics || [];

    let activeSection = 'tank';
    let activeSubsection = 'all';
    let currentMode = 'blocks';
    let highlightTimer = null;

    function getSubsectionsForActiveSection() {
        return activeSection === 'basics' ? basicsSubsections : tankSubsections;
    }

    function renderSubsectionFilters() {
        filtersEl.innerHTML = '';
        const subsections = getSubsectionsForActiveSection();
        for (const sub of subsections) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'docs-filter';
            btn.dataset.subsection = sub.id;
            btn.textContent = sub.label;
            btn.classList.toggle('is-active', sub.id === activeSubsection);
            filtersEl.appendChild(btn);
        }
    }

    function updateSectionTabs() {
        for (const tab of sectionsEl.querySelectorAll('.docs-section-tab')) {
            const isActive = tab.dataset.section === activeSection;
            tab.classList.toggle('is-active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
        }
    }

    function renderFunctionCard(entry, isBlocks, isPython) {
        const card = document.createElement('article');
        card.className = 'doc-item';
        card.id = `doc-fn-${entry.id}`;

        const header = document.createElement('div');
        header.className = 'doc-item-header';

        const signature = document.createElement(isBlocks ? 'span' : 'code');
        signature.className = isBlocks ? 'doc-signature is-block-label' : 'doc-signature';
        if (isBlocks && entry.blockLabel) {
            signature.textContent = entry.blockLabel;
        } else if (isPython && entry.pythonSignature) {
            signature.textContent = entry.pythonSignature;
        } else {
            signature.textContent = entry.signature;
        }

        const category = document.createElement('span');
        category.className = 'doc-category';
        category.textContent = entry.categoryLabel;

        header.appendChild(signature);
        header.appendChild(category);

        const desc = document.createElement('p');
        desc.className = 'doc-description';
        desc.textContent = entry.description;

        const meta = document.createElement('div');
        meta.className = 'doc-meta';

        if (entry.params && entry.params.length > 0) {
            const paramsRow = document.createElement('div');
            paramsRow.className = 'doc-meta-row';
            const strong = document.createElement('strong');
            strong.textContent = isBlocks ? 'Vstupy:' : 'Parametry:';
            paramsRow.appendChild(strong);

            const list = document.createElement('ul');
            list.className = 'doc-params-list';
            for (const param of entry.params) {
                const li = document.createElement('li');
                const nameCode = document.createElement('code');
                nameCode.textContent = param.name;
                li.appendChild(nameCode);
                li.appendChild(document.createTextNode(` - ${param.description}`));
                list.appendChild(li);
            }
            paramsRow.appendChild(list);
            meta.appendChild(paramsRow);
        }

        const returnsRow = document.createElement('div');
        returnsRow.className = 'doc-meta-row';
        const returnsStrong = document.createElement('strong');
        returnsStrong.textContent = 'Návratová hodnota: ';
        returnsRow.appendChild(returnsStrong);
        let returnsText = entry.returns;
        if (isPython) {
            returnsText = returnsText
                .replace(/\bInfinity\b/g, 'math.inf')
                .replace(/\btrue\b/g, 'True')
                .replace(/\bfalse\b/g, 'False');
        } else if (isBlocks) {
            returnsText = returnsText.replace(/\bInfinity\b/g, 'nekonečno (Infinity)');
        }
        returnsRow.appendChild(document.createTextNode(returnsText));
        meta.appendChild(returnsRow);

        card.appendChild(header);
        card.appendChild(desc);
        card.appendChild(meta);

        if (isBlocks && entry.blockExample && renderBlockPreview) {
            card.appendChild(createBlockExampleSection(entry.blockExample, renderBlockPreview, entry.exampleDescription));
        } else {
            card.appendChild(createCodeExampleBlock(isPython && entry.pythonExample ? entry.pythonExample : entry.example, entry.exampleDescription));
        }

        return card;
    }

    function renderGuideCard(entry, isBlocks, isPython) {
        const card = document.createElement('article');
        card.className = 'doc-item';
        if (entry.id) {
            card.id = `doc-item-${entry.id}`;
        }

        const header = document.createElement('div');
        header.className = 'doc-item-header';

        const title = document.createElement('h3');
        title.className = 'doc-basic-title';
        title.textContent = entry.title;

        const category = document.createElement('span');
        category.className = 'doc-category';
        category.textContent = entry.categoryLabel || 'Základní';

        header.appendChild(title);
        header.appendChild(category);

        const desc = document.createElement('p');
        desc.className = 'doc-description';
        if (isBlocks && entry.blockDescription) {
            desc.textContent = entry.blockDescription;
        } else if (isPython && entry.pythonDescription) {
            desc.textContent = entry.pythonDescription;
        } else {
            desc.textContent = entry.description;
        }

        card.appendChild(header);
        card.appendChild(desc);

        if (isBlocks && entry.blockExample && renderBlockPreview) {
            card.appendChild(createBlockExampleSection(entry.blockExample, renderBlockPreview, entry.exampleDescription));
        } else {
            card.appendChild(createCodeExampleBlock(isPython && entry.pythonExample ? entry.pythonExample : entry.example, entry.exampleDescription));
        }

        return card;
    }

    function matchesQuery(entry, query) {
        if (!query) return true;
        const searchable = normalizeText(
            `${entry.name || ''} ${entry.signature || ''} ${entry.pythonName || ''} ${entry.pythonSignature || ''} ${entry.blockLabel || ''} ${entry.title || ''} ${entry.categoryLabel || ''} ${entry.shortDescription || ''} ${entry.description || ''} ${entry.pythonDescription || ''} ${entry.blockDescription || ''} ${entry.example || ''} ${entry.pythonExample || ''} ${entry.exampleDescription || ''}`
        );
        return searchable.includes(query);
    }

    function render() {
        listEl.innerHTML = '';
        const query = normalizeText(searchInput.value.trim());
        const isBlocks = currentMode === 'blocks';
        const isPython = currentMode === 'python';

        if (subtitleEl) {
            const modeLabel = isBlocks ? 'v Blockly' : isPython ? 'v Pythonu' : 'v JavaScriptu';
            subtitleEl.textContent = activeSection === 'basics'
                ? `Základní struktury programování ${modeLabel}`
                : `Funkce a ovládání tanku ${modeLabel}`;
        }

        const allItems = activeSection === 'basics'
            ? basicsDoc.map((entry) => ({ kind: 'guide', entry }))
            : [
                ...functionsDoc.map((entry) => ({ kind: 'function', entry })),
                ...tankGuidesDoc.map((entry) => ({ kind: 'guide', entry }))
            ];

        const filtered = allItems.filter(({ entry }) => {
            if (activeSubsection !== 'all' && entry.category !== activeSubsection) {
                return false;
            }
            return matchesQuery(entry, query);
        });

        if (filtered.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'docs-empty';
            empty.textContent = 'Žádná položka v této sekci neodpovídá hledanému výrazu.';
            listEl.appendChild(empty);
            return;
        }

        const showGroupHeaders = activeSubsection === 'all';
        let lastCategory = null;

        for (const { kind, entry } of filtered) {
            if (showGroupHeaders && entry.category !== lastCategory) {
                lastCategory = entry.category;
                const heading = document.createElement('h3');
                heading.className = 'docs-group-heading';
                heading.textContent = entry.categoryLabel;
                listEl.appendChild(heading);
            }

            const card = kind === 'function'
                ? renderFunctionCard(entry, isBlocks, isPython)
                : renderGuideCard(entry, isBlocks, isPython);
            listEl.appendChild(card);
        }
    }

    function setSection(section) {
        const normalized = section === 'basics' ? 'basics' : 'tank';
        if (normalized !== activeSection) {
            activeSection = normalized;
            activeSubsection = 'all';
        }
        updateSectionTabs();
        renderSubsectionFilters();
        render();
        listEl.scrollTop = 0;
    }

    function setSubsection(subsection) {
        activeSubsection = subsection;
        for (const btn of filtersEl.querySelectorAll('.docs-filter')) {
            btn.classList.toggle('is-active', btn.dataset.subsection === subsection);
        }
        render();
        listEl.scrollTop = 0;
    }

    function open(highlightFunctionId = null) {
        if (highlightFunctionId) {
            searchInput.value = '';
            activeSection = 'tank';
            activeSubsection = 'all';
            updateSectionTabs();
            renderSubsectionFilters();
            render();
        }

        drawer.classList.add('is-open');
        drawer.setAttribute('aria-hidden', 'false');
        toggleBtn.setAttribute('aria-expanded', 'true');
        backdrop.hidden = false;

        if (highlightFunctionId) {
            const targetCard = document.getElementById(`doc-fn-${highlightFunctionId}`);
            if (targetCard) {
                for (const el of listEl.querySelectorAll('.doc-item.is-highlighted')) {
                    el.classList.remove('is-highlighted');
                }
                targetCard.classList.add('is-highlighted');
                targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                clearTimeout(highlightTimer);
                highlightTimer = setTimeout(() => {
                    targetCard.classList.remove('is-highlighted');
                }, 2200);
            }
        }
    }

    function close() {
        drawer.classList.remove('is-open');
        drawer.setAttribute('aria-hidden', 'true');
        toggleBtn.setAttribute('aria-expanded', 'false');
        backdrop.hidden = true;
    }

    function setMode(mode) {
        const normalized = mode === 'python' ? 'python' : mode === 'js' ? 'js' : 'blocks';
        if (normalized === currentMode) return;
        currentMode = normalized;
        render();
    }

    toggleBtn.addEventListener('click', () => {
        if (drawer.classList.contains('is-open')) {
            close();
        } else {
            open();
        }
    });

    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
    searchInput.addEventListener('input', render);

    sectionsEl.addEventListener('click', (event) => {
        const tab = event.target.closest('.docs-section-tab');
        if (!tab) return;
        setSection(tab.dataset.section);
    });

    filtersEl.addEventListener('click', (event) => {
        const button = event.target.closest('.docs-filter');
        if (!button) return;
        setSubsection(button.dataset.subsection);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && drawer.classList.contains('is-open')) {
            close();
        }
    });

    updateSectionTabs();
    renderSubsectionFilters();
    render();

    return {
        open,
        close,
        setMode
    };
}
