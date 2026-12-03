import { describe, expect, it } from "vitest";

import { decodeXml } from "./decodeXml";

const latin1 = (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0)).buffer;
const utf8 = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer;

describe("decodeXml", () => {
    it("suit l’encodage déclaré", () => {
        const text = '<?xml version="1.0" encoding="ISO-8859-1"?><Literal>Forêt</Literal>';

        expect(decodeXml(latin1(text))).toEqual({ text, encoding: "known" });
    });

    it("lit l’UTF-8 sans déclaration", () => {
        expect(decodeXml(utf8("<Literal>Forêt</Literal>"))).toEqual({ text: "<Literal>Forêt</Literal>", encoding: "utf-8" });
    });

    it("lit l’UTF-8 déclaré", () => {
        const text = '<?xml version="1.0" encoding="UTF-8"?><Literal>Forêt</Literal>';

        expect(decodeXml(utf8(text))).toEqual({ text, encoding: "utf-8" });
    });

    it.each([
        ["sans déclaration", "<Literal>Forêt</Literal>"],
        ["qui se déclarent en UTF-8", '<?xml version="1.0" encoding="UTF-8"?><Literal>Forêt</Literal>'],
    ])("devine windows-1252 pour des octets %s qui ne sont pas de l’UTF-8", (_, text) => {
        expect(decodeXml(latin1(text))).toEqual({ text, encoding: "guessed" });
    });

    it("lit l’UTF-16 avec sa marque d’ordre des octets", () => {
        const text = '<?xml version="1.0" encoding="UTF-16"?><Literal>Forêt</Literal>';
        const bytes = new Uint8Array(2 + text.length * 2);
        bytes.set([0xff, 0xfe]);
        for (let i = 0; i < text.length; i++) bytes.set([text.charCodeAt(i), 0], 2 + i * 2);

        expect(decodeXml(bytes.buffer)).toEqual({ text, encoding: "known" });
    });

    it("ignore une déclaration UTF-16 sans marque d’ordre des octets", () => {
        const text = '<?xml version="1.0" encoding="UTF-16"?><Literal>Forêt</Literal>';

        expect(decodeXml(utf8(text))).toEqual({ text, encoding: "utf-8" });
    });

    it("lit en UTF-8 un fichier à marque UTF-8 qui déclare un autre encodage", () => {
        const text = '<?xml version="1.0" encoding="ISO-8859-1"?><Literal>Forêt</Literal>';
        const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new Uint8Array(utf8(text))]);

        expect(decodeXml(bytes.buffer)).toEqual({ text, encoding: "known" });
    });

    it("lit une déclaration avec des espaces autour du signe égal", () => {
        expect(decodeXml(latin1('<?xml version="1.0" encoding = "ISO-8859-15"?><Literal>\xa4</Literal>')).text).toContain("€");
    });

    it("refuse un encodage inconnu", () => {
        expect(() => decodeXml(latin1('<?xml version="1.0" encoding="x-inconnu"?><a/>'))).toThrow(RangeError);
    });
});
