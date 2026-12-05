const PYTHON_KEYWORDS = [
    'and', 'as', 'break', 'continue', 'def', 'elif', 'else', 'False', 'for',
    'from', 'if', 'import', 'in', 'is', 'None', 'not', 'or', 'pass', 'return',
    'True', 'while'
];

const PYTHON_BUILTINS = [
    { name: 'abs', signature: 'abs(x)', detail: 'Vrátí absolutní hodnotu čísla.' },
    { name: 'round', signature: 'round(x, ndigits=None)', detail: 'Zaokrouhlí číslo.' },
    { name: 'min', signature: 'min(a, b, ...)', detail: 'Vrátí nejmenší hodnotu.' },
    { name: 'max', signature: 'max(a, b, ...)', detail: 'Vrátí největší hodnotu.' },
    { name: 'range', signature: 'range(stop)', detail: 'Vytvoří posloupnost celých čísel pro cyklus for.' },
    { name: 'int', signature: 'int(x)', detail: 'Převede hodnotu na celé číslo.' },
    { name: 'float', signature: 'float(x)', detail: 'Převede hodnotu na desetinné číslo.' },
    { name: 'bool', signature: 'bool(x)', detail: 'Převede hodnotu na pravdivostní hodnotu.' },
    { name: 'len', signature: 'len(s)', detail: 'Vrátí délku kolekce.' },
    { name: 'sum', signature: 'sum(iterable)', detail: 'Sečte prvky kolekce.' }
];

const PYTHON_MATH_MEMBERS = [
    { name: 'pi', kind: 'Constant', signature: 'math.pi: float', detail: 'Ludolfovo číslo pí (3.14159...).' },
    { name: 'e', kind: 'Constant', signature: 'math.e: float', detail: 'Eulerovo číslo e (2.71828...).' },
    { name: 'inf', kind: 'Constant', signature: 'math.inf: float', detail: 'Kladné nekonečno (použitelné při kontrole funkce skenuj).' },
    { name: 'sin', kind: 'Function', signature: 'math.sin(x)', detail: 'Sinus úhlu x v radiánech.' },
    { name: 'cos', kind: 'Function', signature: 'math.cos(x)', detail: 'Kosinus úhlu x v radiánech.' },
    { name: 'tan', kind: 'Function', signature: 'math.tan(x)', detail: 'Tangens úhlu x v radiánech.' },
    { name: 'asin', kind: 'Function', signature: 'math.asin(x)', detail: 'Arkussinus hodnoty x v radiánech.' },
    { name: 'acos', kind: 'Function', signature: 'math.acos(x)', detail: 'Arkuskosinus hodnoty x v radiánech.' },
    { name: 'atan', kind: 'Function', signature: 'math.atan(x)', detail: 'Arkustangens hodnoty x v radiánech.' },
    { name: 'atan2', kind: 'Function', signature: 'math.atan2(y, x)', detail: 'Úhel vektoru (x, y) v radiánech.' },
    { name: 'degrees', kind: 'Function', signature: 'math.degrees(x)', detail: 'Převede úhel z radiánů na stupně.' },
    { name: 'radians', kind: 'Function', signature: 'math.radians(x)', detail: 'Převede úhel ze stupňů na radiány.' },
    { name: 'sqrt', kind: 'Function', signature: 'math.sqrt(x)', detail: 'Druhá odmocnina čísla x.' },
    { name: 'pow', kind: 'Function', signature: 'math.pow(x, y)', detail: 'Mocnina x na y.' },
    { name: 'fabs', kind: 'Function', signature: 'math.fabs(x)', detail: 'Absolutní hodnota desetinného čísla x.' },
    { name: 'floor', kind: 'Function', signature: 'math.floor(x)', detail: 'Zaokrouhlí číslo dolů na celé číslo.' },
    { name: 'ceil', kind: 'Function', signature: 'math.ceil(x)', detail: 'Zaokrouhlí číslo nahoru na celé číslo.' },
    { name: 'hypot', kind: 'Function', signature: 'math.hypot(x, y)', detail: 'Eukleidovská vzdálenost sqrt(x*x + y*y).' },
    { name: 'isinf', kind: 'Function', signature: 'math.isinf(x)', detail: 'Vrátí True, pokud je x nekonečno.' },
    { name: 'isnan', kind: 'Function', signature: 'math.isnan(x)', detail: 'Vrátí True, pokud x není číslo (NaN).' }
];

let pythonProvidersRegistered = false;

