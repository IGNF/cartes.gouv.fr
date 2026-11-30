# Intégration React et OpenLayers

Le dossier `assets/lib/react-ol/` relie React à OpenLayers. Il n’importe que `ol` et `react`, jamais l’application.

La partie propre à la Géoplateforme (fond Plan IGN, indicateur de chargement, CSS des contrôles) est dans `assets/modules/map/`.

## Principe

L’appelant construit l’objet OpenLayers (couche, contrôle, interaction). Un composant l’attache à la carte au montage et le retire au démontage. Il n’y a pas un composant par classe OpenLayers.

OpenLayers reste propriétaire de l’état de la vue : centre, zoom, rotation. Une page qui veut la valeur courante s’abonne avec `useOlEvent`.

## Exports

| Nom                                  | Rôle                                                                    |
| ------------------------------------ | ----------------------------------------------------------------------- |
| `<OlMap>`                            | Crée la carte une fois, rend son `<div>`, donne la carte à ses enfants. |
| `useOlMap()`                         | Rend la carte du `<OlMap>` englobant. Lève une erreur ailleurs.         |
| `<OlLayer layer>`                    | Ajoute la couche au montage, la retire au démontage.                    |
| `<OlControl control>`                | Idem pour un contrôle.                                                  |
| `<OlInteraction interaction>`        | Idem pour une interaction.                                              |
| `useConst(() => new X())`            | Construit une instance et rend toujours la même.                        |
| `useOlEvent(target, type, listener)` | S’abonne une fois et appelle toujours le dernier `listener`.            |
| `useOlLoading()`                     | `true` entre `loadstart` et `loadend`.                                  |

Props de `<OlMap>` : `view` (options de `ol/View`), `defaultControls` et `defaultInteractions` (`true` par défaut), `className`, `children`. Les trois premières sont lues au montage seulement.

## Règles

- **Instances stables.** Une instance passée à `<OlLayer>`, `<OlControl>` ou `<OlInteraction>` vient de `useConst`, ou de `useMemo` quand elle dépend de props. Une instance neuve à chaque rendu est retirée puis rajoutée à chaque rendu.
- **`useConst` ne fait que construire.** En développement, React appelle la fonction deux fois et jette un des deux résultats. La fonction ne doit ni attacher l’instance, ni s’abonner, ni lancer de requête.
- **Ordre des couches.** L’ordre est celui du montage, donc celui du JSX au premier rendu. Une couche montée plus tard passe au-dessus.
- **Pas de `zIndex` posé par l’appelant.** `<OlLayer>` remet le `zIndex` de la couche à 0 quand il la retire. Une valeur posée par l’appelant est donc perdue au premier démontage.
- **`useOlMap` sous `<OlMap>` seulement.** Le code qui lit la carte (cadrage, écoute d’événement) vit dans un composant enfant de `<OlMap>`, jamais dans le composant qui le rend.
- **Couches avant les contrôles** dans le JSX.
- **Un titre par couche.** Le gestionnaire de couches lit la propriété `title` de la couche. Sans elle, il affiche un identifiant numérique.

## Exemple

```tsx
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import { ScaleLine } from "ol/control";
import type { Extent } from "ol/extent";
import { useEffect } from "react";

import { OlControl, OlLayer, OlMap, useConst, useOlMap } from "@/lib/react-ol";
import usePlanIgnWmtsLayer from "@/modules/map/usePlanIgnWmtsLayer";

import "@/modules/map/styles";

function FitExtent({ extent }: { extent: Extent }) {
    const map = useOlMap();

    useEffect(() => {
        map.getView().fit(extent);
    }, [map, extent]);

    return null;
}

function ExampleMap({ extent }: { extent: Extent }) {
    const background = usePlanIgnWmtsLayer();
    const data = useConst(() => new VectorLayer({ source: new VectorSource(), properties: { title: "Données" } }));
    const scaleLine = useConst(() => new ScaleLine());

    return (
        <OlMap view={{ center: [0, 0], zoom: 2 }}>
            <OlLayer layer={background} />
            <OlLayer layer={data} />
            <OlControl control={scaleLine} />
            <FitExtent extent={extent} />
        </OlMap>
    );
}
```

`<OlMap>` pose sa cible avant les effets de ses enfants : `FitExtent` cadre sur la taille réelle de la carte dès le montage.

## Partie Géoplateforme

- `usePlanIgnWmtsLayer()` rend la couche du fond Plan IGN dès le premier rendu, sans source, titrée « Plan IGN ». Les capacités WMTS apportent la source et remplacent le titre par le leur. Montée en premier, la couche reste en bas.
- `<MapLoadingIndicator />`, placé sous `<OlMap>`, affiche un indicateur sur la carte pendant le chargement.
- `@/modules/map/styles` importe le CSS d’OpenLayers, celui des contrôles Géoplateforme et nos ajustements. Un fichier qui crée un contrôle Géoplateforme l’importe.

## Correctif local de `geopf-extensions-openlayers`

`patches/geopf-extensions-openlayers@1.0.0-beta.16.patch` corrige `LayerSwitcher.removeLayer`, qui cherchait l’entrée du panneau dans le document et ne la trouvait pas quand la carte n’a pas de cible. Sans ce correctif, le gestionnaire de couches liste ses entrées dans le mauvais ordre après le double montage de StrictMode, donc en développement seulement.

Le correctif est posé par `npm patch` (npm 12) et déclaré dans `patchedDependencies` de `package.json`. npm 11 installe les dépendances sans l’appliquer et sans erreur.

Pour ajouter, retirer ou mettre à jour une dépendance, utiliser npm 12 (celui du conteneur de développement). Un `npm install` lancé avec npm 11 retire le bloc `patched` de `package-lock.json`, sans message.

Le correctif est lié à la version exacte `1.0.0-beta.16`. À chaque montée de version de `geopf-extensions-openlayers` :

- si la nouvelle version contient le correctif : `npm patch rm geopf-extensions-openlayers` ;
- sinon : `npm patch update geopf-extensions-openlayers --to <version>`, puis vérifier que le correctif s’applique encore.

Sans cela, `npm install` et `npm ci` échouent avec npm 12 : un correctif déclaré qui ne correspond à aucun paquet installé est une erreur.
