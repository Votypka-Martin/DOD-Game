class Line {
    point1;
    point2;
    normal;

    /**
     * 
     * @param {Vector} point1 
     * @param {Vector} point2 
     */
    constructor(point1, point2) {
        this.point1 = point1;
        this.point2 = point2;
        this.difference = point2.difference(point1);
        this.normal = this.difference.normal();
    }

    pointIn(point) {
        let vec = point.difference(this.point1);
        return (Math.sign(this.difference.x) === Math.sign(vec.x) && Math.sign(this.difference.y) === Math.sign(vec.y));
    }
}