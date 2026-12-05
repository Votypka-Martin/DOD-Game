import { createBlocklyWorkspace } from './blocklyEditor.js';
import { createMonacoEditor } from './monacoEditor.js';

const MODE_LABELS = {
    blocks: 'Bloky',
    js: 'JavaScript',
    python: 'Python'
};

export function createEditorController({ confirmModal, functionsDoc, onModeChange = () => {} }) {
    const blocklyContainer = document.getElementById('blockly-container');
    const codeContainer = document.getElementById('code-container');
    const modeBlocksBtn = document.getElementById('mode-blocks-btn');
    const modeJsBtn = document.getElementById('mode-js-btn');
    const modePythonBtn = document.getElementById('mode-python-btn');
    const detachedBadge = document.getElementById('js-detached-badge');

    const modeButtons = {
        blocks: modeBlocksBtn,
        js: modeJsBtn,
        python: modePythonBtn
    };

    let currentMode = 'blocks';
    let textModified = false;
    let lastSyncedCode = '';
    let isProgrammaticUpdate = false;

    const blocklyApi = createBlocklyWorkspace(blocklyContainer);

    function setMonacoValueProgrammatically(value, selection = null) {
        isProgrammaticUpdate = true;
        try {
            monacoApi.setValue(value, selection);
        } finally {
            isProgrammaticUpdate = false;
        }
    }

    function updateUi() {
        const isBlocks = currentMode === 'blocks';
        for (const [mode, btn] of Object.entries(modeButtons)) {
            const active = mode === currentMode;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        }

        blocklyContainer.hidden = !isBlocks;
        codeContainer.hidden = isBlocks;

        if (textModified) {
            detachedBadge.textContent = currentMode === 'python' ? 'Ruční úprava Python' : 'Ruční úprava JS';
            detachedBadge.hidden = false;
        } else {
            detachedBadge.hidden = true;
        }
    }

    const monacoApi = createMonacoEditor(codeContainer, {
        functionsDoc,
        async onContentChange() {
            if (isProgrammaticUpdate || currentMode === 'blocks' || textModified) {
                return;
            }

            const attemptedCode = monacoApi.getValue();
            const attemptedSelection = monacoApi.getSelection();

            if (attemptedCode === lastSyncedCode) {
                return;
            }

            setMonacoValueProgrammatically(lastSyncedCode);

            if (confirmModal.isOpen) {
                return;
            }

            const langName = MODE_LABELS[currentMode];
            const confirmed = await confirmModal.show({
                title: `Upravit ${langName} ručně?`,
                message: `Po první ruční úpravě kódu v jazyce ${langName} již nebude možné tento program převést zpět do bloků ani do jiného jazyka. Opravdu chceš pokračovat v ručních úpravách?`,
                confirmLabel: 'Pokračovat v úpravách',
                confirmVariant: 'primary'
            });

            if (confirmed) {
                textModified = true;
                updateUi();
                setMonacoValueProgrammatically(attemptedCode, attemptedSelection);
            }

            monacoApi.focus();
        }
    });

    async function switchMode(targetMode) {
        if (targetMode === currentMode || confirmModal.isOpen) return;

        if (textModified) {
            const currentLabel = MODE_LABELS[currentMode];
            const targetLabel = MODE_LABELS[targetMode];
            const title = targetMode === 'blocks'
                ? 'Přepnout zpět do bloků?'
                : `Přepnout do režimu ${targetLabel}?`;
            const message = targetMode === 'blocks'
                ? `Pro přepnutí zpět do režimu bloků bude nutné smazat celý současný ${currentLabel} kód. Opravdu chceš program smazat a přepnout do bloků?`
                : `Pro přepnutí z ručně upraveného jazyka ${currentLabel} do režimu ${targetLabel} bude nutné smazat celý současný kód. Opravdu chceš pokračovat?`;

            const confirmed = await confirmModal.show({
                title,
                message,
                confirmLabel: 'Smazat kód a přepnout',
                confirmVariant: 'danger'
            });

            if (!confirmed) {
                if (currentMode !== 'blocks') {
                    monacoApi.focus();
                }
                return;
            }

            blocklyApi.clear();
            lastSyncedCode = '';
            textModified = false;
            setMonacoValueProgrammatically('');
        }

        currentMode = targetMode;

        if (targetMode === 'blocks') {
            updateUi();
            onModeChange(currentMode);
            requestAnimationFrame(() => blocklyApi.resize());
            return;
        }

        const monacoLang = targetMode === 'python' ? 'python' : 'javascript';
        const generated = blocklyApi.generateCode(targetMode);
        lastSyncedCode = generated;
        monacoApi.setLanguage(monacoLang);
        setMonacoValueProgrammatically(generated);

        updateUi();
        onModeChange(currentMode);

        await monacoApi.ready;
        monacoApi.setLanguage(monacoLang);
        if (!textModified && monacoApi.getValue() !== lastSyncedCode) {
            setMonacoValueProgrammatically(lastSyncedCode);
        }
        monacoApi.layout();
        monacoApi.focus();
    }

    modeBlocksBtn.addEventListener('click', () => switchMode('blocks'));
    modeJsBtn.addEventListener('click', () => switchMode('js'));
    modePythonBtn.addEventListener('click', () => switchMode('python'));

    window.addEventListener('resize', () => {
        if (currentMode === 'blocks') {
            blocklyApi.resize();
        }
    });

    if (typeof ResizeObserver === 'function') {
        const observer = new ResizeObserver(() => {
            if (currentMode === 'blocks') {
                blocklyApi.resize();
            }
        });
        observer.observe(blocklyContainer);
    }

    updateUi();

    return {
        ready: monacoApi.ready,
        getMode() {
            return currentMode;
        },
        getRuntimeLanguage() {
            return currentMode === 'python' ? 'python' : 'js';
        },
        isTextModified() {
            return textModified;
        },
        getValue() {
            return currentMode === 'blocks' ? blocklyApi.generateCode('js') : monacoApi.getValue();
        },
        switchMode,
        getBlocklyWorkspace() {
            return blocklyApi.workspace;
        },
        getMonacoInstance() {
            return monacoApi.getInstance();
        }
    };
}
