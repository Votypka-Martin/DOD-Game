class GameAnimation {
    #images;
    #ticksPerFrame;
    #frame;
    #context;
    #ticks = 0;
    #repeatCount;
    #repetition = 0;
    
    onAnimationDone = () => {}

    /**
     * @param {HTMLImageElement[]} images 
     * @param {CanvasRenderingContext2D} context
     * @param {number} ticksPerFrame
     */
    constructor(images, ticksPerFrame, repeatCount, context) {
        this.#images = new Deque(images);
        this.#ticksPerFrame = ticksPerFrame;
        this.#context = context;
        this.#repeatCount = repeatCount;
        this.#updateFrame(1);
    }

    #updateFrame(dir) {
        if (dir === 0 || this.#repetition === this.#repeatCount) return;
        if (this.#ticks++ % this.#ticksPerFrame === 0) {
            if (dir > 0) {
                this.#frame = this.#images.popFront();
                this.#images.pushBack(this.#frame);
            } else {
                this.#frame = this.#images.popBack();
                this.#images.pushFront(this.#frame);
            }
        }
        if (this.#ticks % (this.#images.count * this.#ticksPerFrame) === 0) this.#repetition++; 
        if (this.#repetition === this.#repeatCount) this.onAnimationDone();
    }

    /**
     * @param {Vector} position
     * @param {number} angle 
     * @param {boolean} dir 
     */
    draw(position, angle, dir) {
        this.#updateFrame(dir);
        this.#context.translate(position.x, position.y);
        this.#context.rotate(angle);
        this.#context.drawImage(this.#frame, -this.#frame.width / 2, -this.#frame.height / 2);
        this.#context.resetTransform();
    }


}