import { createTankApi } from './tankApi.js';

function builtinRead(filename) {
    const Sk = window.Sk;
    if (Sk.builtinFiles === undefined || Sk.builtinFiles.files[filename] === undefined) {
        throw new Error(`Modul nebyl nalezen: '${filename}'`);
    }
    return Sk.builtinFiles.files[filename];
}

function encodePythonUnicodeIdentifiers(code) {
    let out = '';
    let i = 0;
    const len = code.length;

    while (i < len) {
        const ch = code[i];

        if (ch === '#') {
            while (i < len && code[i] !== '\n') {
                out += code[i++];
            }
            continue;
        }

        if (ch === '"' || ch === "'") {
            const isTriple = code.slice(i, i + 3) === ch.repeat(3);
            const delim = isTriple ? ch.repeat(3) : ch;
            out += delim;
            i += delim.length;
            while (i < len) {
                if (code[i] === '\\' && i + 1 < len) {
                    out += code[i] + code[i + 1];
                    i += 2;
                    continue;
                }
                if (code.slice(i, i + delim.length) === delim) {
                    out += delim;
                    i += delim.length;
                    break;
                }
                out += code[i++];
            }
            continue;
        }

        if (ch.charCodeAt(0) > 127 && /\p{L}/u.test(ch)) {
            out += `_u${ch.charCodeAt(0).toString(16).padStart(4, '0')}_`;
            i++;
            continue;
        }

        out += ch;
        i++;
    }

    return out;
}

