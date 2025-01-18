class Vector {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    get angle() {
        return Math.atan2(this.y,this.x);
    }

    get size() {
        return Math.sqrt(this.squareSize);
    }

    get squareSize() {
        return this.x * this.x + this.y * this.y;
    }

    /**
     * 
     * @param {Vector} other 
     */
    dot(other) {
        return this.x * other.x + this.y * other.y;
    }

    multiplyByConstant(number) {
        this.x *= number;
        this.y *= number;
        return this;
    }

    /**
     * 
     * @param {number} angle 
     */
    rotate(angle) {
        let x = this.x;
        let y = this.y;
        let sin = Math.sin(angle);
        let cos = Math.cos(angle);
        this.x = cos * x - sin * y;
        this.y = sin * x + cos * y;
        return this;
    }

    add(other) {
        this.x += other.x;
        this.y += other.y;
        return this;
    }

    subtract(other) {
        this.x -= other.x;
        this.y -= other.y;
        return this;
    }

    angleBetween(other) {
        return Math.acos(this.dot(other) / (this.size * other.size));
    }

    /**
     * 
     * @param {Vector} other 
     */
    product(other) {
        return new Vector(this.x * other.x, this.y * other.y);
    }

    sum(other) {
        return new Vector(this.x + other.x, this.y + other.y);
    }

    difference(other) {
        return new Vector(this.x - other.x, this.y - other.y);
    }

    copy() {
        return new Vector(this.x, this.y);
    }

    normalize() {
        let size = this.size;
        if (size === 0) return;
        this.x /= size;
        this.y /= size;
        return this;
    }

    normal() {
        return new Vector(-this.y, this.x).normalize();
    }

    norm() {
        let size = this.size;
        if (size === 0) return this;
        return new Vector(this.x / size, this.y / size);
    }

    lerp(other, speed) {
        let diff = other.difference(this);
        let newDiff = diff.copy();
        newDiff.normalize();
        newDiff.multiplyByConstant(speed);
        if (newDiff.squareSize > diff.squareSize) {
            this.x = other.x;
            this.y = other.y;
        } else {
            this.add(newDiff);
        }
        return this;
    }

    get isZero() {
        return this.x === 0 && this.y === 0;
    }
}