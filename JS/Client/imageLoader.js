class ImageLoader{
    /**
     * @param  {string[]} paths
     * @returns {Promise<HTMLImageElement[]> | null}
     */
    static async loadImages(folder = './', paths) {
        const promises = [];
        for (const path of paths) {
            promises.push(this.#laodImage(folder + path));
        }
        try {
            return await Promise.all(promises);
        } catch (error) {
            console.error(error)
            return null;
        }
    }

    static #laodImage(path) {
        return new Promise(
            (resolve, reject) => {
                const image = new Image();
                image.onload = function(){
                    resolve(image);
                }
                try {
                    image.src = path;
                } catch {
                    reject(`Path ${path} do not exists!`)
                }
            }
        );
        
    }
}