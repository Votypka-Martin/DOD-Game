import { Vector } from './vector.js';

export class CollisionDetection {
    static checkRectCollision(rect1, rect2) {
        return (
            rect1.rightEdge > rect2.leftEdge &&
            rect2.rightEdge > rect1.leftEdge &&
            rect1.bottomEdge > rect2.topEdge &&
            rect2.bottomEdge > rect1.topEdge
        );
    }

    static checkCircleCollision(circle1, circle2) {
        const dist = circle1.center.difference(circle2.center);
        const radius = circle1.radius + circle2.radius;
        return dist.squareSize < radius * radius;
    }

    static rectCircleClosePoint(rect, circle) {
        const center = circle.center;
        const closePoint = center.copy();

        if (closePoint.x < rect.leftEdge) closePoint.x = rect.leftEdge;
        else if (closePoint.x > rect.rightEdge) closePoint.x = rect.rightEdge;

        if (closePoint.y < rect.topEdge) closePoint.y = rect.topEdge;
        else if (closePoint.y > rect.bottomEdge) closePoint.y = rect.bottomEdge;

        closePoint.subtract(center);
        return closePoint;
    }

    static checkRectCircleCollision(rect, circle) {
        const closePoint = this.rectCircleClosePoint(rect, circle);
        return closePoint.squareSize < circle.radius * circle.radius;
    }

    static #rectCircleIntersectionSize(rect, circle) {
        const closePoint = this.rectCircleClosePoint(rect, circle);
        const radiusSq = circle.radius * circle.radius;
        if (closePoint.squareSize >= radiusSq) {
            return new Vector(0, 0);
        }
        if (closePoint.isZero) {
            return new Vector(0, -circle.radius);
        }
        const newPoint = closePoint.copy();
        newPoint.normalize();
        newPoint.multiplyByConstant(circle.radius);
        return newPoint.difference(closePoint);
    }

    static separateCircleFromRect(rect, circle) {
        const displacement = this.#rectCircleIntersectionSize(rect, circle);
        if (displacement.isZero) {
            return new Vector(0, 0);
        }
        circle.position.subtract(displacement);
        return displacement.norm();
    }

    static separateCircleFromCircle(stationaryCircle, movingCircle) {
        const dist = movingCircle.center.difference(stationaryCircle.center);
        const radius = stationaryCircle.radius + movingCircle.radius;
        if (dist.squareSize < radius * radius) {
            const push = dist.isZero ? new Vector(1, 0) : dist.copy().normalize();
            push.multiplyByConstant(radius).subtract(dist);
            movingCircle.position.add(push);
            return push.norm();
        }
        return new Vector(0, 0);
    }

    static circleLineIntersection(circle, line) {
        const s = line.point2.difference(line.point1);
        const n = s.norm();

        const s2 = circle.center.difference(line.point1);
        const d = s2.dot(n);

        const p = n.copy().multiplyByConstant(d);
        const ss = s2.difference(p).squareSize;
        const rr = circle.radius ** 2;
        if (ss > rr) return null;

        const dist = Math.sqrt(rr - ss);
        const p1 = n.copy().multiplyByConstant(d + dist).add(line.point1);
        const p2 = n.copy().multiplyByConstant(d - dist).add(line.point1);
        if (line.pointIn(p2)) {
            return { p1, p2 };
        }
        return null;
    }
}
