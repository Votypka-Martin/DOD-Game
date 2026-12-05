import { GameEngine } from './engine/gameEngine.js';
import { createJsRuntime } from './runtime/jsRuntime.js';
import { createPythonRuntime } from './runtime/pythonRuntime.js';
import { createConfirmModal } from './ui/confirmModal.js';
import { createHintPanel } from './ui/hintPanel.js';
import { createDocsDrawer } from './ui/docsDrawer.js';
import { createHud } from './ui/hud.js';
import { createEditorController } from './editor/editorController.js';
import { renderBlocklyPreviewElement } from './editor/blocklyEditor.js';

async function loadJson(path) {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`Nepodařilo se načíst ${path} (HTTP ${response.status}).`);
    }
    return response.json();
}

async function bootstrap() {
    const startButton = document.getElementById('start-button');
    const stopButton = document.getElementById('stop-button');
    const nextButton = document.getElementById('next-button');
    const levelSelect = document.getElementById('level-select');
    const descriptionEl = document.getElementById('description');
    const canvasContainer = document.getElementById('canvas-container');

    const hud = createHud();

    let levelsData;
    let documentationData;
    try {
        [levelsData, documentationData] = await Promise.all([
            loadJson('../data/levels.json'),
            loadJson('../data/documentation.json')
        ]);
    } catch (error) {
        console.error(error);
        hud.showError(error.message || 'Nepodařilo se načíst data aplikace.');
        return;
    }

    const levels = levelsData.levels || [];
    const functionsDoc = documentationData.functions || [];

    const confirmModal = createConfirmModal();
    const docsDrawer = createDocsDrawer({
        documentation: documentationData,
        renderBlockPreview: renderBlocklyPreviewElement
    });
    const hintPanel = createHintPanel({
        functionsDoc,
        onOpenDocs: (fnId) => docsDrawer.open(fnId)
    });
    const editor = createEditorController({
        confirmModal,
        functionsDoc,
        onModeChange: (mode) => {
            docsDrawer.setMode(mode);
            hintPanel.setMode(mode);
        }
    });
    docsDrawer.setMode(editor.getMode());
    hintPanel.setMode(editor.getMode());

    let currentLevelIndex = 0;
    let lastLoadedLevelIndex = null;

    levelSelect.innerHTML = '';
    levels.forEach((lvl, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = `${lvl.name} (${index + 1} / ${levels.length})`;
        levelSelect.appendChild(option);
    });

    function syncRunButtons(running) {
        startButton.disabled = running;
        stopButton.disabled = !running;
    }

    const engine = new GameEngine(canvasContainer, {
        onHealthChange: (side, value, maxValue) => hud.setHealth(side, value, maxValue),
        onEnemyPresenceChange: (hasEnemy) => hud.setEnemyVisible(hasEnemy),
        onStateChange: (running) => syncRunButtons(running),
        onFinish: (outcome) => {
            if (outcome.status === 'goal') {
                const hasNext = currentLevelIndex + 1 < levels.length;
                nextButton.disabled = !hasNext;
                hud.showSuccess(
                    hasNext
                        ? 'Úkol splněn! Můžeš přejít na další úroveň.'
                        : 'Gratulujeme! Splnil jsi všechny dostupné úrovně.'
                );
            } else if (outcome.status === 'fail') {
                hud.showFail('Tank byl zničen. Uprav program a zkus to znovu.');
            }
        },
        onError: (error) => {
            hud.showError(error?.message || 'V programu nastala chyba.');
        }
    });

    async function selectLevel(index) {
        if (index < 0 || index >= levels.length) return;
        currentLevelIndex = index;
        const levelConfig = levels[index];

        levelSelect.value = String(index);
        descriptionEl.textContent = levelConfig.task || '';
        hintPanel.render(levelConfig.hint, { collapse: lastLoadedLevelIndex !== index });
        lastLoadedLevelIndex = index;

        nextButton.disabled = true;
        syncRunButtons(false);
        hud.clearStatus();

        try {
            await engine.loadLevel(levelConfig);
        } catch (error) {
            console.error(error);
            hud.showError(error?.message || 'Nepodařilo se načíst úroveň.');
        }
    }

    startButton.addEventListener('click', async () => {
        if (engine.isRunning) return;
        hud.clearStatus();
        nextButton.disabled = true;

        if (editor.getMode() !== 'blocks') {
            await editor.ready;
        }

        const code = editor.getValue();
        const playerRuntimeFactory = editor.getRuntimeLanguage() === 'python'
            ? createPythonRuntime
            : createJsRuntime;

        await engine.start({
            code,
            createPlayerRuntime: playerRuntimeFactory,
            createEnemyRuntime: createJsRuntime
        });
    });

    stopButton.addEventListener('click', () => {
        engine.stop();
    });

    nextButton.addEventListener('click', () => {
        if (currentLevelIndex + 1 < levels.length) {
            selectLevel(currentLevelIndex + 1);
        }
    });

    levelSelect.addEventListener('change', (event) => {
        const nextIndex = Number.parseInt(event.target.value, 10);
        if (!Number.isNaN(nextIndex)) {
            selectLevel(nextIndex);
        }
    });

    window.tankApp = {
        editor,
        engine,
        selectLevel
    };

    await selectLevel(0);
}

bootstrap();
