let blocksRegistered = false;
let tankTheme = null;
let previewWorkspace = null;

function getTankBlocklyTheme() {
    if (!tankTheme) {
        const Blockly = window.Blockly;
        tankTheme = Blockly.Theme.defineTheme('tankscriptLight', {
            base: Blockly.Themes.Classic,
            componentStyles: {
                workspaceBackgroundColour: '#ffffff',
                toolboxBackgroundColour: '#f8fafc',
                toolboxForegroundColour: '#0f172a',
                flyoutBackgroundColour: '#f1f5f9',
                flyoutForegroundColour: '#0f172a',
                flyoutOpacity: 0.96,
                scrollbarColour: '#cbd5e1',
                scrollbarOpacity: 0.7,
                insertionMarkerColour: '#2563eb',
                insertionMarkerOpacity: 0.35
            },
            fontStyle: {
                family: "'Segoe UI', system-ui, -apple-system, sans-serif",
                weight: '500',
                size: 12
            }
        });
    }
    return tankTheme;
}

function getPreviewWorkspace() {
    if (!previewWorkspace) {
        registerTankBlocks();
        const host = document.createElement('div');
        host.className = 'blockly-preview-host';
        host.setAttribute('aria-hidden', 'true');
        document.body.appendChild(host);

        previewWorkspace = window.Blockly.inject(host, {
            readOnly: true,
            theme: getTankBlocklyTheme(),
            renderer: 'thrasos',
            media: '../blockly/media/',
            sounds: false,
            scrollbars: false
        });
    }
    return previewWorkspace;
}

export function renderBlocklyPreviewElement(blockState, { scale = 0.84 } = {}) {
    const workspace = getPreviewWorkspace();
    const Blockly = window.Blockly;

    workspace.clear();
    Blockly.serialization.workspaces.load(blockState, workspace);

    const topBlocks = workspace.getTopBlocks(true);
    if (topBlocks.length > 1) {
        let currentY = 0;
        for (const block of topBlocks) {
            const pos = block.getRelativeToSurfaceXY();
            block.moveBy(-pos.x, currentY - pos.y);
            const size = block.getHeightWidth();
            currentY += size.height + 18;
        }
    }

    const canvas = workspace.getCanvas();
    const bbox = canvas.getBBox();
    const pad = 6;
    const width = Math.max(1, bbox.width + pad * 2);
    const height = Math.max(1, bbox.height + pad * 2);

    const scaledWidth = Math.ceil(width * scale);
    const scaledHeight = Math.ceil(height * scale);

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('class', 'blocklySvg blockly-preview-svg');
    svg.setAttribute('viewBox', `${bbox.x - pad} ${bbox.y - pad} ${width} ${height}`);
    svg.setAttribute('width', String(scaledWidth));
    svg.setAttribute('height', String(scaledHeight));
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Ukázka bloků');
    svg.style.position = 'static';
    svg.style.display = 'block';

    const clonedCanvas = canvas.cloneNode(true);
    clonedCanvas.removeAttribute('transform');
    svg.appendChild(clonedCanvas);

    const injectionDiv = workspace.getInjectionDiv();
    const themeClasses = injectionDiv.className
        .split(/\s+/)
        .filter((cls) => cls && cls !== 'injectionDiv')
        .join(' ');
    const wrapper = document.createElement('div');
    wrapper.className = `${themeClasses} blockly-preview-wrap`;
    wrapper.appendChild(svg);

    workspace.clear();
    return wrapper;
}

function patchBlocklyUnicodeNames() {
    const Names = window.Blockly && window.Blockly.Names;
    if (!Names || !Names.prototype || Names.prototype.__tankUnicodePatched) return;
    Names.prototype.__tankUnicodePatched = true;

    Names.prototype.safeName = function (name) {
        if (!name) {
            return window.Blockly.Msg['UNNAMED_KEY'] || 'unnamed';
        }
        let safe = name
            .trim()
            .replace(/\s+/g, '_')
            .replace(/[^\p{L}\p{N}_]/gu, '_');
        if (!safe) {
            return window.Blockly.Msg['UNNAMED_KEY'] || 'unnamed';
        }
        if (/^[0-9]/.test(safe)) {
            safe = `my_${safe}`;
        }
        return safe;
    };
}

