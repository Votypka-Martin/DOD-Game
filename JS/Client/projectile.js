class Projectile {
    #speed;
    #moveVector;
    #animation;
    #position;
    #collider;
    #animate = 0;
    #angle;
    #walls;
    #enemy;

    constructor(position, speed, angle, image, walls, enemy, context, onCollision) {
        this.#angle = angle;
        this.#speed = speed;
        this.#moveVector = new Vector(0, -speed).rotate(angle);
        this.#animation = new GameAnimation(image, 7, 1, context);
        this.#animation.onAnimationDone = () => {onCollision(this)};
        this.#collider = new CircleCollider(position, 7);
        this.#position = position;
        this.#walls = walls;
        this.#enemy = enemy;
    }

    move() {
        if (this.#animate === 1) return;
        this.#position.add(this.#moveVector);
        if (this.#enemy && CollisionDetection.checkCircleCollision(this.#enemy.collider, this.#collider)) {
            this.#enemy.takeDamage();
            this.#animate = 1;
        }
        if (this.#animate === 1) return;
        for (const wall of this.#walls) {
            if (CollisionDetection.checkRectCircleCollision(wall.collider, this.#collider)) {
                this.#animate = 1;
                break;
            }
        }
    }

    draw() {
        this.#animation.draw(this.#position, this.#angle, this.#animate);
    }

}