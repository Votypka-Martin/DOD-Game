function getIndexedNames(prefix, count, ext = 'png') {
    const names = new Array(count);
    for (let i = 0; i < count; i++) {
        names[i] = `${prefix}${i + 1}.${ext}`;
    }
    return names;
}

function loadImage(path) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Nepodařilo se načíst obrázek: ${path}`));
        image.src = path;
    });
}

function loadImageSet(folder, filenames) {
    return Promise.all(filenames.map((name) => loadImage(folder + name)));
}

let cachedAssetsPromise = null;

export function loadGameAssets() {
    if (!cachedAssetsPromise) {
        cachedAssetsPromise = Promise.all([
            loadImageSet('../Images/Tracks/', getIndexedNames('track', 4)),
            loadImageSet('../Images/Turrets/Turret1/', getIndexedNames('turret', 8)),
            loadImageSet('../Images/Turrets/Turret2/', getIndexedNames('turret', 8)),
            loadImageSet('../Images/Radar/', ['radar.png']),
            loadImageSet('../Images/Projectiles/', getIndexedNames('projectile1', 4)),
            loadImageSet('../Images/Wall/', ['wall.png'])
        ]).then(([tracks, turret1, turret2, radar, projectiles, walls]) => ({
            tracks,
            turret1,
            turret2,
            radar,
            projectiles,
            wall: walls[0]
        }));
    }
    return cachedAssetsPromise;
}