function registerTankBlocks() {
    if (blocksRegistered) return;
    blocksRegistered = true;

    patchBlocklyUnicodeNames();

    const Blockly = window.Blockly;
    const jsGen = window.javascript.javascriptGenerator;
    const pyGen = window.python ? window.python.pythonGenerator : null;
    const Order = window.javascript.Order;

    jsGen.INDENT = '    ';

    Blockly.defineBlocksWithJsonArray([
        {
            type: 'tank_move',
            message0: 'jeď ve směru %1',
            args0: [
                {
                    type: 'input_value',
                    name: 'ANGLE',
                    check: 'Number'
                }
            ],
            previousStatement: null,
            nextStatement: null,
            colour: '#2563eb',
            tooltip: 'Rozjede tank pod zadaným úhlem ve stupních (0 = doprava, 90 = nahoru).',
            helpUrl: ''
        },
        {
            type: 'tank_stop',
            message0: 'zastav tank',
            previousStatement: null,
            nextStatement: null,
            colour: '#2563eb',
            tooltip: 'Zastaví pohyb tanku.',
            helpUrl: ''
        },
        {
            type: 'tank_shoot',
            message0: 'vystřel ve směru %1',
            args0: [
                {
                    type: 'input_value',
                    name: 'ANGLE',
                    check: 'Number'
                }
            ],
            previousStatement: null,
            nextStatement: null,
            colour: '#dc2626',
            tooltip: 'Otočí věž a vystřelí projektil v zadaném směru.',
            helpUrl: ''
        },
        {
            type: 'tank_scan',
            message0: 'skenuj směr %1 rozptyl %2',
            args0: [
                {
                    type: 'input_value',
                    name: 'ANGLE',
                    check: 'Number'
                },
                {
                    type: 'input_value',
                    name: 'SPREAD',
                    check: 'Number'
                }
            ],
            inputsInline: true,
            output: 'Number',
            colour: '#dc2626',
            tooltip: 'Prohledá zadaný úhel radarem a vrátí vzdálenost nepřítele, jinak Infinity.',
            helpUrl: ''
        },
        {
            type: 'tank_pos_x',
            message0: 'pozice X',
            output: 'Number',
            colour: '#0891b2',
            tooltip: 'Vrátí aktuální vodorovnou souřadnici X tanku (0 až 500).',
            helpUrl: ''
        },
        {
            type: 'tank_pos_y',
            message0: 'pozice Y',
            output: 'Number',
            colour: '#0891b2',
            tooltip: 'Vrátí aktuální svislou souřadnici Y tanku (0 až 500).',
            helpUrl: ''
        },
        {
            type: 'tank_wall_hit',
            message0: 'náraz do zdi',
            output: 'Boolean',
            colour: '#0891b2',
            tooltip: 'Vrátí true, pokud tank právě naráží do zdi nebo překážky.',
            helpUrl: ''
        },
        {
            type: 'tank_health',
            message0: 'životy',
            output: 'Number',
            colour: '#0891b2',
            tooltip: 'Vrátí aktuální počet životů tvého tanku (0 až 100).',
            helpUrl: ''
        },
        {
            type: 'tank_enemy_health',
            message0: 'životy protivníka',
            output: 'Number',
            colour: '#0891b2',
            tooltip: 'Vrátí aktuální počet životů nepřátelského tanku (0 až 100).',
            helpUrl: ''
        },
        {
            type: 'tank_forever',
            message0: 'opakuj stále %1 %2',
            args0: [
                {
                    type: 'input_dummy'
                },
                {
                    type: 'input_statement',
                    name: 'DO'
                }
            ],
            previousStatement: null,
            nextStatement: null,
            colour: '#16a34a',
            tooltip: 'Opakuje vložené příkazy stále dokola (while (true)).',
            helpUrl: ''
        },
        {
            type: 'tank_infinity',
            message0: 'nekonečno (Infinity)',
            output: 'Number',
            colour: '#4f46e5',
            tooltip: 'Hodnota Infinity, kterou vrací funkce skenuj, pokud nepřítel není v paprsku.',
            helpUrl: ''
        },
        {
            type: 'tank_return',
            message0: 'navrátit %1',
            args0: [
                {
                    type: 'input_value',
                    name: 'VALUE'
                }
            ],
            previousStatement: null,
            style: 'procedure_blocks',
            tooltip: 'Ukončí funkci a případně vrátí zadanou hodnotu.',
            helpUrl: ''
        }
    ]);

    Blockly.Blocks['tank_return'].onchange = function () {
        if (this.isInFlyout || !this.workspace || this.workspace.isFlyout) return;
        let parent = this.getSurroundParent();
        let insideProcedure = false;
        while (parent) {
            if (parent.type === 'procedures_defnoreturn' || parent.type === 'procedures_defreturn') {
                insideProcedure = true;
                break;
            }
            parent = parent.getSurroundParent();
        }
        this.setWarningText(insideProcedure ? null : 'Blok navrátit lze použít pouze uvnitř funkce.');
    };

    jsGen.forBlock['tank_move'] = (block, generator) => {
        const angle = generator.valueToCode(block, 'ANGLE', Order.NONE) || '0';
        return `jedVeSmeru(${angle});\n`;
    };
    jsGen.forBlock['tank_stop'] = () => 'zastav();\n';
    jsGen.forBlock['tank_shoot'] = (block, generator) => {
        const angle = generator.valueToCode(block, 'ANGLE', Order.NONE) || '0';
        return `vystrel(${angle});\n`;
    };
    jsGen.forBlock['tank_scan'] = (block, generator) => {
        const angle = generator.valueToCode(block, 'ANGLE', Order.NONE) || '0';
        const spread = generator.valueToCode(block, 'SPREAD', Order.NONE) || '5';
        return [`skenuj(${angle}, ${spread})`, Order.FUNCTION_CALL];
    };
    jsGen.forBlock['tank_pos_x'] = () => ['poziceX()', Order.FUNCTION_CALL];
    jsGen.forBlock['tank_pos_y'] = () => ['poziceY()', Order.FUNCTION_CALL];
    jsGen.forBlock['tank_wall_hit'] = () => ['narazDoZdi()', Order.FUNCTION_CALL];
    jsGen.forBlock['tank_health'] = () => ['zivoty()', Order.FUNCTION_CALL];
    jsGen.forBlock['tank_enemy_health'] = () => ['zivotyProtivnika()', Order.FUNCTION_CALL];
    jsGen.forBlock['tank_forever'] = (block, generator) => {
        const body = generator.statementToCode(block, 'DO');
        return `while (true) {\n${body}}\n`;
    };
    jsGen.forBlock['tank_infinity'] = () => ['Infinity', Order.ATOMIC];
    jsGen.forBlock['tank_return'] = (block, generator) => {
        const value = generator.valueToCode(block, 'VALUE', Order.NONE);
        return value ? `return ${value};\n` : 'return;\n';
    };

    if (window.python && window.python.pythonGenerator) {
        const pyGen = window.python.pythonGenerator;
        const PyOrder = window.python.Order;

        pyGen.INDENT = '    ';

        pyGen.forBlock['tank_move'] = (block, generator) => {
            const angle = generator.valueToCode(block, 'ANGLE', PyOrder.NONE) || '0';
            return `jed_ve_smeru(${angle})\n`;
        };
        pyGen.forBlock['tank_stop'] = () => 'zastav()\n';
        pyGen.forBlock['tank_shoot'] = (block, generator) => {
            const angle = generator.valueToCode(block, 'ANGLE', PyOrder.NONE) || '0';
            return `vystrel(${angle})\n`;
        };
        pyGen.forBlock['tank_scan'] = (block, generator) => {
            const angle = generator.valueToCode(block, 'ANGLE', PyOrder.NONE) || '0';
            const spread = generator.valueToCode(block, 'SPREAD', PyOrder.NONE) || '5';
            return [`skenuj(${angle}, ${spread})`, PyOrder.FUNCTION_CALL];
        };
        pyGen.forBlock['tank_pos_x'] = () => ['pozice_x()', PyOrder.FUNCTION_CALL];
        pyGen.forBlock['tank_pos_y'] = () => ['pozice_y()', PyOrder.FUNCTION_CALL];
        pyGen.forBlock['tank_wall_hit'] = () => ['naraz_do_zdi()', PyOrder.FUNCTION_CALL];
        pyGen.forBlock['tank_health'] = () => ['zivoty()', PyOrder.FUNCTION_CALL];
        pyGen.forBlock['tank_enemy_health'] = () => ['zivoty_protivnika()', PyOrder.FUNCTION_CALL];
        pyGen.forBlock['tank_forever'] = (block, generator) => {
            let body = generator.statementToCode(block, 'DO');
            body = generator.addLoopTrap(body, block) || generator.PASS;
            return `while True:\n${body}`;
        };
        pyGen.forBlock['tank_infinity'] = (block, generator) => {
            generator.definitions_['import_math'] = 'import math';
            return ['math.inf', PyOrder.ATOMIC];
        };
        pyGen.forBlock['tank_return'] = (block, generator) => {
            const value = generator.valueToCode(block, 'VALUE', PyOrder.NONE);
            return value ? `return ${value}\n` : 'return\n';
        };
    }
}

