import { GAME_CONFIG } from '../config.js';

export function createTankApi(tank) {
    return Object.freeze({
        move(angle) {
            tank.enqueueCommand({ type: 'move', angle: Number(angle) });
        },
        stop() {
            tank.enqueueCommand({ type: 'stop' });
        },
        shoot(angle) {
            tank.enqueueCommand({ type: 'shoot', angle: Number(angle) });
        },
        scan(angle, spread) {
            tank.setRadarAngleAndSpread(Number(angle), Number(spread));
            return tank.getDistanceFromEnemy();
        },
        getX() {
            return tank.position.x;
        },
        getY() {
            return GAME_CONFIG.ARENA_HEIGHT - tank.position.y;
        },
        isWallHit() {
            return tank.wallHit;
        },
        getHealth() {
            return tank.health;
        },
        getEnemyHealth() {
            return tank.enemy ? tank.enemy.health : 0;
        }
    });
}
