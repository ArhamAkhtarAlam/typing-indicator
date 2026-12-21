/*
 * Fish that have no emoji, so they're drawn here. Each one has its own letter (one that no font uses),
 * and pixel.ts turns that letter into the picture everywhere an emoji would be.
 * The black line around them comes by itself.
 */

const ART: string[][] = [
    // goldfish
    ["....ff......", "..ffffff..yy", ".f#ffffffyy.", "ffffyffffy..", ".ffyyyfffyy.", "..ffffff..yy", "....yy......"],
    // salmon
    [".....gg......", "..ggggggg..gg", ".g#gkgkggggg.", "gppppppppgg..", ".oppppppgggg.", "..ooooo....gg"],
    // clownfish
    ["....fff.....", "..foofffo..f", ".#foofffooff", "fffoofffooff", ".ffoofffo.ff", "..foofff....", "....ff......"],
    // sardine
    ["...aaaaa...a", ".a#aAaAaaaa.", "aoooooooaaa.", "..ooooo....a"],
    // catfish
    [".g..g.......", ".gg.gg......", ".ggggggg..gg", "g#gg#ggggggg", "wggpgggggggg", "wgggggggg.gg", "..gggggg...."],
    // koi
    ["....rr......", "..orrroo..rr", ".o#rrooorroo", "oooooorrooo.", ".oorrooor.oo", "..oooooo..rr", "....oo......"],
    // seahorse
    ["...ddd...", "..ddddd..", ".dd#dddd.", "ddddddd..", "....dyyd.", "....dyydd", "....dyyd.", "....dyd..", "...ddd...", "..dd.....", "..d..d...", "...ddd..."],
    // eel
    ["..EEE.......", ".E#EEE...EE.", "EEEEEE..EEEE", "...GEEE.EE.E", "....GGEEEE..", ".....GGGG..."],
    // starfish
    [".....f.....", "....fff....", "....fff....", "fffffffffff", ".ff#fff#ff.", "..fpfffpf..", "..fffffff..", ".ffff.ffff.", ".ff.....ff."],
    // piranha
    ["....TTT.....", "..TTTTTTT.TT", ".T#TTTTTTTT.", "TToTTTTTTT..", "o#o#rrrrTTT.", ".rorrrrr..TT", "...rrrr....."],
    // axolotl
    ["rr.pppppp.rr", ".rppppppppr.", "rpp#pppp#ppr", ".rppp##pppr.", "rr.pppppp.rr", "...pppppp...", "..pppppppp..", "..p..pp..p.."],
    // manta ray
    [".....NN.....", "....NNNN....", "..NNNNNNNN..", "NNNNoNNoNNNN", "NNNNNNNNNNNN", ".NN.NNNN.NN.", ".....NN.....", ".....N......", "......N.....", ".....N......"],
    // swordfish
    ["......bb......", "....bbbbbb..bb", "...b#bbbbbbbb.", "wwwwbbbbbbbb..", "....oooooo.bb.", "......b.....bb"],
    // anglerfish
    ["yy.vv.......", "yyv..vv.....", "....vvvvv.vv", "..vvvvvvvvv.", ".vo#vvvvvvv.", "o#o#ovvvvv..", "vvvvvvvvvvv.", ".vvvvvvv..vv", "...vvvv....."],
    // blobfish
    ["....pppp....", "..pppppppp..", ".pppppppppp.", ".p#pppppp#p.", "pppprrrrpppp", "ppppprrppppp", "pppp####pppp", "ppp#pppp#ppp", ".pppppppppp."],
    // moonfish
    ["....dddd....", "..dddddddd..", ".dd#ddDDdd.d", ".dddddDDdddd", "ddddddddddd.", ".dddDddddddd", ".dddddddDd.d", "..dddddddd..", "....dddd...."],
    // ghost fish
    ["....ooo.....", "..ooooooo..o", ".o#ooooooooo", "ooooooooooo.", ".opoooooolll", "..ollololo.l", "...l..l..l.."],
    // the one in a fedora
    ["....kk.kk...", "....kkkkk...", "....rrrrr...", "..kkkkkkkkk.", "...bbbbb..bb", ".b#bbbbbbbb.", "bbbbbbbbbb..", ".ooobbbb.bb.", "...ooo....bb"],
];
const FIRST = 0xE100;
export const drawnFish = (n: number) => String.fromCharCode(FIRST + n);
/** the rows of the picture, with the line around it */
export function fishArt(letter: string) {
    const art = ART[letter.charCodeAt(0) - FIRST];
    if (!art) return undefined;
    const w = Math.max(...art.map(r => r.length)), at = (x: number, y: number) => art[y]?.[x] ?? ".";
    return Array.from({ length: art.length + 2 }, (_, j) => Array.from({ length: w + 2 }, (_, i) => {
        const x = i - 1, y = j - 1, c = at(x, y);
        return c !== "." ? c : [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some(n => n !== ".") ? "#" : ".";
    }).join(""));
}
/** the name without the letter, for places that can only show text */
export const withoutLetter = (text: string) => text.replace(/[\uE100-\uE1FF]\s*/g, "");