const TOOLBOX = {
    kind: 'categoryToolbox',
    contents: [
        {
            kind: 'category',
            name: 'Tank',
            colour: '#2563eb',
            contents: [
                {
                    kind: 'block',
                    type: 'tank_move',
                    inputs: {
                        ANGLE: { shadow: { type: 'math_number', fields: { NUM: 45 } } }
                    }
                },
                { kind: 'block', type: 'tank_stop' },
                {
                    kind: 'block',
                    type: 'tank_shoot',
                    inputs: {
                        ANGLE: { shadow: { type: 'math_number', fields: { NUM: 45 } } }
                    }
                },
                {
                    kind: 'block',
                    type: 'tank_scan',
                    inputs: {
                        ANGLE: { shadow: { type: 'math_number', fields: { NUM: 45 } } },
                        SPREAD: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
                    }
                },
                { kind: 'sep', gap: '16' },
                { kind: 'block', type: 'tank_pos_x' },
                { kind: 'block', type: 'tank_pos_y' },
                { kind: 'block', type: 'tank_wall_hit' },
                { kind: 'block', type: 'tank_health' },
                { kind: 'block', type: 'tank_enemy_health' }
            ]
        },
        {
            kind: 'category',
            name: 'Logika',
            colour: '#0284c7',
            contents: [
                { kind: 'block', type: 'controls_if' },
                { kind: 'block', type: 'logic_compare' },
                { kind: 'block', type: 'logic_operation' },
                { kind: 'block', type: 'logic_negate' },
                { kind: 'block', type: 'logic_boolean' }
            ]
        },
        {
            kind: 'category',
            name: 'Cykly',
            colour: '#16a34a',
            contents: [
                { kind: 'block', type: 'tank_forever' },
                { kind: 'block', type: 'controls_whileUntil' },
                {
                    kind: 'block',
                    type: 'controls_repeat_ext',
                    inputs: {
                        TIMES: { shadow: { type: 'math_number', fields: { NUM: 10 } } }
                    }
                },
                { kind: 'block', type: 'controls_flow_statements' }
            ]
        },
        {
            kind: 'category',
            name: 'Matematika',
            colour: '#4f46e5',
            contents: [
                { kind: 'block', type: 'math_number', fields: { NUM: 0 } },
                { kind: 'block', type: 'tank_infinity' },
                {
                    kind: 'block',
                    type: 'math_arithmetic',
                    inputs: {
                        A: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
                        B: { shadow: { type: 'math_number', fields: { NUM: 1 } } }
                    }
                },
                {
                    kind: 'block',
                    type: 'math_modulo',
                    inputs: {
                        DIVIDEND: { shadow: { type: 'math_number', fields: { NUM: 365 } } },
                        DIVISOR: { shadow: { type: 'math_number', fields: { NUM: 360 } } }
                    }
                },
                { kind: 'block', type: 'math_single' },
                { kind: 'block', type: 'math_trig' },
                { kind: 'block', type: 'math_round' },
                { kind: 'block', type: 'math_constant' }
            ]
        },
        {
            kind: 'category',
            name: 'Proměnné',
            colour: '#db2777',
            custom: 'VARIABLE'
        },
        {
            kind: 'category',
            name: 'Funkce',
            colour: '#7c3aed',
            custom: 'TANK_PROCEDURE'
        }
    ]
};

