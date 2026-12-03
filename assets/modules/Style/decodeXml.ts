/** Décode un SLD ou un QML : marque d’ordre des octets, déclaration `encoding`, sinon UTF-8 ou windows-1252 ; lève une `RangeError` pour un encodage inconnu. */
export function decodeXml(bytes: ArrayBuffer): string {
    const head = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 2));
    if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
    if (head[0] === 0xfe && head[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
    // la marque UTF-8 l’emporte sur la déclaration
    if (new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 3)).join() === "239,187,191") return new TextDecoder("utf-8").decode(bytes);

    // la déclaration XML est en ASCII quel que soit l’encodage annoncé
    const declaration = new TextDecoder("windows-1252").decode(bytes.slice(0, 200));
    const encoding = /^\s*<\?xml[^>]*\sencoding\s*=\s*["']([\w.:-]+)["']/.exec(declaration)?.[1];
    // une déclaration UTF-16 ou UTF-32 lisible en ASCII sans marque est fausse
    if (encoding && !/^utf-?(16|32)/i.test(encoding)) return new TextDecoder(encoding).decode(bytes);

    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder("windows-1252").decode(bytes);
    }
}
