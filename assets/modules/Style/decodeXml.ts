/** Décode un SLD ou un QML selon sa marque d’ordre des octets, sinon sa déclaration `encoding`, sinon en UTF-8 ; lève une erreur pour un encodage inconnu ou contredit par les octets. */
export function decodeXml(bytes: ArrayBuffer): { text: string; /** octets déjà en UTF-8 sans marque */ utf8: boolean } {
    const strict = (label: string) => new TextDecoder(label, { fatal: true });
    const head = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 3));
    if (head[0] === 0xff && head[1] === 0xfe) return { text: strict("utf-16le").decode(bytes), utf8: false };
    if (head[0] === 0xfe && head[1] === 0xff) return { text: strict("utf-16be").decode(bytes), utf8: false };
    // la marque UTF-8 l’emporte sur la déclaration
    if (head.join() === "239,187,191") return { text: strict("utf-8").decode(bytes), utf8: false };

    // la déclaration XML est en ASCII quel que soit l’encodage annoncé
    const declaration = new TextDecoder("windows-1252").decode(bytes.slice(0, 200));
    const declared = /^\s*<\?xml[^>]*\sencoding\s*=\s*["']([\w.:-]+)["']/.exec(declaration)?.[1];
    // une déclaration UTF-16 lisible en ASCII sans marque est fausse : le fichier est lu en UTF-8
    const decoder = strict(declared && !/^utf-?16/i.test(declared) ? declared : "utf-8");
    return { text: decoder.decode(bytes), utf8: decoder.encoding === "utf-8" };
}
