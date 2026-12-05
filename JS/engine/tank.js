import { GAME_CONFIG } from '../config.js';
import { Vector } from './vector.js';
import { Line } from './line.js';
import { CircleCollider } from './colliders.js';
import { CollisionDetection } from './collisionDetection.js';
import { GameAnimation } from './animation.js';
import { Projectile } from './projectile.js';

function degreesToCanvasRadians(degrees) {
    return -((degrees - 90) / 180) * Math.PI;
}

export class Tank {
    #tracks;
    #turret;
    #radar;
    #projectileImages;
    #commands = [];
    #projectiles = [];
    #enemy = null;
    #collider;
    #speed = 0;
    #position;
    #turretAngle = 0;
    #trackAngle = 0;
    #radarAngle = 0;
    #radarSpread = Math.PI / 4;
    #radarDisplayTicks = 0;
    #shootCooldown = 0;
    #context;
    #moveVector;
    #walls;
    #wallHit = false;
    #maxHealth = GAME_CONFIG.TANK_MAX_HEALTH;
    #health = GAME_CONFIG.TANK_MAX_HEALTH;
    #onHealthChange;

    constructor({
        position,
        turretAngle = 90,
        trackAngle = 90,
        radarAngle = 90,
        radarSpread = 45,
        maxHealth = GAME_CONFIG.TANK_MAX_HEALTH,
        sprites,
        walls,
        context,
        onHealthChange = () => {}
    }) {
        this.#position = position;
        this.#turretAngle = degreesToCanvasRadians(turretAngle);
        this.#trackAngle = degreesToCanvasRadians(trackAngle);
        this.#radarAngle = degreesToCanvasRadians(radarAngle);
        this.#radarSpread = (radarSpread / 180) * Math.PI;
        this.#maxHealth = maxHealth;
        this.#health = maxHealth;
        this.#collider = new CircleCollider(position, GAME_CONFIG.TANK_RADIUS);
        this.#tracks = new GameAnimation(sprites.tracks, GAME_CONFIG.ANIMATION_TICKS_PER_FRAME, Infinity, context);
        this.#turret = new GameAnimation(sprites.turret, GAME_CONFIG.ANIMATION_TICKS_PER_FRAME, Infinity, context);
        this.#radar = new GameAnimation(sprites.radar, Infinity, Infinity, context);
        this.#projectileImages = sprites.projectiles;
        this.#walls = walls;
        this.#context = context;
        this.#moveVector = new Vector(0, 0);
        this.#onHealthChange = onHealthChange;
        this.#onHealthChange(this.#health, this.#maxHealth);
    }

    get health() {
        return this.#health;
    }

    get maxHealth() {
        return this.#maxHealth;
    }

    get isStopped() {
        return this.#speed === 0 && this.#moveVector.isZero;
    }

    set health(value) {
        this.#health = Math.max(0, Math.min(this.#maxHealth, value));
        this.#onHealthChange(this.#health, this.#maxHealth);
    }

    get pendingCommandCount() {
        return this.#commands.length;
    }

    get collider() {
        return this.#collider;
    }

    get wallHit() {
        return this.#wallHit;
    }

    get position() {
        return this.#position;
    }

    get enemy() {
        return this.#enemy;
    }

    enqueueCommand(command) {
        this.#commands.push(command);
    }

    setEnemy(enemy) {
        this.#enemy = enemy;
    }

    takeDamage(amount = GAME_CONFIG.PROJECTILE_DAMAGE) {
        this.health -= amount;
    }

