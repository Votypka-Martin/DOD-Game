class RectCollider extends Positionable {
    get leftEdge() {return this.x - this.width / 2;}
    set leftEdge(value) {this.x = value + this.width / 2;}

    get rightEdge() {return this.x + this.width / 2;}
    set rightEdge(value) {this.x = value - this.width / 2;}

    get topEdge() {return this.y - this.height / 2;}
    set topEdge(value) {this.y = value + this.height / 2;}

    get bottomEdge() {return this.y + this.height - this.height / 2;}
    set bottomEdge(value) {this.y = value - this.height + this.height / 2;}

    constructor(position, width, height) {
        super(position);
        this.width = width;
        this.height = height;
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

    separateFrom(other) {
        return other.separateFromRect(this);
    }

    separateFromRect(other) {
        return CollisionDetection.separateRectFromRect(other, this);
    }

    separateFromCircle(other) {
        return CollisionDetection.separateCircleFromRect(this, other);
    }
}