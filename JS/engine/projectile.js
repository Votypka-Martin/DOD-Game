import { GAME_CONFIG } from '../config.js';
import { Vector } from './vector.js';
import { CircleCollider } from './colliders.js';
import { CollisionDetection } from './collisionDetection.js';
import { GameAnimation } from './animation.js';

export class Projectile {
    #moveVector;
    #animation;
    #position;
    #collider;
    #exploding = false;
    #expired = false;
    #angle;
    #walls;
    #enemy;

    constructor({ position, speed, angle, images, walls, enemy, context }) {
        this.#angle = angle;
        this.#moveVector = new Vector(0, -speed).rotate(angle);
        this.#animation = new GameAnimation(images, GAME_CONFIG.ANIMATION_TICKS_PER_FRAME, 1, context);
        this.#animation.onAnimationDone = () => {
            this.#expired = true;
        };
        this.#collider = new CircleCollider(position, GAME_CONFIG.PROJECTILE_RADIUS);
        this.#position = position;
        this.#walls = walls;
        this.#enemy = enemy;
    }

    get expired() {
        return this.#expired;
    }

    update() {
        if (this.#exploding) {
            this.#animation.tick(1);
            return;
        }

        this.#position.add(this.#moveVector);

        if (this.#enemy && CollisionDetection.checkCircleCollision(this.#enemy.collider, this.#collider)) {
            this.#enemy.takeDamage(GAME_CONFIG.PROJECTILE_DAMAGE);
            this.#exploding = true;
            return;
        }

        for (const wall of this.#walls) {
            if (CollisionDetection.checkRectCircleCollision(wall.collider, this.#collider)) {
                this.#exploding = true;
                break;
            }
        }
    }

    draw() {
        this.#animation.draw(this.#position, this.#angle);
    }
}
