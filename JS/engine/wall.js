import { RectCollider } from './colliders.js';

export class Wall {
    #wallImage;
    #context;
    #position;
    #collider;
    #width;
    #height;

    constructor(position, width, height, wallImage, context) {
        this.#position = position;
        this.#width = width;
        this.#height = height;
        this.#wallImage = wallImage;
        this.#context = context;
        this.#collider = new RectCollider(position, width, height);
    }

    draw() {
        if (!this.#wallImage) return;
        this.#context.drawImage(
            this.#wallImage,
            this.#position.x - this.#width / 2,
            this.#position.y - this.#height / 2,
            this.#width,
            this.#height
        );
    }

    get collider() {
        return this.#collider;
    }
}
