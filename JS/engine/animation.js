export class GameAnimation {
    #images;
    #ticksPerFrame;
    #frameIndex = 0;
    #ticks = 0;
    #repeatCount;
    #repetition = 0;
    #context;

    onAnimationDone = () => {};

    constructor(images, ticksPerFrame, repeatCount, context) {
        this.#images = [...images];
        this.#ticksPerFrame = ticksPerFrame;
        this.#repeatCount = repeatCount;
        this.#context = context;
    }

    tick(dir) {
        if (dir === 0 || this.#repetition >= this.#repeatCount || this.#images.length <= 1) {
            return;
        }
        this.#ticks++;
        if (this.#ticks % this.#ticksPerFrame === 0) {
            const len = this.#images.length;
            this.#frameIndex = dir > 0
                ? (this.#frameIndex + 1) % len
                : (this.#frameIndex - 1 + len) % len;
        }
        if (this.#ticks % (this.#images.length * this.#ticksPerFrame) === 0) {
            this.#repetition++;
            if (this.#repetition >= this.#repeatCount) {
                this.onAnimationDone();
            }
        }
    }

    draw(position, angle) {
        const frame = this.#images[this.#frameIndex];
        if (!frame) return;
        this.#context.translate(position.x, position.y);
        this.#context.rotate(angle);
        this.#context.drawImage(frame, -frame.width / 2, -frame.height / 2);
        this.#context.resetTransform();
    }
}
