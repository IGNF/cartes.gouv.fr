/** Décode un SLD ou un QML selon sa marque d’ordre des octets, sinon sa déclaration `encoding`, sinon en UTF-8 ; lève une erreur pour un encodage inconnu, contredit par les octets, ou un texte qui contient le caractère nul (UTF-16 ou UTF-32 lu dans un autre encodage). */
export function decodeXml(bytes: ArrayBuffer): { text: string; /** octets déjà en UTF-8 sans marque */ utf8: boolean } {
    const strict = (label: string) => new TextDecoder(label, { fatal: true });
    const [b0, b1, b2] = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 3));
    let decoded: { text: string; utf8: boolean };
    if (b0 === 0xff && b1 === 0xfe) decoded = { text: strict("utf-16le").decode(bytes), utf8: false };
    else if (b0 === 0xfe && b1 === 0xff) decoded = { text: strict("utf-16be").decode(bytes), utf8: false };
    // la marque UTF-8 l’emporte sur la déclaration
    else if (b0 === 0xef && b1 === 0xbb && b2 === 0xbf) decoded = { text: strict("utf-8").decode(bytes), utf8: false };
    else {
        // la déclaration XML est en ASCII quel que soit l’encodage annoncé
        const declaration = new TextDecoder("windows-1252").decode(bytes.slice(0, 200));
        const declared = /^\s*<\?xml\s[^>]*\sencoding\s*=\s*["']([\w.:-]+)["']/.exec(declaration)?.[1];
        const decoder = declared ? strict(declared) : strict("utf-8");
        // une déclaration UTF-16, sous n’importe quel nom, lisible en ASCII sans marque est fausse : le fichier est lu en UTF-8
        const used = decoder.encoding.startsWith("utf-16") ? strict("utf-8") : decoder;
        decoded = { text: used.decode(bytes), utf8: used.encoding === "utf-8" };
    }
    // XML n’admet pas le caractère nul : signe d’UTF-16 ou d’UTF-32 lu dans un autre encodage
    if (decoded.text.includes("\0")) throw new RangeError("unsupported encoding");
    return decoded;
}
