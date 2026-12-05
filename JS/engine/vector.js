export class Vector {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    get angle() {
        return Math.atan2(this.y, this.x);
    }

    get size() {
        return Math.sqrt(this.squareSize);
    }

    get squareSize() {
        return this.x * this.x + this.y * this.y;
    }

    dot(other) {
        return this.x * other.x + this.y * other.y;
    }

    multiplyByConstant(number) {
        this.x *= number;
        this.y *= number;
        return this;
    }

    rotate(angle) {
        const x = this.x;
        const y = this.y;
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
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
        const size = this.size;
        if (size === 0) return this;
        this.x /= size;
        this.y /= size;
        return this;
    }

    normal() {
        return new Vector(-this.y, this.x).normalize();
    }

    norm() {
        const size = this.size;
        if (size === 0) return new Vector(0, 0);
        return new Vector(this.x / size, this.y / size);
    }

    lerp(other, speed) {
        const diff = other.difference(this);
        const newDiff = diff.copy();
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
