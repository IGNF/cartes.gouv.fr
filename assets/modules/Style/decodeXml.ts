/** octets déjà en UTF-8 sans marque, encodage connu par sa marque ou sa déclaration, ou windows-1252 deviné */
export type XmlEncoding = "utf-8" | "known" | "guessed";

/** Décode un SLD ou un QML : marque d’ordre des octets, déclaration `encoding`, sinon UTF-8 ou windows-1252 deviné ; lève une `RangeError` pour un encodage inconnu. */
export function decodeXml(bytes: ArrayBuffer): { text: string; encoding: XmlEncoding } {
    const head = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 3));
    if (head[0] === 0xff && head[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(bytes), encoding: "known" };
    if (head[0] === 0xfe && head[1] === 0xff) return { text: new TextDecoder("utf-16be").decode(bytes), encoding: "known" };
    // la marque UTF-8 l’emporte sur la déclaration
    if (head.join() === "239,187,191") return { text: new TextDecoder("utf-8").decode(bytes), encoding: "known" };

    // la déclaration XML est en ASCII quel que soit l’encodage annoncé
    const declaration = new TextDecoder("windows-1252").decode(bytes.slice(0, 200));
    const declared = /^\s*<\?xml[^>]*\sencoding\s*=\s*["']([\w.:-]+)["']/.exec(declaration)?.[1];
    if (declared && !/^utf-?32/i.test(declared)) {
        const decoder = new TextDecoder(declared);
        // une déclaration UTF-16 lisible en ASCII sans marque est fausse ; une déclaration UTF-8 se vérifie comme son absence
        if (!decoder.encoding.startsWith("utf-")) return { text: decoder.decode(bytes), encoding: "known" };
    }

    try {
        return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), encoding: "utf-8" };
    } catch {
        return { text: new TextDecoder("windows-1252").decode(bytes), encoding: "guessed" };
    }
}
