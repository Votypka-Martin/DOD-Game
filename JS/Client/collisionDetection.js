class CollisionDetection {
    static checkRectCollision(rect1, rect2) {
        return (rect1.rightEdge > rect2.leftEdge) 
            && (rect2.rightEdge > rect1.leftEdge)
            && (rect1.bottomEdge > rect2.topEdge)
            && (rect2.bottomEdge > rect1.topEdge);
    }

    static checkCircleCollision(circle1, circle2) {
        let dist = circle1.center.difference(circle2.center);
        let radius = circle1.radius + circle2.radius;
        return dist.squareSize < radius * radius;
    }

    static rectCircleClosePoint(rect, circle) {
        let center = circle.center;
        let closePoint = center.copy();

        if (closePoint.x < rect.leftEdge) closePoint.x = rect.leftEdge;
        else if (closePoint.x > rect.rightEdge) closePoint.x = rect.rightEdge;

        if (closePoint.y < rect.topEdge) closePoint.y = rect.topEdge;
        else if (closePoint.y > rect.bottomEdge) closePoint.y = rect.bottomEdge;

        closePoint.subtract(center);
        return closePoint;
    }

    static checkRectCircleCollision(rect, circle) {
        let closePoint = this.rectCircleClosePoint(rect, circle);
        return closePoint.squareSize < circle.radius * circle.radius;
    }

    static pointInsideRect(point, rect) {
        return point.x > rect.leftEdge && point.x < rect.rightEdge && point.y > rect.topEdge && point.y < rect.bottomEdge;
    }

    static separateRectFromRect(rect1, rect2) {
        let innerPoint;
        let rect;
        let topleft1 = new Vector(rect1.leftEdge, rect1.topEdge);
        let topleft2 = new Vector(rect2.leftEdge, rect2.topEdge);
        if (this.pointInsideRect(topleft1, rect2)) {
            innerPoint = topleft1;
            rect = rect2;
            var multiplier = 1;
        } else if (this.pointInsideRect(topleft2, rect1)) {
            innerPoint = topleft2;
            rect = rect1;
            var multiplier = -1;
        } else return;
        let dx = (rect.rightEdge - innerPoint.x) * multiplier;
        let dy = (rect.bottomEdge - innerPoint.y) * multiplier;
        if (dx < dy) {
            rect1.x += dx;
        } else {
            rect1.y += dy;
        }
    }

    static #rectCircleIntersectionSize(rect, circle) {
        let closePoint = this.rectCircleClosePoint(rect, circle);
        if (closePoint.squareSize > circle.radius * circle.radius) {
            return new Vector(0, 0);
        }
        let newPoint = closePoint.copy();
        newPoint.normalize();
        newPoint.multiplyByConstant(circle.radius);
        return newPoint.difference(closePoint);
    }

    static separateRectFromCircle(rect, circle) {
        let displacement = this.#rectCircleIntersectionSize(rect, circle);
        rect.position.add(displacement);
        return displacement.norm();
    }

    static separateCircleFromRect(rect, circle) {
        let displacement = this.#rectCircleIntersectionSize(rect, circle);
        circle.position.subtract(displacement);
        return displacement.norm();
    }

    static separateCircleFromCircle(circle1, circle2) {
        let dist = circle1.center.difference(circle2.center);
        let radius = circle1.radius + circle2.radius;
        if (dist.squareSize < radius * radius) {
            let newPoint = dist.copy();
            newPoint.normalize();
            newPoint.multiplyByConstant(radius);
            newPoint.subtract(dist);
            circle1.position.add(newPoint);
            return newPoint.norm();
        }
        return new Vector(0, 0);
    }

    /**
     * 
     * @param {Line} segment1 
     * @param {Line} segment2 
     */
    static segmentIntersection(segment1, segment2) {
        let params = this.#getLineIntersectionParams(segment1, segment2);
        if (params === null) return null;
        let {t, u} = params;

        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
            return new Vector(x1 - t * dx1, y1 - t * dy1);
        }
        return null;
    }

    /**
     * 
     * @param {Line} line1 
     * @param {Line} line2 
     */
    static lineIntersection(line1, line2) {
        let params = this.#getLineIntersectionParams(line1, line2);
        if (params === null) return null;
        let {t, u} = params;
        return new Vector(x1 - t * dx1, y1 - t * dy1);
    }

    /**
     * 
     * @param {Line} segment 
     * @param {Line} line 
     */
    static segmentLineIntersection(segment, line) {
        let params = this.#getLineIntersectionParams(segment, line);
        if (params === null) return null;
        let {t, u} = params;
        if (u >= 0 && u <= 1) {
            return new Vector(x1 - t * dx1, y1 - t * dy1);
        }
        return null;
    }

    /**
     * 
     * @param {Line} segment 
     * @param {Line} line 
     */
    static segmentHalfLineIntersection(segment, line) {
        let params = this.#getLineIntersectionParams(segment, line);
        if (params === null) return null;
        let {t, u} = params;
        if (u >= 0 && u <= 1 && t >= 0) {
            return new Vector(x1 - t * dx1, y1 - t * dy1);
        }
        return null;
    }

    /**
     * @param {CircleCollider} circle 
     * @param {Line} line 
     */
    static circleLineIntersection(circle, line) {
        let s = line.point2.difference(line.point1);
        let n = s.norm();

        let s2 = circle.center.difference(line.point1);
        let d = s2.dot(n);

        let p = n.copy();
        p.multiplyByConstant(d);

        let ss = s2.difference(p).squareSize
        let rr = circle.radius ** 2;
        if (ss > rr) return null;
        let dist = Math.sqrt(rr - ss)
        let p1 = n.copy().multiplyByConstant(d + dist).add(line.point1);
        let p2 = n.copy().multiplyByConstant(d - dist).add(line.point1);
        if (line.pointIn(p2)) return {p1: p1, p2: p2};
        return null;
    }

    static rectLineIntersection(rect, line) {
        
    }


    /**
     * @param {Line} line1 
     * @param {Line} line2 
     * @returns 
     */
    static #getLineIntersectionParams(line1, line2) {
        let x1 = line1.point1.x, x2 = line1.point2.x, y1 = line1.point1.y, y2 = line1.point2.y;
        let x3 = line2.point1.x, x4 = line2.point2.x, y3 = line2.point1.y, y4 = line2.point2.y;
        
        let dx1 = x1 - x2;
        let dy1 = y1 - y2;

        let dx2 = x3 - x4;
        let dy2 = y3 - y4;

        let den = dx1 * dy2 - dy1 * dx2;

        if (den > -0.0001 && den < 0.0001) return null;

        let t = ((x1 - x3) * dy2 - (y1 - y3) * dx2) / den;
        let u = ((y1 - y3) * dx1 - (x1 - x3) * dy1) / den;

        return {t, u};
    }
}