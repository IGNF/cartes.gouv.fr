/** Décode un SLD ou un QML selon sa marque d’ordre des octets, sinon sa déclaration `encoding`, sinon en UTF-8 ; lève une erreur pour un encodage inconnu ou contredit par les octets. */
export function decodeXml(bytes: ArrayBuffer): { text: string; /** octets déjà en UTF-8 sans marque */ utf8: boolean } {
    const strict = (label: string) => new TextDecoder(label, { fatal: true });
    const [b0, b1, b2, b3] = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 4));
    // UTF-32 (marque FF FE 00 00 ou 00 00 …) ou UTF-16 sans marque (« < » sur deux octets, annexe F de XML) : non pris en charge
    if ((b0 === 0xff && b1 === 0xfe && b2 === 0 && b3 === 0) || (b0 === 0 && (b1 === 0 || b1 === 0x3c)) || (b0 === 0x3c && b1 === 0)) {
        throw new RangeError("unsupported encoding");
    }
    if (b0 === 0xff && b1 === 0xfe) return { text: strict("utf-16le").decode(bytes), utf8: false };
    if (b0 === 0xfe && b1 === 0xff) return { text: strict("utf-16be").decode(bytes), utf8: false };
    // la marque UTF-8 l’emporte sur la déclaration
    if (b0 === 0xef && b1 === 0xbb && b2 === 0xbf) return { text: strict("utf-8").decode(bytes), utf8: false };

    // la déclaration XML est en ASCII quel que soit l’encodage annoncé
    const declaration = new TextDecoder("windows-1252").decode(bytes.slice(0, 200));
    const declared = /^\s*<\?xml\s[^>]*\sencoding\s*=\s*["']([\w.:-]+)["']/.exec(declaration)?.[1];
    const decoder = declared ? strict(declared) : strict("utf-8");
    // une déclaration UTF-16, sous n’importe quel nom, lisible en ASCII sans marque est fausse : le fichier est lu en UTF-8
    const used = decoder.encoding.startsWith("utf-16") ? strict("utf-8") : decoder;
    return { text: used.decode(bytes), utf8: used.encoding === "utf-8" };
}
