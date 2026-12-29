import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "assets"),
        },
    },
    test: {
        include: ["assets/**/*.test.{ts,tsx}"],
        environment: "node",
        // ses imports internes sans extension ne sont pas résolus par Node
        server: { deps: { inline: ["geostyler-mapbox-parser"] } },
        coverage: {
            include: ["assets/**/*.{ts,tsx}"],
            reporter: ["text-summary", "json-summary", "json"],
        },
    },
});
