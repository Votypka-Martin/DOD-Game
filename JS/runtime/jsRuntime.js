import { GAME_CONFIG } from '../config.js';
import { createTankApi } from './tankApi.js';

function formatRuntimeError(error, phase) {
    if (!error) {
        return new Error('Neznámá chyba v programu.');
    }

    if (phase === 'compile') {
        const line = error.loc && typeof error.loc.line === 'number' ? error.loc.line : null;
        const rawMessage = (error.message || String(error)).split('\n')[0].replace(/^unknown:\s*/i, '');
        const prefix = line ? `Syntaktická chyba na řádku ${line}: ` : 'Syntaktická chyba v kódu: ';
        return new Error(prefix + rawMessage);
    }

    const message = error.message || String(error);
    return new Error(`Chyba za běhu programu: ${message}`);
}

export function createJsRuntime(sourceCode, tank) {
    const api = createTankApi(tank);
    let transpiledCode = '';

    try {
        transpiledCode = window.Babel.transform(sourceCode || '', {
            presets: ['es2015']
        }).code;
    } catch (error) {
        throw formatRuntimeError(error, 'compile');
    }

    let yieldRequested = false;

    const initSandbox = (interpreter, globalObject) => {
        const bind = (name, fn, yields = false) => {
            const wrapped = interpreter.createNativeFunction((...args) => {
                if (yields) {
                    yieldRequested = true;
                }
                return fn(...args);
            });
            interpreter.setProperty(globalObject, name, wrapped);
        };

        bind('jedVeSmeru', (uhel) => api.move(uhel), true);
        bind('zastav', () => api.stop(), true);
        bind('vystrel', (uhel) => api.shoot(uhel), true);
        bind('skenuj', (smer, rozptyl) => api.scan(smer, rozptyl), true);
        bind('poziceX', () => api.getX());
        bind('poziceY', () => api.getY());
        bind('narazDoZdi', () => api.isWallHit());
        bind('zivoty', () => api.getHealth());
        bind('zivotyProtivnika', () => api.getEnemyHealth());
    };

    let interpreter;
    try {
        interpreter = new window.Interpreter(transpiledCode, initSandbox);
    } catch (error) {
        throw formatRuntimeError(error, 'compile');
    }

    let finished = false;

    return {
        stepTick() {
            if (finished) return;
            yieldRequested = false;

            try {
                for (let i = 0; i < GAME_CONFIG.INTERPRETER_STEPS_PER_TICK; i++) {
                    const hasMore = interpreter.step();
                    if (!hasMore) {
                        finished = true;
                        break;
                    }
                    if (yieldRequested) {
                        break;
                    }
                }
            } catch (error) {
                finished = true;
                throw formatRuntimeError(error, 'runtime');
            }
        },
        stop() {
            finished = true;
        }
    };
}
