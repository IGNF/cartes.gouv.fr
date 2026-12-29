import { describe, expect, it } from "vitest";

import { decodeXml } from "./decodeXml";

const latin1 = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0)).buffer;
const utf8 = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer;

describe("decodeXml", () => {
    it("suit l’encodage déclaré", () => {
        const text = '<?xml version="1.0" encoding="ISO-8859-1"?><Literal>Forêt</Literal>';

        expect(decodeXml(latin1(text))).toEqual({ text, utf8: false });
    });

    it.each([
        ["sans déclaration", "<Literal>Forêt</Literal>"],
        ["déclaré", '<?xml version="1.0" encoding="UTF-8"?><Literal>Forêt</Literal>'],
    ])("lit l’UTF-8 %s", (_, text) => {
        expect(decodeXml(utf8(text))).toEqual({ text, utf8: true });
    });

    it.each([
        ["sans déclaration", "<Literal>Forêt</Literal>"],
        ["qui se déclarent en UTF-8", '<?xml version="1.0" encoding="UTF-8"?><Literal>Forêt</Literal>'],
    ])("refuse des octets %s qui ne sont pas de l’UTF-8", (_, text) => {
        expect(() => decodeXml(latin1(text))).toThrow(TypeError);
    });

    it("lit l’UTF-16 avec sa marque d’ordre des octets", () => {
        const text = '<?xml version="1.0" encoding="UTF-16"?><Literal>Forêt</Literal>';
        const bytes = new Uint8Array(2 + text.length * 2);
        bytes.set([0xff, 0xfe]);
        for (let i = 0; i < text.length; i++) bytes.set([text.charCodeAt(i), 0], 2 + i * 2);

        expect(decodeXml(bytes.buffer)).toEqual({ text, utf8: false });
    });

    it.each(["UTF-16", "UCS-2", "ISO-10646-UCS-2"])("lit en UTF-8 une déclaration %s sans marque d’ordre des octets", (encoding) => {
        const text = `<?xml version="1.0" encoding="${encoding}"?><Literal>Forêt</Literal>`;

        expect(decodeXml(utf8(text))).toEqual({ text, utf8: true });
    });

    it.each([
        ["de l’UTF-16 LE sans marque", [0x3c, 0, 0x3f, 0]],
        ["de l’UTF-16 BE sans marque", [0, 0x3c, 0, 0x3f]],
        ["de l’UTF-16 LE sans marque qui commence par un saut de ligne", [0x0a, 0, 0x3c, 0]],
        ["de l’UTF-16 BE sans marque qui commence par un saut de ligne", [0, 0x0a, 0, 0x3c]],
        ["de l’UTF-32 LE sans marque", [0x3c, 0, 0, 0]],
        ["de l’UTF-32 BE sans marque", [0, 0, 0, 0x3c]],
        ["de l’UTF-32 LE avec sa marque, lu en UTF-16", [0xff, 0xfe, 0, 0, 0x3c, 0, 0, 0]],
    ])("refuse au caractère nul %s", (_, bytes) => {
        expect(() => decodeXml(new Uint8Array(bytes).buffer)).toThrow(RangeError);
    });

    it("refuse de l’UTF-32 BE avec sa marque, qui n’est pas de l’UTF-8", () => {
        expect(() => decodeXml(new Uint8Array([0, 0, 0xfe, 0xff, 0, 0, 0, 0x3c]).buffer)).toThrow(TypeError);
    });

    it("ne prend pas une instruction xml-stylesheet pour la déclaration", () => {
        const text = '<?xml-stylesheet encoding="ISO-8859-1"?><Literal>Forêt</Literal>';

        expect(decodeXml(utf8(text))).toEqual({ text, utf8: true });
    });

    it("lit en UTF-8 un fichier à marque UTF-8 qui déclare un autre encodage", () => {
        const text = '<?xml version="1.0" encoding="ISO-8859-1"?><Literal>Forêt</Literal>';
        const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new Uint8Array(utf8(text))]);

        expect(decodeXml(bytes.buffer)).toEqual({ text, utf8: false });
    });

    it("lit une déclaration avec des espaces autour du signe égal", () => {
        expect(decodeXml(latin1('<?xml version="1.0" encoding = "ISO-8859-15"?><Literal>\xa4</Literal>')).text).toContain("€");
    });

    it.each(["x-inconnu", "UTF-32"])("refuse l’encodage %s, inconnu du navigateur", (encoding) => {
        expect(() => decodeXml(latin1(`<?xml version="1.0" encoding="${encoding}"?><a/>`))).toThrow(RangeError);
    });
});