function decodePythonUnicodeIdentifiers(text) {
    return text.replace(/_u([0-9a-f]{4})_/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
}

function formatPythonError(error) {
    if (!error) {
        return new Error('Neznámá chyba v Python programu.');
    }

    const Sk = window.Sk;
    if (Sk && error instanceof Sk.builtin.BaseException) {
        const typeName = error.tp$name || 'Error';
        const tb = Array.isArray(error.traceback) && error.traceback.length > 0
            ? error.traceback[error.traceback.length - 1]
            : null;
        const line = tb && typeof tb.lineno === 'number' ? tb.lineno : null;
        const raw = decodePythonUnicodeIdentifiers(
            typeof error.toString === 'function' ? error.toString() : String(error)
        );

        if (typeName === 'SyntaxError' || typeName === 'IndentationError' || typeName === 'TabError') {
            const prefix = line ? `Syntaktická chyba (Python) na řádku ${line}: ` : 'Syntaktická chyba (Python): ';
            return new Error(prefix + raw);
        }

        const prefix = line ? `Chyba v Pythonu na řádku ${line}: ` : 'Chyba v Pythonu: ';
        return new Error(prefix + raw);
    }

    return new Error(`Chyba v Pythonu: ${decodePythonUnicodeIdentifiers(error.message || String(error))}`);
}

function createYieldSuspension(returnPyValue) {
    const Sk = window.Sk;
    const susp = new Sk.misceval.Suspension();
    susp.resume = () => returnPyValue;
    susp.data = { type: 'TankScript.yield' };
    return susp;
}

function checkArgCount(funcName, actual, expected) {
    if (actual !== expected) {
        const Sk = window.Sk;
        throw new Sk.builtin.TypeError(
            `Funkce ${funcName}() očekává přesně ${expected} argumentů, ale dostala ${actual}.`
        );
    }
}

function toFiniteNumber(pyValue, funcName, argName) {
    const Sk = window.Sk;
    const jsValue = Sk.ffi.remapToJs(pyValue);
    if (typeof jsValue !== 'number' || Number.isNaN(jsValue)) {
        throw new Sk.builtin.TypeError(`Funkce ${funcName}() očekává číselný parametr '${argName}'.`);
    }
    return jsValue;
}

export function createPythonRuntime(sourceCode, tank) {
    const Sk = window.Sk;
    if (!Sk) {
        throw new Error('Interpret Pythonu (Skulpt) nebyl načten.');
    }

    const api = createTankApi(tank);

    Sk.configure({
        __future__: Sk.python3,
        output: () => {},
        read: builtinRead,
        execLimit: null,
        yieldLimit: 12
    });

    Sk.builtins['jed_ve_smeru'] = new Sk.builtin.func(function (uhel) {
        checkArgCount('jed_ve_smeru', arguments.length, 1);
        const angle = toFiniteNumber(uhel, 'jed_ve_smeru', 'uhel');
        api.move(angle);
        return createYieldSuspension(Sk.builtin.none.none$);
    });

    Sk.builtins['zastav'] = new Sk.builtin.func(function () {
        checkArgCount('zastav', arguments.length, 0);
        api.stop();
        return createYieldSuspension(Sk.builtin.none.none$);
    });

    Sk.builtins['vystrel'] = new Sk.builtin.func(function (uhel) {
        checkArgCount('vystrel', arguments.length, 1);
        const angle = toFiniteNumber(uhel, 'vystrel', 'uhel');
        api.shoot(angle);
        return createYieldSuspension(Sk.builtin.none.none$);
    });

    Sk.builtins['skenuj'] = new Sk.builtin.func(function (smer, rozptyl) {
        checkArgCount('skenuj', arguments.length, 2);
        const angle = toFiniteNumber(smer, 'skenuj', 'smer');
        const spread = toFiniteNumber(rozptyl, 'skenuj', 'rozptyl');
        const distance = api.scan(angle, spread);
        return createYieldSuspension(new Sk.builtin.float_(distance));
    });

    Sk.builtins['pozice_x'] = new Sk.builtin.func(function () {
        checkArgCount('pozice_x', arguments.length, 0);
        return new Sk.builtin.float_(api.getX());
    });

    Sk.builtins['pozice_y'] = new Sk.builtin.func(function () {
        checkArgCount('pozice_y', arguments.length, 0);
        return new Sk.builtin.float_(api.getY());
    });

    Sk.builtins['naraz_do_zdi'] = new Sk.builtin.func(function () {
        checkArgCount('naraz_do_zdi', arguments.length, 0);
        return new Sk.builtin.bool(api.isWallHit());
    });

    Sk.builtins['zivoty'] = new Sk.builtin.func(function () {
        checkArgCount('zivoty', arguments.length, 0);
        return new Sk.builtin.float_(api.getHealth());
    });

    Sk.builtins['zivoty_protivnika'] = new Sk.builtin.func(function () {
        checkArgCount('zivoty_protivnika', arguments.length, 0);
        return new Sk.builtin.float_(api.getEnemyHealth());
    });

    const normalizedCode = encodePythonUnicodeIdentifiers((sourceCode || '').trimEnd() + '\n');

    let currentSuspension = null;
    let finished = false;
    let started = false;
    let waitingPromise = false;
    let asyncError = null;

    function handleStepResult(result) {
        if (!(result instanceof Sk.misceval.Suspension)) {
            currentSuspension = null;
            finished = true;
            return;
        }

        if (result.data && result.data.type === 'Sk.promise' && result.data.promise) {
            waitingPromise = true;
            currentSuspension = result;
            result.data.promise.then(
                (val) => {
                    if (finished) return;
                    waitingPromise = false;
                    try {
                        Sk.execStart = Date.now();
                        result.data.result = val;
                        handleStepResult(result.resume());
                    } catch (error) {
                        finished = true;
                        asyncError = formatPythonError(error);
                    }
                },
                (err) => {
                    if (finished) return;
                    waitingPromise = false;
                    finished = true;
                    asyncError = formatPythonError(err);
                }
            );
            return;
        }

        currentSuspension = result;
    }

    // Run initial compilation + first tick immediately during init so syntax errors surface right away
    try {
        Sk.execStart = Date.now();
        started = true;
        const initialResult = Sk.importMainWithBody('<stdin>', false, normalizedCode, true);
        handleStepResult(initialResult);
    } catch (error) {
        finished = true;
        throw formatPythonError(error);
    }

    return {
        stepTick() {
            if (asyncError) {
                const err = asyncError;
                asyncError = null;
                throw err;
            }
            if (finished || waitingPromise || !started || !currentSuspension) {
                return;
            }

            try {
                Sk.execStart = Date.now();
                const next = currentSuspension.resume();
                handleStepResult(next);
            } catch (error) {
                finished = true;
                currentSuspension = null;
                throw formatPythonError(error);
            }
        },
        stop() {
            finished = true;
            waitingPromise = false;
            currentSuspension = null;
        }
    };
}