export function createBlocklyWorkspace(container) {
    registerTankBlocks();

    const Blockly = window.Blockly;
    const jsGen = window.javascript.javascriptGenerator;
    const pyGen = window.python ? window.python.pythonGenerator : null;

    const workspace = Blockly.inject(container, {
        toolbox: TOOLBOX,
        theme: getTankBlocklyTheme(),
        renderer: 'thrasos',
        media: '../blockly/media/',
        sounds: false,
        trashcan: true,
        move: {
            scrollbars: true,
            drag: true,
            wheel: false
        },
        grid: {
            spacing: 20,
            length: 2,
            colour: '#e2e8f0',
            snap: true
        },
        zoom: {
            controls: true,
            wheel: false,
            startScale: 0.92,
            maxScale: 1.5,
            minScale: 0.5,
            scaleSpeed: 1.15
        }
    });

    workspace.registerToolboxCategoryCallback('TANK_PROCEDURE', (ws) => {
        const items = Blockly.Procedures.flyoutCategory(ws);
        const returnBlock = Blockly.utils.xml.createElement('block');
        returnBlock.setAttribute('type', 'tank_return');
        returnBlock.setAttribute('gap', '24');

        const ifReturnIndex = items.findIndex((el) => el.getAttribute && el.getAttribute('type') === 'procedures_ifreturn');
        if (ifReturnIndex !== -1) {
            items[ifReturnIndex].setAttribute('gap', '16');
            items.splice(ifReturnIndex + 1, 0, returnBlock);
        } else {
            items.push(returnBlock);
        }
        return items;
    });

    return {
        workspace,
        generateCode(language = 'js') {
            if (language === 'python' && pyGen) {
                return pyGen.workspaceToCode(workspace).trim();
            }
            return jsGen.workspaceToCode(workspace).trim();
        },
        clear() {
            workspace.clear();
        },
        resize() {
            Blockly.svgResize(workspace);
        }
    };
}
