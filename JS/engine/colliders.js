import { Vector } from './vector.js';
import { CollisionDetection } from './collisionDetection.js';

export class Positionable {
    constructor(position) {
        this.position = position;
    }

    get x() {
        return this.position.x;
    }

    set x(value) {
        this.position.x = value;
    }

    get y() {
        return this.position.y;
    }

    set y(value) {
        this.position.y = value;
    }
}

export class CircleCollider extends Positionable {
    constructor(position, radius) {
        super(position);
        this.radius = radius;
    }

    get leftEdge() {
        return this.x - this.radius;
    }

    get rightEdge() {
        return this.x + this.radius;
    }

    get topEdge() {
        return this.y - this.radius;
    }

    get bottomEdge() {
        return this.y + this.radius;
    }

    get center() {
        return new Vector(this.x, this.y);
    }

    collideWith(other) {
        return other.collideWithCircle(this);
    }

    collideWithRect(other) {
        return CollisionDetection.checkRectCircleCollision(other, this);
    }

    collideWithCircle(other) {
        return CollisionDetection.checkCircleCollision(other, this);
    }

    draw(context, color) {
        context.beginPath();
        context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
    }
}

export class RectCollider extends Positionable {
    constructor(position, width, height) {
        super(position);
        this.width = width;
        this.height = height;
    }

    get leftEdge() {
        return this.x - this.width / 2;
    }

    get rightEdge() {
        return this.x + this.width / 2;
    }

    get topEdge() {
        return this.y - this.height / 2;
    }

    get bottomEdge() {
        return this.y + this.height / 2;
    }

    collideWith(other) {
        return other.collideWithRect(this);
    }

    collideWithRect(other) {
        return CollisionDetection.checkRectCollision(this, other);
    }

    collideWithCircle(other) {
        return CollisionDetection.checkRectCircleCollision(this, other);
    }
}
