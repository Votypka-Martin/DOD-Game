class Tank {
    #tracks;
    #turret;
    #radar;
    #projectileImage;
    #commands = [];
    #projectiles = [];

    #enemy;

    #collider;

    #speed = -10;
    #position;
    #turretAngle = 0;
    #trackAngle = 0;
    #radarAngle = 0;
    #radarSpread = Math.PI / 4;

    #radarDistance = 700;

    #drawRadarSpread = 0;
    #context;
    #moveVector;

    #walls;

    #wallHit = false;
    #health = 100;

    #healtBar;
    code = '';

    get health() {
        return this.#health;
    }

    get commands() {
        return this.#commands;
    }

    set commands(value) {
        this.#commands.push(value);
    }

    set health(value) {
        this.#health = value;
        this.#healtBar.amount = value;
    }

    get collider() {
        return this.#collider;
    }

    get wallHit() {
        return this.#wallHit;
    }

    get position() {
        return this.#position;
    }
    
    get distanceFromEnemy() {
        if (!this.#enemy) return Infinity;
        let vec1 = new Vector(0, -this.#radarDistance).rotate(this.#radarAngle - this.#radarSpread / 2).add(this.#position);
        let vec2 = new Vector(0, -this.#radarDistance).rotate(this.#radarAngle + this.#radarSpread / 2).add(this.#position);
        let line1 = new Line(this.#position, vec1);
        let line2 = new Line(this.#position, vec2);
        let vector = this.#enemy.position.difference(this.#position);
        if (CollisionDetection.circleLineIntersection(this.#enemy.collider, line1) || CollisionDetection.circleLineIntersection(this.#enemy.collider, line2)) 
            return vector.size;
        let angle = (vector.angle + Math.PI * 5 / 2) % (Math.PI * 2);
        let angle1 = (this.#radarAngle + this.#radarSpread / 2 + Math.PI * 2) % (Math.PI * 2);
        let angle2 = (this.#radarAngle - this.#radarSpread / 2 + Math.PI * 2) % (Math.PI * 2);
        if (angle1 < angle2) {
            let da = Math.PI * 2 - angle2;
            angle2 = 0;
            angle1 += da;
            angle += da; 
        }
        if (angle > angle2 && angle < angle1) {
            return vector.size;
        }
        return Infinity;
    }

    /**
     * 
     * @param {Vector} position 
     * @param {number} turretAngle
     * @param {number} trackAngle 
     * @param {HTMLImageElement[]} trackImages 
     * @param {HTMLImageElement[]} turretImages 
     * @param {HTMLImageElement[]} radarImage 
     * @param {HTMLImageElement[]} projectileImage
     * @param {Wall[]} walls
     * @param {CanvasRenderingContext2D} context 
     */
    constructor(position, turretAngle, trackAngle, trackImages, turretImages, radarImage, projectileImage, healthBar, walls, context) {
        this.#position = position;
        this.#turretAngle = -(turretAngle - 90) / 180 * Math.PI;;
        this.#trackAngle = -(trackAngle - 90) / 180 * Math.PI;;
        this.#collider = new CircleCollider(position, 30);
        this.#tracks = new GameAnimation(trackImages, 7, Infinity, context);
        this.#turret = new GameAnimation(turretImages, 7, Infinity, context);
        this.#radar = new GameAnimation(radarImage, Infinity, Infinity, context);
        this.#projectileImage = projectileImage;
        this.#walls = walls;
        this.#context = context;
        this.#moveVector = new Vector(0, 0);
        this.#speed = 0;
        this.#healtBar = healthBar;
    }

    takeDamage() {
        this.health -= 5;
    }

    setEnemy(enemy) {
        this.#enemy = enemy;
    }

    moveInDirection(angle) {
        this.#speed = 1;
        this.#trackAngle = -(angle - 90) / 180 * Math.PI;
        this.#moveVector = new Vector(0, -this.#speed).rotate(this.#trackAngle)
    }

    stop() {
        this.#speed = 0;
    }

    move() {
        this.#position.add(this.#moveVector);
        let collisionVector = new Vector(0, 0);
        for (const wall of this.#walls) {
            collisionVector.add(CollisionDetection.separateCircleFromRect(wall.collider, this.#collider));
        }
        if (this.#enemy)collisionVector.add(CollisionDetection.separateCircleFromCircle(this.#enemy.collider, this.#collider));
        if (!collisionVector.isZero) {
            this.#moveVector.lerp(collisionVector.multiplyByConstant(this.#speed), 0.01);
            this.#wallHit = true;
        } else this.#wallHit = false;
        if (!this.#moveVector.isZero) 
            this.#trackAngle = this.#moveVector.angle + Math.PI / 2;
        for (const projectile of this.#projectiles) {
            projectile.move();
        }
    }

    #lastShot = 0;
    shoot(angle) {
        if (performance.now() - this.#lastShot < 1000) return;
        this.#lastShot = performance.now();
        this.#turretAngle = -(angle - 90) / 180 * Math.PI;
        let projectile = new Projectile(new Vector(0, -30).rotate(this.#turretAngle).add(this.#position), 7, this.#turretAngle, this.#projectileImage, this.#walls, this.#enemy, this.#context, 
            (projectile) => {
                let index = this.#projectiles.indexOf(projectile);
                this.#projectiles.splice(index, 1);
            }
        );
        this.#projectiles.push(projectile);
    }

    drawTracks() {
        this.#tracks.draw(this.#position, this.#trackAngle, this.#speed);
    }

    drawTurret() {
        this.#turret.draw(this.#position, this.#turretAngle, 1);
    }

    drawProjectiles() {
        let length = this.#projectiles.length;
        for (let i = 0; i < this.#projectiles.length; i++) {
            this.#projectiles[i].draw();
            if (length != this.#projectiles.length) {
                length = this.#projectiles.length;
                i--;
            }
        }
    }

    drawRadarSpread() {
        if (this.#drawRadarSpread-- > 0) {
            let vec1 = new Vector(0, -this.#radarDistance).rotate(this.#radarAngle - this.#radarSpread / 2).add(this.#position);
            let vec2 = new Vector(0, -this.#radarDistance).rotate(this.#radarAngle + this.#radarSpread / 2).add(this.#position);
            this.#context.beginPath();
            this.#context.moveTo(this.#position.x, this.#position.y);
            this.#context.lineTo(vec1.x, vec1.y);
            this.#context.lineTo(vec2.x, vec2.y);
            this.#context.closePath();
            this.#context.fillStyle = "rgba(255,0,0,0.3)";
            this.#context.fill();
        }
    }

    drawRadar() {
        this.#radar.draw(this.#position, this.#radarAngle, 0);
    }

    executeCommand(command) {
        switch(command.type) {
            case 'move':
                this.moveInDirection(command.angle);
                break;
            case 'shoot':
                this.shoot(command.angle);
                break;
            case 'stop':
                this.stop();
                break;
            case 'scan':
                this.setRadarAngleAndSpread(command.angle, command.spread);
                break;
        }
    }

    update() {
        for (const command of this.commands) {
            this.executeCommand(command);
        }
        this.commands.length = 0;
        this.move();
    }

    setRadarAngleAndSpread(angle, spread) {
        this.#radarAngle = -(angle - 90) / 180 * Math.PI;
        this.#radarSpread = spread / 180 * Math.PI;
        this.#drawRadarSpread = 30;
    }
}