export function generateTankScriptTypeDefinitions(functionsDoc) {
    const blocks = functionsDoc.map((entry) => {
        const docLines = [` * ${entry.description}`];
        for (const param of entry.params) {
            docLines.push(` * @param ${param.name} ${param.description}`);
        }
        if (entry.returnType && entry.returnType !== 'void') {
            docLines.push(` * @returns ${entry.returns}`);
        }
        const paramsSignature = entry.params
            .map((param) => `${param.name}: ${param.type || 'any'}`)
            .join(', ');
        const returnType = entry.returnType || 'void';

        return `/**\n${docLines.join('\n')}\n */\ndeclare function ${entry.name}(${paramsSignature}): ${returnType};`;
    });

    return `${blocks.join('\n\n')}\n`;
}

function formatPythonFunctionSignature(entry) {
    const params = entry.params
        .map((p) => `${p.name}: ${p.type === 'number' ? 'float' : p.type === 'boolean' ? 'bool' : 'any'}`)
        .join(', ');
    const ret = entry.returnType === 'number'
        ? 'float'
        : entry.returnType === 'boolean'
            ? 'bool'
            : 'None';
    return `${entry.pythonName}(${params}) -> ${ret}`;
}

function registerPythonProviders(monaco, functionsDoc) {
    if (pythonProvidersRegistered) return;
    pythonProvidersRegistered = true;

    const pyFunctionsByName = new Map(functionsDoc.map((entry) => [entry.pythonName, entry]));
    const mathByName = new Map(PYTHON_MATH_MEMBERS.map((entry) => [entry.name, entry]));

    monaco.languages.registerCompletionItemProvider('python', {
        triggerCharacters: ['.'],
        provideCompletionItems(model, position) {
            const linePrefix = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
            const word = model.getWordUntilPosition(position);
            const range = {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: word.startColumn,
                endColumn: word.endColumn
            };

            if (/\bmath\.\w*$/.test(linePrefix)) {
                return {
                    suggestions: PYTHON_MATH_MEMBERS.map((item) => ({
                        label: item.name,
                        kind: item.kind === 'Constant'
                            ? monaco.languages.CompletionItemKind.Constant
                            : monaco.languages.CompletionItemKind.Function,
                        detail: item.signature,
                        documentation: item.detail,
                        insertText: item.name,
                        range
                    }))
                };
            }

            const suggestions = [];

            for (const entry of functionsDoc) {
                const paramDocs = entry.params.map((p) => `- \`${p.name}\`: ${p.description}`).join('\n');
                const docText = paramDocs
                    ? `${entry.description}\n\n**Parametry:**\n${paramDocs}\n\n**Návratová hodnota:** ${entry.returns}`
                    : `${entry.description}\n\n**Návratová hodnota:** ${entry.returns}`;

                suggestions.push({
                    label: entry.pythonName,
                    kind: monaco.languages.CompletionItemKind.Function,
                    detail: formatPythonFunctionSignature(entry),
                    documentation: { value: docText },
                    insertText: entry.pythonName,
                    range
                });
            }

            suggestions.push({
                label: 'math',
                kind: monaco.languages.CompletionItemKind.Module,
                detail: 'module math',
                documentation: 'Matematické funkce a konstanty (vyžaduje import math).',
                insertText: 'math',
                range
            });

            for (const builtin of PYTHON_BUILTINS) {
                suggestions.push({
                    label: builtin.name,
                    kind: monaco.languages.CompletionItemKind.Function,
                    detail: builtin.signature,
                    documentation: builtin.detail,
                    insertText: builtin.name,
                    range
                });
            }

            for (const keyword of PYTHON_KEYWORDS) {
                suggestions.push({
                    label: keyword,
                    kind: monaco.languages.CompletionItemKind.Keyword,
                    insertText: keyword,
                    range
                });
            }

            return { suggestions };
        }
    });

    monaco.languages.registerHoverProvider('python', {
        provideHover(model, position) {
            const word = model.getWordAtPosition(position);
            if (!word) return null;

            const line = model.getLineContent(position.lineNumber);
            const prefix = line.slice(0, word.startColumn - 1);

            if (/\bmath\.$/.test(prefix)) {
                const mathEntry = mathByName.get(word.word);
                if (!mathEntry) return null;
                return {
                    range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn),
                    contents: [
                        { value: `\`\`\`python\n${mathEntry.signature}\n\`\`\`` },
                        { value: mathEntry.detail }
                    ]
                };
            }

            const fnEntry = pyFunctionsByName.get(word.word);
            if (!fnEntry) return null;

            const paramLines = fnEntry.params.map((p) => `- \`${p.name}\` - ${p.description}`).join('\n');
            const body = paramLines
                ? `${fnEntry.description}\n\n${paramLines}\n\n**Návratová hodnota:** ${fnEntry.returns}`
                : `${fnEntry.description}\n\n**Návratová hodnota:** ${fnEntry.returns}`;

            return {
                range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn),
                contents: [
                    { value: `\`\`\`python\ndef ${formatPythonFunctionSignature(fnEntry)}\n\`\`\`` },
                    { value: body }
                ]
            };
        }
    });

    monaco.languages.registerSignatureHelpProvider('python', {
        signatureHelpTriggerCharacters: ['(', ','],
        provideSignatureHelp(model, position) {
            const textBefore = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
            let depth = 0;
            let openParenIndex = -1;
            let commaCount = 0;

            for (let i = textBefore.length - 1; i >= 0; i--) {
                const ch = textBefore[i];
                if (ch === ')') {
                    depth++;
                } else if (ch === '(') {
                    if (depth === 0) {
                        openParenIndex = i;
                        break;
                    }
                    depth--;
                } else if (ch === ',' && depth === 0) {
                    commaCount++;
                }
            }

            if (openParenIndex === -1) return null;

            const callMatch = textBefore.slice(0, openParenIndex).match(/([a-zA-Z_]\w*)\s*$/);
            if (!callMatch) return null;

            const fnEntry = pyFunctionsByName.get(callMatch[1]);
            if (!fnEntry) return null;

            return {
                value: {
                    activeSignature: 0,
                    activeParameter: Math.min(commaCount, Math.max(0, fnEntry.params.length - 1)),
                    signatures: [
                        {
                            label: formatPythonFunctionSignature(fnEntry),
                            documentation: fnEntry.description,
                            parameters: fnEntry.params.map((p) => ({
                                label: `${p.name}: ${p.type === 'number' ? 'float' : p.type === 'boolean' ? 'bool' : 'any'}`,
                                documentation: p.description
                            }))
                        }
                    ]
                },
                dispose() {}
            };
        }
    });
}

