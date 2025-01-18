class HealthBar {
    #div;
    get amount() {
        return parseFloat(this.#div.style.width);
    }
    set amount(value) {
        this.#div.style.width = value + "%";
        this.#div.style.backgroundColor = `rgb(${255 - value * 2.55},${value * 2.55},0)`;
    }
    constructor(div) {
        this.#div = div;
    }
}