const basicScript = `
    function poziceX() {
        return player1.position.x;
    }
    function poziceY() {
        return player1.position.y;
    }
    function jedVeSmeru(uhel) {
        player1.commands = {type: 'move', angle: uhel};
    }
    function vystrel(uhel) {
        player1.commands = {type: 'shoot', angle: uhel};
    }
    function zastav() {
        player1.commands = {type: 'stop'};
    }
    function skenuj(smer, rozptyl) {
        player1.commands = {type: 'scan', angle: smer, spread: rozptyl};
        return player1.distanceFromEnemy;
    }
    function zivoty() {
        return player1.health;
    }
    function zivotyProtivnika() {
        return player2.health;
    }
    function narazDoZdi() {
        return player1.wallHit;
    }
`;

const levels = [
    {
        name: 'Level 1',
        description: 'Váš první úkol bude velmi jednoduchý - vytvořte program, který navede tank do pravého horního rohu mapy. K rozpohybování tanku použijte funkci <strong>jedVeSmeru</strong> , které zadáte v jakém směru má váš tank jet. Příklad použití funkce pro jízdu tanku pod úhlem 90°: <strong>jedVeSmeru(90)</strong>',
        options: {
            tank1: {
                position: [50, 450],
                trackAngle: 90,
                turretAngle: 90,
                radarAngle: 55,
                radarSpread: 5,
            }
        },
        target: new CircleCollider(new Vector(500, 0), 50),
        goal(tank1, tank2){
            return tank1.collider.collideWith(levels[0].target);
        },
        fail(tank1, tank2) {
            return false;
        }
    },
    {
        name: 'Level 2',
        description: 'Váš druhý úkol bude již složitější. Vytvořte program, který navede tank k cíly a zároveň se vyhne zdi. K tomu již bude potřeba využít cyklus. Cyklus je v programování kosntrukce umožňující opakovat operace, které do něj vložíte. Cyklů(smyček) existuje větší množství, nyní si však vystačíme s cyklem <strong>while</strong>. Za slovem while se vždy nacházejí kulaté závorky obsahující výraz, který musí být splněn k tomu, aby se cyklus opakoval. Za kulatými závorkami se nacházejí závorky složené (zapisují se pomocí AltGr + B) a uvnitř složených závorek se nachází vše, co se má opakovat. V tomto případě bude potřeba, tank jel doprava dokud nebude u pravé hrany a následně, aby jel nahoru. To že se tank u zdi nachází můžete zjistit na základě jeho pozice. Pozice tanku zjistíte pomocí funkce <strong>poziceX</strong>, která vrací x-ovou (úplně vlevo je hodnota pozice x 0, úplně vpravo je hodnota pozice x 500) souřadnici tanku a <strong>poziceY</strong>, která vrací y-ovou souřadnici tanku (úplně nahoře je hodnota pozice y 0, úplně dole je hodnota pozice y 500). Příklad použití funkce a cyklu: <br> <strong>while(poziceX() < 450) <br> { <br>//operace, které se mají opakovat <br> }</strong> <br> V tomto případě se tank bude pohybovat doprava dokud nebude jeho x-ová souřadnice menší než 450. Kromě funkcí pro určení pozice můžete využít i funcki <strong>narazDoZdi()</strong>, která vrací true, pokud se tank naráží do zdi. Příklad použití funkce společně s cyklem while: <br> <strong>while(!narazDoZdi()) <br> { <br>//operace, které se mají opakovat <br> }</strong> <br> Další informace o cyklech najdete na <a href="https://www.w3schools.com/js/js_loop_while.asp" target="_blank">w3schools</a>',
        options: {
            tank1: {
                position: [50, 450],
                trackAngle: 90,
                turretAngle: 90,
                radarAngle: 55,
                radarSpread: 5,
            },
            walls: [
                {position: [250, 250], width: 70, height: 70}
            ]
        },
        target: new CircleCollider(new Vector(500, 0), 50),
        goal(tank1, tank2) {
            return tank1.collider.collideWith(levels[1].target);
        },
        fail(tank1, tank2) {
            return false;
        }
    },
    {
        name: 'Level 3',
        description: 'V této úrovni budete muset zničit nepřátelský tank. K tomu budete potřebovat funkci <strong>vystrel</strong>, která vystřelí projektil ve směru, který zadáte. Příklad použití funkce: <strong>vystrel(90)</strong> vystřelí projektil ve směru 90°. Nezapomeňte, že k tomu, aby tank střílel opakovaně budete potřebovat cyklus.',
        options: {
            tank1: {
                position: [50, 450],
                trackAngle: 90,
                turretAngle: 90,
                radarAngle: 55,
                radarSpread: 5,
                script: ``
            },
            tank2: {
                position: [450, 50],
                trackAngle: -90,
                turretAngle: -90,
                radarAngle: 55,
                radarSpread: 5,
                script: ``
            },
        },
        goal(tank1, tank2) {
            return tank2.health <= 0;
        },
        fail(tank1, tank2) {
            return false;
        }
    },
    {
        name: 'Level 4',
        description: 'Nyní bude vaším úkolem zničit tank, který se pohybuje zleva doprava a zpět. Byť se i v tomto případě si vystačíte se střelbou v jednom směru, daleko rychleji nepřítele zničíte, pokud zjistíte, kde se nepřítel nachází. K tomu vám poslouží funkce <strong>skenuj</strong>, která vám vrátí vzdálenost nepřítele od vašeho tanku. Funkce má dva parametry - směr skenování a rozptyl. Směr skenování je úhel, ve kterém se bude skenovat a rozptyl je úhel, který určuje, jak široký bude paprsek skenování. Příklad použití funkce: <strong>skenuj(90, 5)</strong> skenuje v úhlu 90° s rozptylem 5°. Funkce Vám vrátí vzdálenost nepřítele pouze pokud je ve směru skenování a rozptylu. Pokud nepřítel není ve směru skenování a rozptylu, funkce vrátí Infinity. Abyste si mohli uložit úhel, pod kterým bude třeba střílet použijte proměnnou. Proměnnou vytvoříte pomocí klíčového slova <strong>var</strong>. Za slovem <strong>var</strong> náslduje název proměnné a nakonec přiřazení hodnoty. Příklad vytvoření proměnné: <strong>var uhel = 90</strong> vytvoří proměnnou uhel s hodnotou 90. Proměnnou můžete následně použít v rámci programu. Příklad použití proměnné: <strong>vystrel(uhel)</strong> vystřelí projektil ve směru, který je uložen v proměnné uhel.',
        options: {
            tank1: {
                position: [50, 450],
                trackAngle: 90,
                turretAngle: 90,
                radarAngle: 55,
                radarSpread: 5,
                script: ``
            },
            tank2: {
                position: [450, 50],
                trackAngle: -90,
                turretAngle: -90,
                radarAngle: 55,
                radarSpread: 5,
                script: `
                    var angle = 180;
                    while (true) {
                        if (poziceX() < 50) {
                            angle = 0;
                        } else if (poziceX() > 450) {
                            angle = 180;
                        }
                        jedVeSmeru(angle);
                    }
                `
            },
        },
        goal(tank1, tank2) {
            return tank2.health <= 0;
        },
        fail(tank1, tank2) {
            return false;
        }
    }  
];