export function createMonacoEditor(container, { functionsDoc, onContentChange }) {
    let editorInstance = null;
    let pendingValue = '';
    let pendingLanguage = 'javascript';
    const vsPath = new URL('../monaco/vs', window.location.href).href;

    const ready = new Promise((resolve, reject) => {
        if (typeof window.require !== 'function' || typeof window.require.config !== 'function') {
            reject(new Error('Monaco AMD loader nebyl načten.'));
            return;
        }

        window.require.config({
            paths: { vs: vsPath }
        });

        window.require(
            ['vs/editor/editor.main'],
            () => {
                const monaco = window.monaco;
                const jsDefaults = monaco.languages.typescript.javascriptDefaults;

                jsDefaults.setEagerModelSync(true);
                jsDefaults.setDiagnosticsOptions({
                    noSemanticValidation: false,
                    noSyntaxValidation: false
                });
                jsDefaults.setCompilerOptions({
                    target: monaco.languages.typescript.ScriptTarget.ES2015,
                    allowNonTsExtensions: true,
                    allowJs: true,
                    checkJs: false,
                    lib: ['es2015']
                });

                jsDefaults.addExtraLib(
                    generateTankScriptTypeDefinitions(functionsDoc),
                    'ts:filename/tankscript.d.ts'
                );

                registerPythonProviders(monaco, functionsDoc);

                editorInstance = monaco.editor.create(container, {
                    value: pendingValue,
                    language: pendingLanguage,
                    theme: 'vs',
                    automaticLayout: true,
                    fixedOverflowWidgets: true,
                    minimap: { enabled: false },
                    fontSize: 14,
                    fontFamily: "'Cascadia Code', 'Consolas', 'Courier New', monospace",
                    tabSize: 4,
                    insertSpaces: true,
                    scrollBeyondLastLine: false,
                    lineNumbersMinChars: 3,
                    padding: { top: 10, bottom: 10 },
                    quickSuggestions: {
                        other: true,
                        comments: false,
                        strings: false
                    },
                    suggestOnTriggerCharacters: true,
                    parameterHints: { enabled: true },
                    wordBasedSuggestions: 'currentDocument',
                    roundedSelection: true,
                    renderLineHighlight: 'line'
                });

                editorInstance.onDidChangeModelContent(() => {
                    if (onContentChange) {
                        onContentChange(editorInstance);
                    }
                });

                resolve(editorInstance);
            },
            (error) => {
                console.error('Nepodařilo se načíst Monaco Editor:', error);
                reject(error);
            }
        );
    });

    return {
        ready,
        getValue() {
            return editorInstance ? editorInstance.getValue() : pendingValue;
        },
        setValue(value, selection = null) {
            pendingValue = value;
            if (!editorInstance) return;
            editorInstance.setValue(value);
            if (selection) {
                editorInstance.setSelection(selection);
            }
        },
        setLanguage(language) {
            pendingLanguage = language;
            if (!editorInstance || !window.monaco) return;
            const model = editorInstance.getModel();
            if (model) {
                window.monaco.editor.setModelLanguage(model, language);
            }
        },
        getSelection() {
            return editorInstance ? editorInstance.getSelection() : null;
        },
        layout() {
            if (editorInstance) editorInstance.layout();
        },
        focus() {
            if (editorInstance) editorInstance.focus();
        },
        getInstance() {
            return editorInstance;
        }
    };
}
