/**
 * Décode un fichier XML (SLD, QML) selon sa marque d’ordre des octets ou sa déclaration `encoding`.
 * Sans l’une ni l’autre : UTF-8, ou windows-1252 si les octets ne sont pas de l’UTF-8 (fichier enregistré sous Windows).
 * Une déclaration UTF-16 ou UTF-32 sans marque est ignorée : lisible en ASCII, le fichier n’est pas dans cet encodage.
 * Lève une `RangeError` pour un encodage déclaré inconnu du navigateur.
 */
export function decodeXml(bytes: ArrayBuffer): string {
    const head = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 2));
    if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
    if (head[0] === 0xfe && head[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);

    // la déclaration XML est en ASCII quel que soit l’encodage annoncé
    const declaration = new TextDecoder("windows-1252").decode(bytes.slice(0, 200));
    const encoding = /^(?:\uFEFF|ï»¿)?\s*<\?xml[^>]*\sencoding=["']([\w.:-]+)["']/.exec(declaration)?.[1];
    if (encoding && !/^utf-?(16|32)/i.test(encoding)) return new TextDecoder(encoding).decode(bytes);

    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder("windows-1252").decode(bytes);
    }
}
