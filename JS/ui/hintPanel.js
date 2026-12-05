function formatFunctionCount(count, isBlocks) {
    if (isBlocks) {
        if (count === 1) return '1 blok';
        if (count >= 2 && count <= 4) return `${count} bloky`;
        return `${count} bloků`;
    }
    if (count === 1) return '1 funkce';
    if (count >= 2 && count <= 4) return `${count} funkce`;
    return `${count} funkcí`;
}

export function createHintPanel({ functionsDoc, onOpenDocs }) {
    const section = document.getElementById('hint-section');
    const toggleBtn = document.getElementById('hint-toggle');
    const toggleLabel = document.getElementById('hint-toggle-label');
    const countEl = document.getElementById('hint-count');
    const content = document.getElementById('hint-content');
    const tipEl = document.getElementById('hint-tip');
    const functionsLabelEl = content.querySelector('.hint-functions-label');
    const listEl = document.getElementById('hint-functions');

    let currentHint = null;
    let currentMode = 'blocks';

    function setExpanded(expanded) {
        toggleBtn.setAttribute('aria-expanded', String(expanded));
        content.hidden = !expanded;
        toggleLabel.textContent = expanded ? 'Sbalit' : 'Rozbalit';
    }

    toggleBtn.addEventListener('click', () => {
        const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
        setExpanded(!isExpanded);
    });

    function render(hint, { collapse = false } = {}) {
        currentHint = hint;
        listEl.innerHTML = '';

        if (!hint || (!hint.tip && (!hint.functions || hint.functions.length === 0))) {
            section.hidden = true;
            return;
        }

        const isBlocks = currentMode === 'blocks';
        const isPython = currentMode === 'python';

        section.hidden = false;
        if (isBlocks && hint.blockTip) {
            tipEl.textContent = hint.blockTip;
        } else if (isPython && hint.pythonTip) {
            tipEl.textContent = hint.pythonTip;
        } else {
            tipEl.textContent = hint.tip || '';
        }

        if (functionsLabelEl) {
            functionsLabelEl.textContent = isBlocks ? 'Použitelné bloky (kategorie Tank)' : 'Použitelné funkce';
        }

        const functionIds = hint.functions || [];
        countEl.textContent = formatFunctionCount(functionIds.length, isBlocks);

        for (const fnId of functionIds) {
            const doc = functionsDoc.find((entry) => entry.id === fnId);
            const item = document.createElement('li');
            item.className = 'hint-function-item';

            const main = document.createElement('div');
            main.className = 'hint-function-main';

            const sig = document.createElement(isBlocks ? 'span' : 'code');
            sig.className = isBlocks ? 'hint-function-sig is-block-label' : 'hint-function-sig';
            if (doc) {
                if (isBlocks && doc.blockLabel) {
                    sig.textContent = doc.blockLabel;
                } else if (isPython && doc.pythonSignature) {
                    sig.textContent = doc.pythonSignature;
                } else {
                    sig.textContent = doc.signature;
                }
            } else {
                sig.textContent = `${fnId}()`;
            }

            const desc = document.createElement('span');
            desc.className = 'hint-function-desc';
            desc.textContent = doc ? doc.shortDescription : '';

            main.appendChild(sig);
            if (desc.textContent) {
                main.appendChild(desc);
            }

            const docButton = document.createElement('button');
            docButton.type = 'button';
            docButton.className = 'hint-doc-link';
            docButton.textContent = 'Dokumentace';
            docButton.addEventListener('click', () => onOpenDocs(fnId));

            item.appendChild(main);
            item.appendChild(docButton);
            listEl.appendChild(item);
        }

        if (collapse) {
            setExpanded(false);
        }
    }

    function setMode(mode) {
        const normalized = mode === 'python' ? 'python' : mode === 'js' ? 'js' : 'blocks';
        if (normalized === currentMode) return;
        currentMode = normalized;
        if (currentHint) {
            render(currentHint, { collapse: false });
        }
    }

    return {
        render,
        setExpanded,
        setMode
    };
}
