class CircleCollider extends Positionable {

    get leftEdge() {return this.x - this.radius;}
    set leftEdge(value) {this.x = value + this.radius;}

    get rightEdge() {return this.x + this.radius;}
    set rightEdge(value) {this.x = value - this.radius;}

    get topEdge() {return this.y - this.radius;}
    set topEdge(value) {this.y = value + this.radius;}

    get bottomEdge() {return this.y + this.radius;}
    set bottomEdge(value) {this.y = value - this.radius;}

    get center() {return new Vector(this.x, this.y);}

    /**
     * 
     * @param {Vector} position 
     * @param {number} radius 
     */
    constructor(position, radius) {
        super(position);
        this.radius = radius;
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

    separateFrom(other) {
        return other.separateFromCircle(this);
    }

    separateFromRect(other) {
        return CollisionDetection.separateRectFromCircle(other, this);
    }

    separateFromCircle(other) {
        return CollisionDetection.separateCircleFromCircle(other, this);
    }

    draw(context, color) {
        context.beginPath();
        context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
    }
}