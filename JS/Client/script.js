const startButton = document.getElementById('start-button');
const stopButton = document.getElementById('stop-button');
const nextButton = document.getElementById('next-button');

const healthBars = document.getElementById('health-bars');

const description = document.getElementById('description');

const canvas = document.createElement('canvas');
canvas.width = 500;
canvas.height = 500;
const context = canvas.getContext('2d');
const canvasContainer = document.getElementById('canvas-container');
canvasContainer.appendChild(canvas);
const startWalls = [
    new Wall(new Vector(250, -5), 500, 10, null, context),
    new Wall(new Vector(250, 505), 500, 10, null, context),
    new Wall(new Vector(-5, 250), 10, 500, null, context),
    new Wall(new Vector(505, 250), 10, 500, null, context),
];

let walls = [...startWalls];

function getImagesName(name, count, ext = 'png') {
    const names = new Array(count);
    for (let i = 0; i < count; i++) {
        names[i] = `${name}${i + 1}.${ext}`;
    }
    return names;
}

let tank1;
let tank2;
let fail;
let goal;

let trackImages;
let turret1Images;
let turret2Images;
let radarImage;
let projectileImages;
let wallImage;
let imagesLoaded;

let target;

function loadImages() {
    imagesLoaded = new Promise(async(resolve) => {
        let images = await Promise.all([
            ImageLoader.loadImages('../../Images/Tracks/', getImagesName('track', 4)),
            ImageLoader.loadImages('../../Images/Turrets/Turret1/', getImagesName('turret', 8)),
            ImageLoader.loadImages('../../Images/Turrets/Turret2/', getImagesName('turret', 8)),
            ImageLoader.loadImages('../../Images/Radar/', ['radar.png']),
            ImageLoader.loadImages('../../Images/Projectiles/', getImagesName('projectile1', 4)),
            ImageLoader.loadImages('../../Images/Wall/', ['wall.png'])
        ]);
        trackImages = images[0];
        turret1Images = images[1];
        turret2Images = images[2];
        radarImage = images[3];
        projectileImages = images[4];
        wallImage = images[5][0];
        resolve();
    });    
}
loadImages();
async function loadLevel(level) {
    await imagesLoaded;
    tank1 = null;
    tank2 = null;
    walls = [...startWalls];
    fail = levels[level].fail;
    goal = levels[level].goal;
    let options = levels[level].options;
    if (options.tank1) {
        tank1 = new Tank(new Vector(options.tank1.position[0], options.tank1.position[1]), options.tank1.turretAngle, options.tank1.trackAngle, trackImages, turret1Images, radarImage, projectileImages, new HealthBar(document.getElementById('health-bar1')), walls, context);
        tank1.code = options.tank1.script;
    }
    if (options.tank2) {
        tank2 = new Tank(new Vector(options.tank2.position[0], options.tank2.position[1]), options.tank2.turretAngle, options.tank2.trackAngle, trackImages, turret2Images, radarImage, projectileImages, new HealthBar(document.getElementById('health-bar2')), walls, context);
        tank2.code = options.tank2.script;
        healthBars.style.opacity = 1;
    } else healthBars.style.opacity = 0;
    if (options.walls) {
        for (const wall of options.walls) {
            walls.push(new Wall(new Vector(wall.position[0], wall.position[1]), wall.width, wall.height, wallImage, context));
        }
    }
    if (levels[level].description) {
        description.innerHTML = levels[level].description;
    }
    target = levels[level].target;
    if (tank1 && tank2) {
        tank1.setEnemy(tank2);
        tank2.setEnemy(tank1);
    }
    drawScene();
}
let stopLevel = false;
let levelStarted = false;
let levelPromise;
async function start(level) {
    if (levelStarted) return;
    startButton.disabled = true;
    stopButton.disabled = false;
    stopLevel = false;
    levelStarted = true;
    await loadLevel(level);
    var options = {
        'presets': ['es2015']
    };
    code = Babel.transform(view.state.doc.toString(), options).code;
    let interpreter1 = createInterpreter([tank1, tank2], ['player1', 'player2'])(code + basicScript);
    if (tank2) var interpreter2 = createInterpreter([tank2, tank1], ['player1', 'player2'])(tank2.code + basicScript);
    levelPromise = new Promise((resolve) => {
        let draw = () => {
            for (let i = 0; i < 1000; i++) {
                interpreter1.step();
                if (tank1.commands.length > 0) break;
            }
            if (tank2) {
                for (let i = 0; i < 1000; i++) {
                    interpreter2.step();
                    if (tank2.commands.length > 0) break;
                }
            }
            tank1.update();
            if (tank2) tank2.update();
            drawScene();   
            if (stopLevel || fail(tank1, tank2) || goal(tank1, tank2)) {
                resolve({
                    fail: fail(tank1, tank2),
                    goal: goal(tank1, tank2)
                });
            } else {
                requestAnimationFrame(draw);
            }
        }
        draw();
    });
    let result = await levelPromise;
    if (result.fail) {
        console.log('fail');
    } else if (result.goal) {
        console.log('goal');
        nextButton.disabled = false;
    }
    levelStarted = false;
}

function nextLevel() {
    level++;
    loadLevel(level);
    nextButton.disabled = true;
    startButton.disabled = false;
    stopButton.disabled = true;
}

async function stop() {
    if (stopLevel) return;
    stopLevel = true;
    await levelPromise;
    startButton.disabled = false;
    stopButton.disabled = true;
}

function drawScene() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (target) target.draw(context, 'green');
    for (const wall of walls) {
        wall.draw();
    }
    tank1.drawTracks();
    if (tank2) tank2.drawTracks();
    tank1.drawProjectiles();
    if (tank2) tank2.drawProjectiles();
    tank1.drawTurret();
    if (tank2) tank2.drawTurret();
    tank1.drawRadarSpread();
    if (tank2) tank2.drawRadarSpread();
    tank1.drawRadar();
    if (tank2) tank2.drawRadar();
}