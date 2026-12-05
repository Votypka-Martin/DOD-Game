import { GAME_CONFIG } from '../config.js';
import { Vector } from './vector.js';
import { CircleCollider } from './colliders.js';
import { Wall } from './wall.js';
import { Tank } from './tank.js';
import { loadGameAssets } from './assetManager.js';

function toCanvasVector([x, y]) {
    return new Vector(x, GAME_CONFIG.ARENA_HEIGHT - y);
}

function createBoundaryWalls(context) {
    const w = GAME_CONFIG.ARENA_WIDTH;
    const h = GAME_CONFIG.ARENA_HEIGHT;
    const t = GAME_CONFIG.WALL_BORDER_THICKNESS;
    return [
        new Wall(new Vector(w / 2, -t / 2), w, t, null, context),
        new Wall(new Vector(w / 2, h + t / 2), w, t, null, context),
        new Wall(new Vector(-t / 2, h / 2), t, h, null, context),
        new Wall(new Vector(w + t / 2, h / 2), t, h, null, context)
    ];
}

function getAngleToTargetDegrees(sourceTank, targetTank) {
    const dx = targetTank.position.x - sourceTank.position.x;
    const dy = sourceTank.position.y - targetTank.position.y;
    return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function createEnemyAiController(aiConfig, tank, playerTank) {
    if (!aiConfig) return null;

    if (aiConfig.type === 'patrolHorizontal') {
        let angle = aiConfig.initialAngle ?? 180;
        const minX = aiConfig.minX ?? 50;
        const maxX = aiConfig.maxX ?? 450;
        return {
            stepTick() {
                if (tank.position.x < minX) {
                    angle = 0;
                } else if (tank.position.x > maxX) {
                    angle = 180;
                }
                tank.enqueueCommand({ type: 'move', angle });
            },
            stop() {}
        };
    }

    if (aiConfig.type === 'turretShooter') {
        const interval = aiConfig.shootIntervalTicks ?? 90;
        const jitter = aiConfig.aimJitter ?? 6;
        let ticks = Math.floor(interval / 2);
        return {
            stepTick() {
                ticks++;
                if (ticks >= interval && playerTank) {
                    ticks = 0;
                    const baseAngle = getAngleToTargetDegrees(tank, playerTank);
                    const offset = (Math.random() * 2 - 1) * jitter;
                    tank.enqueueCommand({ type: 'shoot', angle: baseAngle + offset });
                }
            },
            stop() {}
        };
    }

    if (aiConfig.type === 'patrolAndShoot') {
        let angle = aiConfig.initialAngle ?? 180;
        const minX = aiConfig.minX ?? 60;
        const maxX = aiConfig.maxX ?? 440;
        const interval = aiConfig.shootIntervalTicks ?? 95;
        const jitter = aiConfig.aimJitter ?? 7;
        let shootTicks = Math.floor(interval / 2);

        return {
            stepTick() {
                if (tank.position.x < minX) {
                    angle = 0;
                } else if (tank.position.x > maxX) {
                    angle = 180;
                }
                tank.enqueueCommand({ type: 'move', angle });

                shootTicks++;
                if (shootTicks >= interval && playerTank) {
                    shootTicks = 0;
                    const baseAngle = getAngleToTargetDegrees(tank, playerTank);
                    const offset = (Math.random() * 2 - 1) * jitter;
                    tank.enqueueCommand({ type: 'shoot', angle: baseAngle + offset });
                }
            },
            stop() {}
        };
    }

    if (aiConfig.type === 'bossFighter') {
        const minX = aiConfig.minX ?? 60;
        const maxX = aiConfig.maxX ?? 440;
        const minYCanvas = GAME_CONFIG.ARENA_HEIGHT - (aiConfig.maxY ?? 450);
        const maxYCanvas = GAME_CONFIG.ARENA_HEIGHT - (aiConfig.minY ?? 330);
        const baseInterval = aiConfig.shootIntervalTicks ?? 80;
        const jitter = aiConfig.aimJitter ?? 5;

        let dirX = -1;
        let dirY = 0.35;
        let moveChangeTicks = 0;
        let shootTicks = 30;

        return {
            stepTick() {
                const enraged = tank.health <= tank.maxHealth * 0.5;
                const turnPeriod = enraged ? 95 : 140;

                moveChangeTicks++;
                if (moveChangeTicks >= turnPeriod) {
                    moveChangeTicks = 0;
                    dirY = -dirY;
                    if (Math.random() < 0.45) {
                        dirX = -dirX;
                    }
                }

                if (tank.position.x < minX) dirX = 1;
                else if (tank.position.x > maxX) dirX = -1;

                if (tank.position.y < minYCanvas) dirY = Math.abs(dirY) || 0.4;
                else if (tank.position.y > maxYCanvas) dirY = -Math.abs(dirY) || -0.4;

                const moveAngle = (Math.atan2(-dirY, dirX) * 180) / Math.PI;
                tank.enqueueCommand({ type: 'move', angle: moveAngle });

                shootTicks++;
                const activeInterval = enraged
                    ? Math.max(GAME_CONFIG.SHOOT_COOLDOWN_TICKS, baseInterval - 10)
                    : baseInterval;
                if (shootTicks >= activeInterval && playerTank) {
                    shootTicks = 0;
                    const aimAngle = getAngleToTargetDegrees(tank, playerTank);
                    const offset = (Math.random() * 2 - 1) * jitter;
                    tank.setRadarAngleAndSpread(aimAngle, 12);
                    tank.enqueueCommand({ type: 'shoot', angle: aimAngle + offset });
                }
            },
            stop() {}
        };
    }

    return null;
}

export class GameEngine {
    #canvas;
    #context;
    #boundaryWalls;
    #assets = null;
    #currentLevel = null;

    #playerTank = null;
    #enemyTank = null;
    #walls = [];
    #target = null;

    #playerRuntime = null;
    #enemyController = null;

    #running = false;
    #rafId = null;
    #lastFrameTime = 0;
    #accumulator = 0;

    #callbacks;

    constructor(canvasContainer, callbacks = {}) {
        this.#canvas = document.createElement('canvas');
        this.#canvas.width = GAME_CONFIG.ARENA_WIDTH;
        this.#canvas.height = GAME_CONFIG.ARENA_HEIGHT;
        this.#context = this.#canvas.getContext('2d');
        canvasContainer.appendChild(this.#canvas);

        this.#boundaryWalls = createBoundaryWalls(this.#context);
        this.#callbacks = {
            onHealthChange: callbacks.onHealthChange || (() => {}),
            onEnemyPresenceChange: callbacks.onEnemyPresenceChange || (() => {}),
            onStateChange: callbacks.onStateChange || (() => {}),
            onFinish: callbacks.onFinish || (() => {}),
            onError: callbacks.onError || (() => {})
        };
    }

    get isRunning() {
        return this.#running;
    }

    async loadLevel(levelConfig) {
        this.stop();
        this.#currentLevel = levelConfig;

        if (!this.#assets) {
            this.#assets = await loadGameAssets();
        }

        this.#resetSceneFromLevel(levelConfig);
        this.drawScene();
    }

    #resetSceneFromLevel(levelConfig) {
        this.#playerTank = null;
        this.#enemyTank = null;
        this.#walls = [...this.#boundaryWalls];

        if (levelConfig.walls) {
            for (const wall of levelConfig.walls) {
                this.#walls.push(
                    new Wall(
                        toCanvasVector(wall.position),
                        wall.width,
                        wall.height,
                        this.#assets.wall,
                        this.#context
                    )
                );
            }
        }

        this.#target = levelConfig.target
            ? new CircleCollider(
                toCanvasVector(levelConfig.target.position),
                levelConfig.target.radius
            )
            : null;

        if (levelConfig.player) {
            this.#playerTank = new Tank({
                position: toCanvasVector(levelConfig.player.position),
                trackAngle: levelConfig.player.trackAngle,
                turretAngle: levelConfig.player.turretAngle,
                radarAngle: levelConfig.player.radarAngle,
                radarSpread: levelConfig.player.radarSpread,
                maxHealth: levelConfig.player.maxHealth ?? GAME_CONFIG.TANK_MAX_HEALTH,
                sprites: {
                    tracks: this.#assets.tracks,
                    turret: this.#assets.turret1,
                    radar: this.#assets.radar,
                    projectiles: this.#assets.projectiles
                },
                walls: this.#walls,
                context: this.#context,
                onHealthChange: (value, max) => this.#callbacks.onHealthChange('player', value, max)
            });
        }

        if (levelConfig.enemy) {
            this.#enemyTank = new Tank({
                position: toCanvasVector(levelConfig.enemy.position),
                trackAngle: levelConfig.enemy.trackAngle,
                turretAngle: levelConfig.enemy.turretAngle,
                radarAngle: levelConfig.enemy.radarAngle,
                radarSpread: levelConfig.enemy.radarSpread,
                maxHealth: levelConfig.enemy.maxHealth ?? GAME_CONFIG.TANK_MAX_HEALTH,
                sprites: {
                    tracks: this.#assets.tracks,
                    turret: this.#assets.turret2,
                    radar: this.#assets.radar,
                    projectiles: this.#assets.projectiles
                },
                walls: this.#walls,
                context: this.#context,
                onHealthChange: (value, max) => this.#callbacks.onHealthChange('enemy', value, max)
            });
            this.#callbacks.onEnemyPresenceChange(true);
        } else {
            this.#callbacks.onHealthChange('enemy', GAME_CONFIG.TANK_MAX_HEALTH, GAME_CONFIG.TANK_MAX_HEALTH);
            this.#callbacks.onEnemyPresenceChange(false);
        }

        if (this.#playerTank && this.#enemyTank) {
            this.#playerTank.setEnemy(this.#enemyTank);
            this.#enemyTank.setEnemy(this.#playerTank);
        }
    }

    async start({ code, createPlayerRuntime, createEnemyRuntime = null }) {
        if (this.#running || !this.#currentLevel) return;

        if (!this.#assets) {
            this.#assets = await loadGameAssets();
        }

        this.#resetSceneFromLevel(this.#currentLevel);
        this.drawScene();

        try {
            this.#playerRuntime = createPlayerRuntime(code, this.#playerTank);
            this.#enemyController = null;

            if (this.#enemyTank && this.#currentLevel.enemy) {
                if (this.#currentLevel.enemy.ai) {
                    this.#enemyController = createEnemyAiController(
                        this.#currentLevel.enemy.ai,
                        this.#enemyTank,
                        this.#playerTank
                    );
                } else if (this.#currentLevel.enemy.script && createEnemyRuntime) {
                    this.#enemyController = createEnemyRuntime(this.#currentLevel.enemy.script, this.#enemyTank);
                }
            }
        } catch (error) {
            this.#cleanupRuntimes();
            this.#callbacks.onStateChange(false);
            this.#callbacks.onError(error);
            return;
        }

        this.#running = true;
        this.#accumulator = 0;
        this.#lastFrameTime = performance.now();
        this.#callbacks.onStateChange(true);

        const frame = (now) => {
            if (!this.#running) return;

            const elapsed = Math.min(now - this.#lastFrameTime, GAME_CONFIG.FIXED_STEP_MS * GAME_CONFIG.MAX_STEPS_PER_FRAME);
            this.#lastFrameTime = now;
            this.#accumulator += elapsed;

            let steps = 0;
            while (this.#accumulator >= GAME_CONFIG.FIXED_STEP_MS && steps < GAME_CONFIG.MAX_STEPS_PER_FRAME) {
                this.#accumulator -= GAME_CONFIG.FIXED_STEP_MS;
                steps++;

                const outcome = this.#stepSimulation();
                if (outcome) {
                    this.drawScene();
                    this.#finishRun(outcome);
                    return;
                }
            }

            this.drawScene();
            this.#rafId = requestAnimationFrame(frame);
        };

        // Run one immediate tick so visual response starts without waiting for the next frame
        const immediateOutcome = this.#stepSimulation();
        this.drawScene();
        if (immediateOutcome) {
            this.#finishRun(immediateOutcome);
            return;
        }

        this.#rafId = requestAnimationFrame(frame);
    }

    stop() {
        if (this.#rafId !== null) {
            cancelAnimationFrame(this.#rafId);
            this.#rafId = null;
        }
        const wasRunning = this.#running;
        this.#running = false;
        this.#cleanupRuntimes();
        if (wasRunning) {
            this.#callbacks.onStateChange(false);
        }
    }

    #cleanupRuntimes() {
        if (this.#playerRuntime && typeof this.#playerRuntime.stop === 'function') {
            this.#playerRuntime.stop();
        }
        if (this.#enemyController && typeof this.#enemyController.stop === 'function') {
            this.#enemyController.stop();
        }
        this.#playerRuntime = null;
        this.#enemyController = null;
    }

    #stepSimulation() {
        try {
            if (this.#playerRuntime) {
                this.#playerRuntime.stepTick();
            }
            if (this.#enemyController) {
                this.#enemyController.stepTick();
            }
        } catch (error) {
            return { status: 'error', error };
        }

        if (this.#playerTank) this.#playerTank.update();
        if (this.#enemyTank) this.#enemyTank.update();

        if (this.#evaluateCondition(this.#currentLevel.fail)) {
            return { status: 'fail' };
        }
        if (this.#evaluateCondition(this.#currentLevel.goal)) {
            return { status: 'goal' };
        }
        return null;
    }

    #finishRun(outcome) {
        this.stop();
        if (outcome.status === 'error') {
            this.#callbacks.onError(outcome.error);
        } else {
            this.#callbacks.onFinish(outcome);
        }
    }

    #evaluateCondition(condition) {
        if (!condition || condition.type === 'none') return false;

        switch (condition.type) {
            case 'reachTarget':
                return Boolean(this.#playerTank && this.#target && this.#playerTank.collider.collideWith(this.#target));
            case 'stopInTarget':
                return Boolean(
                    this.#playerTank &&
                    this.#target &&
                    this.#playerTank.isStopped &&
                    this.#playerTank.collider.collideWith(this.#target)
                );
            case 'destroyEnemy':
                return Boolean(this.#enemyTank && this.#enemyTank.health <= 0);
            case 'playerDestroyed':
                return Boolean(this.#playerTank && this.#playerTank.health <= 0);
            default:
                return false;
        }
    }

    drawScene() {
        this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
        if (this.#target) {
            this.#target.draw(this.#context, '#16a34a');
        }
        for (const wall of this.#walls) {
            wall.draw();
        }
        if (!this.#playerTank) return;

        this.#playerTank.drawTracks();
        if (this.#enemyTank) this.#enemyTank.drawTracks();

        this.#playerTank.drawProjectiles();
        if (this.#enemyTank) this.#enemyTank.drawProjectiles();

        this.#playerTank.drawTurret();
        if (this.#enemyTank) this.#enemyTank.drawTurret();

        this.#playerTank.drawRadarSpread();
        if (this.#enemyTank) this.#enemyTank.drawRadarSpread();

        this.#playerTank.drawRadar();
        if (this.#enemyTank) this.#enemyTank.drawRadar();
    }
}