    getDistanceFromEnemy() {
        if (!this.#enemy) return Infinity;

        const radarDistance = GAME_CONFIG.RADAR_DISTANCE;
        const vec1 = new Vector(0, -radarDistance)
            .rotate(this.#radarAngle - this.#radarSpread / 2)
            .add(this.#position);
        const vec2 = new Vector(0, -radarDistance)
            .rotate(this.#radarAngle + this.#radarSpread / 2)
            .add(this.#position);
        const line1 = new Line(this.#position, vec1);
        const line2 = new Line(this.#position, vec2);
        const vector = this.#enemy.position.difference(this.#position);

        if (
            CollisionDetection.circleLineIntersection(this.#enemy.collider, line1) ||
            CollisionDetection.circleLineIntersection(this.#enemy.collider, line2)
        ) {
            return vector.size;
        }

        let angle = (vector.angle + (Math.PI * 5) / 2) % (Math.PI * 2);
        let angle1 = (this.#radarAngle + this.#radarSpread / 2 + Math.PI * 2) % (Math.PI * 2);
        let angle2 = (this.#radarAngle - this.#radarSpread / 2 + Math.PI * 2) % (Math.PI * 2);
        if (angle1 < angle2) {
            const da = Math.PI * 2 - angle2;
            angle2 = 0;
            angle1 += da;
            angle += da;
        }
        if (angle > angle2 && angle < angle1) {
            return vector.size;
        }
        return Infinity;
    }

    moveInDirection(angle) {
        const numericAngle = Number(angle);
        if (!Number.isFinite(numericAngle)) return;
        this.#speed = GAME_CONFIG.TANK_SPEED;
        this.#trackAngle = degreesToCanvasRadians(numericAngle);
        this.#moveVector = new Vector(0, -this.#speed).rotate(this.#trackAngle);
    }

    stop() {
        this.#speed = 0;
        this.#moveVector = new Vector(0, 0);
    }

    shoot(angle) {
        const numericAngle = Number(angle);
        if (!Number.isFinite(numericAngle)) return;
        if (this.#shootCooldown > 0) return;

        this.#shootCooldown = GAME_CONFIG.SHOOT_COOLDOWN_TICKS;
        this.#turretAngle = degreesToCanvasRadians(numericAngle);

        const spawnPosition = new Vector(0, -GAME_CONFIG.TANK_RADIUS)
            .rotate(this.#turretAngle)
            .add(this.#position);

        const projectile = new Projectile({
            position: spawnPosition,
            speed: GAME_CONFIG.PROJECTILE_SPEED,
            angle: this.#turretAngle,
            images: this.#projectileImages,
            walls: this.#walls,
            enemy: this.#enemy,
            context: this.#context
        });
        this.#projectiles.push(projectile);
    }

    setRadarAngleAndSpread(angle, spread) {
        const numericAngle = Number(angle);
        const numericSpread = Number(spread);
        if (!Number.isFinite(numericAngle) || !Number.isFinite(numericSpread)) return;
        this.#radarAngle = degreesToCanvasRadians(numericAngle);
        this.#radarSpread = (Math.max(0, numericSpread) / 180) * Math.PI;
        this.#radarDisplayTicks = GAME_CONFIG.RADAR_DISPLAY_TICKS;
    }

    executeCommand(command) {
        switch (command.type) {
            case 'move':
                this.moveInDirection(command.angle);
                break;
            case 'shoot':
                this.shoot(command.angle);
                break;
            case 'stop':
                this.stop();
                break;
            case 'scan':
                this.setRadarAngleAndSpread(command.angle, command.spread);
                break;
        }
    }

    update() {
        if (this.#shootCooldown > 0) {
            this.#shootCooldown--;
        }
        if (this.#radarDisplayTicks > 0) {
            this.#radarDisplayTicks--;
        }

        for (const command of this.#commands) {
            this.executeCommand(command);
        }
        this.#commands.length = 0;

        this.#move();
        this.#tracks.tick(this.#speed);
        this.#turret.tick(1);
    }

    #move() {
        this.#position.add(this.#moveVector);

        const wallCollision = new Vector(0, 0);
        for (const wall of this.#walls) {
            wallCollision.add(CollisionDetection.separateCircleFromRect(wall.collider, this.#collider));
        }

        const totalCollision = wallCollision.copy();
        if (this.#enemy) {
            totalCollision.add(CollisionDetection.separateCircleFromCircle(this.#enemy.collider, this.#collider));
        }

        this.#wallHit = !wallCollision.isZero;

        if (!totalCollision.isZero && this.#speed > 0) {
            this.#moveVector.lerp(totalCollision.multiplyByConstant(this.#speed), 0.01);
        }
        if (!this.#moveVector.isZero) {
            this.#trackAngle = this.#moveVector.angle + Math.PI / 2;
        }

        for (let i = this.#projectiles.length - 1; i >= 0; i--) {
            this.#projectiles[i].update();
            if (this.#projectiles[i].expired) {
                this.#projectiles.splice(i, 1);
            }
        }
    }

    drawTracks() {
        this.#tracks.draw(this.#position, this.#trackAngle);
    }

    drawTurret() {
        this.#turret.draw(this.#position, this.#turretAngle);
    }

    drawProjectiles() {
        for (const projectile of this.#projectiles) {
            projectile.draw();
        }
    }

    drawRadarSpread() {
        if (this.#radarDisplayTicks <= 0) return;

        const radarDistance = GAME_CONFIG.RADAR_DISTANCE;
        const vec1 = new Vector(0, -radarDistance)
            .rotate(this.#radarAngle - this.#radarSpread / 2)
            .add(this.#position);
        const vec2 = new Vector(0, -radarDistance)
            .rotate(this.#radarAngle + this.#radarSpread / 2)
            .add(this.#position);

        this.#context.beginPath();
        this.#context.moveTo(this.#position.x, this.#position.y);
        this.#context.lineTo(vec1.x, vec1.y);
        this.#context.lineTo(vec2.x, vec2.y);
        this.#context.closePath();
        this.#context.fillStyle = 'rgba(255, 0, 0, 0.28)';
        this.#context.fill();
    }

    drawRadar() {
        this.#radar.draw(this.#position, this.#radarAngle);
    }
}
