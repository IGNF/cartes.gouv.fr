import { declareComponentKeys } from "@/i18n";
import { type Translations } from "@/i18n/types";

const { i18n } = declareComponentKeys<
    | "title"
    | "mandatory_fields"
    | "loading"
    | "load_error"
    | "publishing"
    | "error_title"
    | "metadata_missing.title"
    | "metadata_missing.description"
    | "metadata_missing.link"
    | "cancel"
    | "submit"
    | "section.type"
    | "section.description"
    | "section.tables"
    | "section.styles"
    | "section.featureinfo"
    | "section.access"
    | "type.legend"
    | "type.help_link"
    | { K: "pyramid.notice.title.raster"; P: { service: string }; R: string }
    | { K: "pyramid.notice.title.vector"; P: { service: string }; R: string }
    | { K: "pyramid.notice.description"; P: { service: string }; R: string }
    | "pyramid.notice.generate"
    | "pyramid.notice.help"
    | "type.wfs"
    | "type.wms"
    | "type.tms"
    | "type.wmts"
    | "type.wfs.description"
    | "type.wms.description"
    | "type.tms.description"
    | "type.wmts.description"
    | "type.vector"
    | "type.raster"
    | "type.quota_reached"
    | { K: "quota.full"; P: { service: string; access: string }; R: string }
    | { K: "quota.switch_full"; P: { access: string }; R: string }
    | "quota.all_full"
    | "quota.service.WFS"
    | "quota.service.WMS-VECTOR"
    | "quota.service.WMS-RASTER"
    | "quota.service.WMTS-TMS"
    | { K: "quota.access"; P: { open: boolean }; R: string }
    | "stored_data.label"
    | "stored_data.label_pyramid"
    | "stored_data.placeholder"
    | "title.label"
    | "title.hint"
    | "technical_name.label"
    | "technical_name.hint"
    | "description.label"
    | { K: "image.hint"; P: { max: number }; R: string }
    | "thumbnail.label"
    | "thumbnail.modal_title"
    | "themes.label"
    | "themes.hint"
    | "tables.no_stored_data"
    | "tables.loading"
    | "tables.load_error"
    | "tables.none"
    | "tables.legend"
    | "tables.hint"
    | "table.title.label"
    | "table.title.hint"
    | "table.public_name.label"
    | "table.public_name.hint"
    | "table.description.label"
    | "table.keywords.label"
    | "table.keywords.hint"
    | "table.missing"
    | "table.styled"
    | "styles.label"
    | "styles.hint"
    | "styles.no_table"
    | "styles.raster"
    | "styles.no_file"
    | "styles.browse"
    | "styles.change"
    | { K: "styles.remove"; P: { table: string }; R: string }
    | "styles.current"
    | { K: "styles.download"; P: { table: string }; R: string }
    | "styles.download_error"
    | "styles.converting"
    | "styles.intact"
    | "styles.rewritten"
    | "styles.converted"
    | { K: "styles.rules_lost"; P: { lost: number; total: number }; R: string }
    | "styles.loss.sprite"
    | "styles.loss.empty_symbol"
    | "styles.loss.filter"
    | "styles.loss.else_rule"
    | "styles.loss.hidden"
    | "styles.loss.other_values"
    | "styles.loss.merged_category"
    | "styles.loss.inline_image"
    | "styles.loss.opacity"
    | "styles.loss.unit"
    | "styles.loss.scale"
    | "styles.loss.nested_rule"
    | { K: "styles.loss.in_rule"; P: { rule: string; text: string }; R: string }
    | "styles.refusal.too_large"
    | { K: "styles.refusal.sld_error"; P: { message: string }; R: string }
    | { K: "styles.refusal.qml_symbol"; P: { symbol: string }; R: string }
    | "styles.refusal.qml_empty"
    | "styles.refusal.sld_layers"
    | "styles.refusal.malformed"
    | "styles.refusal.qml_advice"
    | "styles.refusal.nothing_left"
    | "styles.refusal.encoding"
    | "styles.refusal.failed"
    | "styles.refusal.qml_failed"
    | "styles.refusal.previous_kept"
    | "styles.create"
    | { K: "styles.create_title"; P: { table: string }; R: string }
    | "styles.edit"
    | { K: "styles.edit_title"; P: { table: string }; R: string }
    | "styles.current_name"
    | "styles.edit_lossy"
    | "styles.remove_confirm.title"
    | "styles.remove_confirm.body"
    | "styles.remove_confirm.yes"
    | "styles.remove_confirm.no"
    | "styles.cancel_confirm.title"
    | "styles.cancel_confirm.yes"
    | "styles.cancel_confirm.no"
    | { K: "styles.editor.title"; P: { table: string }; R: string }
    | "styles.editor.loading"
    | "styles.editor.view"
    | "styles.editor.table"
    | "styles.editor.code"
    | "styles.editor.code_failed"
    | { K: "styles.editor.rule_name"; P: { n: number }; R: string }
    | { K: "styles.editor.copy_name"; P: { name: string }; R: string }
    | "styles.editor.unnamed"
    | "styles.editor.no_filter"
    | { K: "styles.editor.filter"; P: { cql: string }; R: string }
    | "styles.editor.filter_unreadable"
    | "styles.editor.all_scales"
    | { K: "styles.editor.scales"; P: { min?: string; max?: string }; R: string }
    | { K: "styles.editor.duplicate"; P: { rule: string }; R: string }
    | { K: "styles.editor.delete"; P: { rule: string }; R: string }
    | { K: "styles.editor.move"; P: { rule: string }; R: string }
    | { K: "styles.editor.moved"; P: { position: number; count: number }; R: string }
    | { K: "styles.editor.edit"; P: { rule: string }; R: string }
    | "styles.rule_modal.title"
    | "styles.rule_modal.name"
    | "styles.rule_modal.preview"
    | "styles.rule_modal.symbols"
    | "styles.rule_modal.filters"
    | "styles.rule_modal.scale"
    | "styles.rule_modal.cancel"
    | "styles.rule_modal.apply"
    | "styles.scale.intro"
    | "styles.scale.min"
    | "styles.scale.min_hint"
    | "styles.scale.max"
    | "styles.scale.max_hint"
    | { K: "styles.scale.zoom"; P: { level: number }; R: string }
    | "styles.scale.order"
    | "styles.filters.intro"
    | "styles.filters.add_and_group"
    | "styles.filters.add_or_group"
    | "styles.filters.add_condition"
    | "styles.filters.readonly"
    | "styles.filters.replace"
    | "styles.filters.and"
    | "styles.filters.or"
    | "styles.filters.delete_group_confirm"
    | "styles.filters.delete_confirm"
    | "styles.filters.cancel"
    | "styles.filters.attribute"
    | "styles.filters.attribute_placeholder"
    | "styles.filters.operator"
    | "styles.filters.value"
    | "styles.filters.from"
    | "styles.filters.to"
    | "styles.filters.values"
    | "styles.filters.values_hint"
    | "styles.filters.like_hint"
    | "styles.filters.true"
    | "styles.filters.false"
    | "styles.filters.attribute_required"
    | "styles.filters.value_required"
    | "styles.filters.number"
    | "styles.filters.date"
    | "styles.filters.boolean"
    | "styles.filters.order"
    | "styles.filters.values_required"
    | "styles.filters.group_empty"
    | "styles.filters.operator_eq"
    | "styles.filters.operator_ne"
    | "styles.filters.operator_gte"
    | "styles.filters.operator_lte"
    | "styles.filters.operator_gt"
    | "styles.filters.operator_lt"
    | "styles.filters.operator_between"
    | "styles.filters.operator_contains"
    | "styles.filters.operator_not_contains"
    | "styles.filters.operator_starts"
    | "styles.filters.operator_not_starts"
    | "styles.filters.operator_ends"
    | "styles.filters.operator_not_ends"
    | "styles.filters.operator_in"
    | "styles.filters.operator_not_in"
    | "styles.filters.operator_null"
    | "styles.filters.operator_not_null"
    | { K: "styles.filters.combinator"; P: { n?: string }; R: string }
    | { K: "styles.filters.add_condition_to"; P: { n: string }; R: string }
    | { K: "styles.filters.not"; P: { n?: string }; R: string }
    | { K: "styles.filters.condition"; P: { n?: string }; R: string }
    | { K: "styles.filters.duplicate_condition"; P: { n?: string }; R: string }
    | { K: "styles.filters.delete_condition"; P: { n?: string }; R: string }
    | { K: "styles.filters.move_condition"; P: { n: string }; R: string }
    | { K: "styles.filters.group"; P: { n?: string }; R: string }
    | { K: "styles.filters.duplicate_group"; P: { n?: string }; R: string }
    | { K: "styles.filters.delete_group"; P: { n?: string }; R: string }
    | { K: "styles.filters.move_group"; P: { n: string }; R: string }
    | { K: "styles.filters.attribute_unknown"; P: { name: string }; R: string }
    | { K: "styles.filters.moved"; P: { position: number; count: number }; R: string }
    | "styles.symbols.type"
    | "styles.symbols.kind_Mark"
    | "styles.symbols.kind_Line"
    | "styles.symbols.kind_Fill"
    | "styles.symbols.kind_Text"
    | "styles.symbols.kind_Icon"
    | "styles.symbols.label_required"
    | "styles.symbols.icon_source"
    | "styles.symbols.icon_source_required"
    | "styles.symbols.icon_source_format"
    | "styles.symbols.icon_source_host"
    | "styles.symbols.opacity"
    | "styles.symbols.label"
    | "styles.symbols.label_hint"
    | "styles.symbols.label_expression"
    | "styles.symbols.label_replace"
    | "styles.symbols.insert_attribute"
    | "styles.symbols.no_attribute"
    | { K: "styles.symbols.attribute_option"; P: { name: string; kind: string }; R: string }
    | "styles.symbols.attribute_text"
    | "styles.symbols.attribute_number"
    | "styles.symbols.attribute_date"
    | "styles.symbols.attribute_datetime"
    | "styles.symbols.attribute_boolean"
    | "styles.symbols.attribute_other"
    | { K: "styles.symbols.unknown_attributes"; P: { names: string[] }; R: string }
    | "styles.symbols.font"
    | { K: "styles.symbols.font_imported"; P: { font: string }; R: string }
    | "styles.symbols.text_color"
    | "styles.symbols.placement"
    | "styles.symbols.placement_line"
    | "styles.symbols.placement_point"
    | "styles.symbols.offset_x"
    | "styles.symbols.not_editable"
    | "styles.symbols.shape"
    | "styles.symbols.shape_circle"
    | "styles.symbols.shape_square"
    | "styles.symbols.shape_triangle"
    | "styles.symbols.shape_star"
    | "styles.symbols.shape_cross"
    | "styles.symbols.shape_x"
    | "styles.symbols.mark_color"
    | "styles.symbols.size"
    | "styles.symbols.offset_y"
    | "styles.symbols.rotation"
    | "styles.symbols.mark_stroke"
    | "styles.symbols.stroke_width"
    | "styles.symbols.line_color"
    | "styles.symbols.dashes"
    | "styles.symbols.dash_add"
    | "styles.symbols.cap"
    | "styles.symbols.cap_butt"
    | "styles.symbols.cap_round"
    | "styles.symbols.cap_square"
    | "styles.symbols.fill_color"
    | "styles.symbols.outline_color"
    | "styles.symbols.pattern"
    | "styles.symbols.pattern_none"
    | "styles.symbols.pattern_horline"
    | "styles.symbols.pattern_vertline"
    | "styles.symbols.pattern_slash"
    | "styles.symbols.pattern_backslash"
    | "styles.symbols.pattern_plus"
    | "styles.symbols.pattern_times"
    | "styles.symbols.pattern_dot"
    | "styles.symbols.pattern_custom"
    | "styles.symbols.pattern_color"
    | "styles.symbols.pattern_size"
    | "styles.symbols.fill_offset_hint"
    | "styles.symbols.pattern_background_hint"
    | { K: "styles.symbols.color_value"; P: { label: string; color: string; opacity: number }; R: string }
    | { K: "styles.symbols.dash"; P: { n: number }; R: string }
    | { K: "styles.symbols.gap"; P: { n: number }; R: string }
    | { K: "styles.symbols.dash_remove"; P: { n: number }; R: string }
    | "styles.symbols.add"
    | "styles.symbols.order_hint"
    | { K: "styles.symbols.title"; P: { n: number }; R: string }
    | { K: "styles.symbols.move"; P: { n: number }; R: string }
    | { K: "styles.symbols.delete"; P: { n: number }; R: string }
    | { K: "styles.symbols.moved"; P: { position: number; count: number }; R: string }
    | "styles.editor.add"
    | "styles.editor.no_rule"
    | "styles.editor.save"
    | "styles.editor.cancel"
    | "styles.editor.save_failed"
    | "featureinfo.enabled"
    | "featureinfo.hint"
    | "featureinfo.no_table"
    | "featureinfo.no_attribute"
    | "featureinfo.attributes.legend"
    | "featureinfo.format.legend"
    | "featureinfo.format.list"
    | "featureinfo.format.table"
    | "featureinfo.example"
    | "access.legend"
    | "access.public"
    | "access.public.hint"
    | "access.restricted_visible"
    | "access.restricted_visible.hint"
    | "access.restricted"
    | "access.restricted.hint"
    | "access.change_warning.to_public"
    | "access.change_warning.to_restricted"
    | "attribution.title"
    | "attribution.explanation"
    | "attribution.enabled"
    | "attribution.text.label"
    | "attribution.url.label"
    | "attribution.url.hint"
    | "attribution.logo.label"
    | "attribution.logo.modal_title"
    | "validation.stored_data.required"
    | "validation.stored_data.required_wms"
    | "validation.stored_data.required_wmts"
    | "validation.stored_data.required_tms"
    | "validation.title.required"
    | "validation.technical_name.required"
    | "validation.technical_name.chars"
    | "validation.technical_name.taken"
    | { K: "validation.technical_name.prefix"; P: { prefix: string }; R: string }
    | "validation.technical_name.prefix_only"
    | "validation.themes.required"
    | { K: "validation.themes.max"; P: { max: number }; R: string }
    | "validation.tables.required"
    | { K: "validation.tables.max"; P: { max: number }; R: string }
    | "validation.table.title.required"
    | "validation.table.public_name.required"
    | "validation.table.public_name.chars"
    | "validation.table.description.required"
    | "validation.description.required"
    | "validation.table.style.required"
    | "validation.table.style.unsaved"
    | "validation.table.style.extension"
    | "validation.table.style.empty"
    | "validation.table.style.unreadable"
    | "validation.table.style.malformed"
    | "validation.table.style.root"
    | "validation.table.style.version"
    | "validation.table.style.named_layer_count"
    | { K: "validation.table.style.layer_name"; P: { expected: string }; R: string }
    | "validation.table.style.no_rule"
    | "validation.table.style.rule_without_symbolizer"
    | "validation.featureinfo.attributes.required"
    | "validation.access.required"
    | "validation.access.unavailable"
    | "validation.attribution.text.required"
    | "validation.attribution.url.required"
    | "validation.attribution.url.invalid"
>()("ServiceForm");

export type I18n = typeof i18n;

export const ServiceFormFrTranslations: Translations<"fr">["ServiceForm"] = {
    title: "Créer un flux",
    mandatory_fields: "Sauf mention contraire « (optionnel) » dans le label, tous les champs sont obligatoires.",
    loading: "Chargement de la fiche de données",
    load_error: "La fiche de données n’a pas pu être chargée",
    publishing: "Publication du flux en cours",
    error_title: "Le flux n’a pas été publié",
    "metadata_missing.title": "Renseignez d’abord la description de la fiche de données",
    "metadata_missing.description": "La publication d’un flux s’appuie sur la description de la fiche.",
    "metadata_missing.link": "Compléter la description",
    cancel: "Annuler",
    submit: "Publier le flux",
    "section.type": "Type de flux",
    "section.description": "Description du flux",
    "section.tables": "Tables",
    "section.styles": "Styles",
    "section.featureinfo": "Infobulles (GetFeatureInfo)",
    "section.access": "Droits et accès",
    "type.legend": "Type de flux",
    "type.help_link": "Comment choisir le type de flux à publier ?",
    "pyramid.notice.title.raster": ({ service }) => `Créez un flux ${service} à partir d’une pyramide de données raster`,
    "pyramid.notice.title.vector": ({ service }) => `Créez un flux ${service} à partir d’une pyramide de données vecteur`,
    "pyramid.notice.description": ({ service }) =>
        `Vous ne trouvez pas votre donnée ? Calculez des pyramides de données à partir de vos jeux de données depuis cartes.gouv.fr, puis revenez ici pour créer votre flux ${service}.`,
    "pyramid.notice.generate": "Générer une pyramide",
    "pyramid.notice.help": "Consulter l’aide",
    "type.wfs": "Flux WFS",
    "type.wms": "Flux WMS",
    "type.tms": "Flux TMS",
    "type.wmts": "Flux WMTS",
    "type.wfs.description": "Web Feature Service",
    "type.wms.description": "Web Map Service",
    "type.tms.description": "Tile Map Service",
    "type.wmts.description": "Web Map Tile Service",
    "type.vector": "Vecteur",
    "type.raster": "Raster",
    "type.quota_reached": "Quota atteint",
    "quota.full": ({ service, access }) => `Le quota des ${service} en accès ${access} est atteint.`,
    "quota.switch_full": ({ access }) => `Le quota des flux en accès ${access} est atteint.`,
    "quota.all_full":
        "Les quotas de publication de cet entrepôt sont atteints pour tous les types de flux. Supprimez un flux existant ou contactez le support afin de demander plus de quota.",
    "quota.service.WFS": "flux WFS",
    "quota.service.WMS-VECTOR": "flux WMS vecteur",
    "quota.service.WMS-RASTER": "flux WMS raster",
    "quota.service.WMTS-TMS": "flux WMTS et TMS",
    "quota.access": ({ open }) => (open ? "libre" : "restreint"),
    "stored_data.label": "Jeu de données",
    "stored_data.label_pyramid": "Pyramide de données",
    "stored_data.placeholder": "Sélectionner une option",
    "title.label": "Titre du flux",
    "title.hint": "Titre concis et non-technique permettant aux utilisateurs de comprendre de quel flux il s’agit",
    "technical_name.label": "Nom technique du flux",
    "technical_name.hint":
        "Le nom technique du flux ne doit pas contenir d’espace ni de caractères spéciaux et doit être unique. Il permet d’identifier le flux dans les services qui l’utiliseront.",
    "description.label": "Description",
    "image.hint": ({ max }) => `Taille maximale : ${max} Mo. Formats supportés : jpg, png.`,
    "thumbnail.label": "Vignette (optionnel)",
    "thumbnail.modal_title": "Ajouter une vignette",
    "themes.label": "Thématiques",
    "themes.hint": "Vous pouvez sélectionner plusieurs thématiques",
    "tables.no_stored_data": "Veuillez sélectionner un jeu de données vecteur",
    "tables.loading": "Chargement des tables",
    "tables.load_error": "Les tables du jeu de données n’ont pas pu être chargées",
    "tables.none": "Ce jeu de données n’a aucune table géométrique",
    "tables.legend": "Tables à publier",
    "tables.hint": "Par défaut aucune table n’est cochée.",
    "table.title.label": "Titre de la table",
    "table.title.hint": "Titre concis et non-technique permettant aux utilisateurs de comprendre de quelle table il s’agit",
    "table.public_name.label": "Nom technique de la table",
    "table.public_name.hint":
        "Le nom technique de la table ne doit pas contenir d’espace ni de caractères spéciaux et doit être unique. Il permet d’identifier la table dans les services qui utiliseront le flux.",
    "table.description.label": "Résumé de la table",
    "table.keywords.label": "Mot-clés (optionnels)",
    "table.keywords.hint": "Utilisez l’auto-complétion ou saisissez librement des mots-clés en appuyant sur Entrée après chaque mot.",
    "table.missing": "Cette table n’existe plus dans le jeu de données : elle ne sera plus publiée à l’enregistrement.",
    "table.styled": "Cette table a un style : modifier son nom technique ou la décocher détache ce style du flux.",
    "styles.label": "Ajouter un fichier de style",
    "styles.hint": "Taille maximale : 5 Mo. Formats supportés : SLD, QML. Un QML ou un SLD 1.1.0 est converti en SLD 1.0.0, avec des pertes possibles.",
    "styles.no_table": "Cochez d’abord une ou plusieurs tables.",
    "styles.raster": "Le style du flux dépend des données raster sources.",
    "styles.no_file": "Aucun fichier sélectionné.",
    "styles.browse": "Parcourir…",
    "styles.change": "Remplacer",
    "styles.remove": ({ table }) => `Retirer le fichier de style de la table ${table}`,
    "styles.current": "Style actuel conservé.",
    "styles.download": ({ table }) => `Télécharger le style actuel de la table ${table}`,
    "styles.download_error": "Le style actuel n’a pas pu être téléchargé.",
    "styles.converting": "Conversion du fichier en cours…",
    "styles.intact":
        "Le style du SLD sera directement utilisé pour cette couche, sans interprétation. Attention : si le fichier est mal configuré, il peut être rejeté lors de la publication du flux.",
    "styles.rewritten": "Le fichier a été réenregistré en UTF-8 avec une déclaration XML, sans changement de contenu.",
    "styles.converted":
        "Ce fichier a été converti en SLD 1.0.0. La conversion n’est pas fidèle à coup sûr : des symboles, filtres, étiquettes ou opacités peuvent être perdus sans être listés ici. Vérifiez le rendu du flux après publication.",
    "styles.rules_lost": ({ lost, total }) =>
        lost === 1 ? `1 règle sur ${total} n’a pas pu être convertie.` : `${lost} règles sur ${total} n’ont pas pu être converties.`,
    "styles.loss.sprite": "les images issues d’un sprite ne sont pas conservées.",
    "styles.loss.empty_symbol": "symbole vide ignoré.",
    "styles.loss.filter": "filtre QGIS non converti, règle retirée.",
    "styles.loss.else_rule": "règle ELSE non prise en charge par la conversion, retirée.",
    "styles.loss.hidden": "élément masqué dans QGIS, retiré.",
    "styles.loss.other_values": "catégorie « toutes les autres valeurs » non prise en charge par la conversion, retirée.",
    "styles.loss.merged_category": "catégorie à plusieurs valeurs non prise en charge par la conversion, retirée.",
    "styles.loss.inline_image": "image intégrée au style retirée, le service ne peut pas l’afficher. Utilisez un lien vers l’image.",
    "styles.loss.opacity": "transparence de la surface perdue, elle sera opaque.",
    "styles.loss.unit":
        "tailles en millimètres, en points ou en unités de carte écrites telles quelles en pixels : les traits et symboles peuvent changer de taille.",
    "styles.loss.scale": "échelle illisible retirée.",
    "styles.loss.nested_rule": "règle imbriquée dans une autre règle non prise en charge par la conversion, retirée.",
    "styles.loss.in_rule": ({ rule, text }) => `Règle « ${rule} » : ${text}`,
    "styles.refusal.too_large": "Le fichier dépasse 5 Mo.",
    "styles.refusal.sld_error": ({ message }) => `Le fichier SLD n’a pas pu être lu : ${message}`,
    "styles.refusal.qml_symbol": ({ symbol }) =>
        `Ce fichier QML utilise un type de symbole que la conversion ne prend pas en charge (${symbol}). Exportez le style en SLD depuis QGIS.`,
    "styles.refusal.malformed": "Ce fichier n’est pas un XML valide.",
    "styles.refusal.qml_advice": "Exportez le style en SLD depuis QGIS.",
    "styles.refusal.sld_layers": "Ce SLD doit contenir une seule couche (NamedLayer) avec un seul style (UserStyle).",
    "styles.refusal.nothing_left": "Aucun symbole de ce fichier n’a pu être converti.",
    "styles.refusal.qml_empty": "Ce QML n’affiche aucun objet dans QGIS : règles décochées, catégories masquées ou sans symbole.",
    "styles.refusal.encoding": "L’encodage de ce fichier n’est pas reconnu ou ne correspond pas à son contenu. Enregistrez-le en UTF-8.",
    "styles.refusal.failed": "La conversion de ce fichier a échoué.",
    "styles.refusal.qml_failed": "La conversion de ce fichier a échoué. Exportez le style en SLD depuis QGIS.",
    "styles.refusal.previous_kept": "Le style précédent est conservé.",
    "styles.create": "Créer",
    "styles.create_title": ({ table }) => `Créer un style pour la table ${table}`,
    "styles.edit": "Modifier",
    "styles.edit_title": ({ table }) => `Modifier le style de la table ${table}`,
    "styles.current_name": "Style actuel",
    "styles.edit_lossy": "Certains paramètres avancés du SLD peuvent être mal interprétés lors de l’édition.",
    "styles.remove_confirm.title": "Retirer le style ?",
    "styles.remove_confirm.body": "Les modifications non enregistrées seront perdues.",
    "styles.remove_confirm.yes": "Retirer",
    "styles.remove_confirm.no": "Annuler",
    "styles.cancel_confirm.title": "Abandonner les modifications ?",
    "styles.cancel_confirm.yes": "Abandonner",
    "styles.cancel_confirm.no": "Continuer l’édition",
    "styles.editor.title": ({ table }) => `Style de la table ${table}`,
    "styles.editor.loading": "Chargement de l’éditeur…",
    "styles.editor.view": "Affichage",
    "styles.editor.table": "Tableau",
    "styles.editor.code": "Code",
    "styles.editor.code_failed": "Le code SLD n’a pas pu être généré.",
    "styles.editor.rule_name": ({ n }) => `Règle ${n}`,
    "styles.editor.copy_name": ({ name }) => `${name} (copie)`,
    "styles.editor.unnamed": "Règle sans nom",
    "styles.editor.no_filter": "Sans filtre",
    "styles.editor.filter": ({ cql }) => `Filtre : ${cql}`,
    "styles.editor.filter_unreadable": "Filtre non affichable",
    "styles.editor.all_scales": "Toutes les échelles",
    "styles.editor.scales": ({ min, max }) => (min && max ? `Du 1:${min} au 1:${max}` : min ? `À partir du 1:${min}` : `Jusqu’au 1:${max}`),
    "styles.editor.duplicate": ({ rule }) => `Dupliquer la règle ${rule}`,
    "styles.editor.delete": ({ rule }) => `Supprimer la règle ${rule}`,
    "styles.editor.move": ({ rule }) => `Déplacer la règle ${rule} (flèches haut et bas au clavier)`,
    "styles.editor.moved": ({ position, count }) => `Règle déplacée en position ${position} sur ${count}`,
    "styles.editor.edit": ({ rule }) => `Modifier la règle ${rule}`,
    "styles.rule_modal.title": "Modifier la règle",
    "styles.rule_modal.name": "Nom de la règle",
    "styles.rule_modal.preview": "Prévisualisation",
    "styles.rule_modal.symbols": "Symboles",
    "styles.rule_modal.filters": "Filtres",
    "styles.rule_modal.scale": "Échelle",
    "styles.rule_modal.cancel": "Annuler",
    "styles.rule_modal.apply": "Valider",
    "styles.scale.intro": "Laissez un champ vide pour ne pas limiter l’échelle. Sans aucune limite, la règle s’applique à toutes les échelles.",
    "styles.scale.min": "Échelle min.",
    "styles.scale.min_hint": "Limite en zoomant, par exemple 1 : 1 000",
    "styles.scale.max": "Échelle max.",
    "styles.scale.max_hint": "Limite en dézoomant, par exemple 1 : 100 000",
    "styles.scale.zoom": ({ level }) => `≈ niveau de zoom ${level}`,
    "styles.scale.order": "L’échelle max. doit être supérieure à l’échelle min.",
    "styles.filters.intro": "Sans filtre, la règle s’applique à tous les objets de la table.",
    "styles.filters.add_and_group": "Ajouter un groupe ET",
    "styles.filters.add_or_group": "Ajouter un groupe OU",
    "styles.filters.add_condition": "Ajouter une condition",
    "styles.filters.readonly": "Filtre du fichier importé, non modifiable ici :",
    "styles.filters.replace": "Remplacer",
    "styles.filters.combinator": ({ n }) => (n ? `Combinaison des conditions du groupe ${n}` : "Combinaison des conditions du groupe"),
    "styles.filters.and": "ET",
    "styles.filters.or": "OU",
    "styles.filters.not": ({ n }) => (n ? `NON (groupe ${n})` : "NON"),
    "styles.filters.delete_group_confirm": "Supprimer ce groupe et tout son contenu ?",
    "styles.filters.delete_confirm": "Supprimer",
    "styles.filters.cancel": "Annuler",
    "styles.filters.attribute": "Attribut",
    "styles.filters.attribute_placeholder": "Choisissez un attribut",
    "styles.filters.operator": "Opérateur",
    "styles.filters.value": "Valeur",
    "styles.filters.from": "De",
    "styles.filters.to": "À",
    "styles.filters.values": "Valeurs",
    "styles.filters.values_hint": "Appuyez sur Entrée après chaque valeur.",
    "styles.filters.like_hint": "Comparaison insensible à la casse.",
    "styles.filters.true": "Vrai",
    "styles.filters.false": "Faux",
    "styles.filters.attribute_required": "Choisissez un attribut.",
    "styles.filters.value_required": "Renseignez une valeur.",
    "styles.filters.number": "Saisissez un nombre, par exemple 42 ou 3,14.",
    "styles.filters.date": "Saisissez une date valide.",
    "styles.filters.boolean": "Choisissez Vrai ou Faux.",
    "styles.filters.order": "La borne de début doit être inférieure ou égale à la borne de fin.",
    "styles.filters.values_required": "Ajoutez au moins une valeur.",
    "styles.filters.group_empty": "Ajoutez une condition au groupe ou supprimez-le.",
    "styles.filters.operator_eq": "égal à (=)",
    "styles.filters.operator_ne": "différent de (≠)",
    "styles.filters.operator_gte": "supérieur à (≥)",
    "styles.filters.operator_lte": "inférieur à (≤)",
    "styles.filters.operator_gt": "strictement supérieur à (>)",
    "styles.filters.operator_lt": "strictement inférieur à (<)",
    "styles.filters.operator_between": "est compris entre",
    "styles.filters.operator_contains": "contient",
    "styles.filters.operator_not_contains": "ne contient pas",
    "styles.filters.operator_starts": "commence par",
    "styles.filters.operator_not_starts": "ne commence pas par",
    "styles.filters.operator_ends": "finit par",
    "styles.filters.operator_not_ends": "ne finit pas par",
    "styles.filters.operator_in": "fait partie de",
    "styles.filters.operator_not_in": "ne fait pas partie de",
    "styles.filters.operator_null": "est nul",
    "styles.filters.operator_not_null": "n’est pas nul",
    "styles.filters.condition": ({ n }) => (n ? `Condition ${n}` : "Condition"),
    "styles.filters.duplicate_condition": ({ n }) => (n ? `Dupliquer la condition ${n}` : "Dupliquer la condition"),
    "styles.filters.delete_condition": ({ n }) => (n ? `Supprimer la condition ${n}` : "Supprimer la condition"),
    "styles.filters.move_condition": ({ n }) => `Déplacer la condition ${n} (flèches haut et bas au clavier)`,
    "styles.filters.group": ({ n }) => (n ? `Groupe ${n}` : "Groupe"),
    "styles.filters.add_condition_to": ({ n }) => `Ajouter une condition au groupe ${n}`,
    "styles.filters.duplicate_group": ({ n }) => (n ? `Dupliquer le groupe ${n}` : "Dupliquer le groupe"),
    "styles.filters.delete_group": ({ n }) => (n ? `Supprimer le groupe ${n}` : "Supprimer le groupe"),
    "styles.filters.move_group": ({ n }) => `Déplacer le groupe ${n} (flèches haut et bas au clavier)`,
    "styles.filters.attribute_unknown": ({ name }) => `L’attribut « ${name} » n’existe pas dans la table.`,
    "styles.filters.moved": ({ position, count }) => `Élément déplacé en position ${position} sur ${count}`,
    "styles.symbols.type": "Type",
    "styles.symbols.kind_Mark": "Point",
    "styles.symbols.kind_Line": "Ligne",
    "styles.symbols.kind_Fill": "Surface",
    "styles.symbols.kind_Text": "Texte",
    "styles.symbols.kind_Icon": "Icône",
    "styles.symbols.label_required": "Renseignez le texte.",
    "styles.symbols.icon_source": "Source (URL)",
    "styles.symbols.icon_source_required": "Renseignez l’URL de l’icône.",
    "styles.symbols.icon_source_format": "L’URL doit se terminer par .svg, .png, .jpg, .jpeg ou .gif.",
    "styles.symbols.icon_source_host": "Seules les images hébergées sur data.geopf.fr s’affichent, par exemple une annexe de l’entrepôt.",
    "styles.symbols.opacity": "Opacité (%)",
    "styles.symbols.not_editable": "Symbole non pris en charge, gardé tel quel",
    "styles.symbols.label": "Texte",
    "styles.symbols.label_hint": "Saisissez {{ pour insérer un attribut, par exemple {{nom}}.",
    "styles.symbols.label_expression": "Texte calculé dans le fichier importé, non modifiable ici.",
    "styles.symbols.label_replace": "Remplacer",
    "styles.symbols.insert_attribute": "Insérer un attribut",
    "styles.symbols.no_attribute": "Aucun attribut connu pour cette table.",
    "styles.symbols.attribute_option": ({ name, kind }) => `${name} (${kind})`,
    "styles.symbols.attribute_text": "texte",
    "styles.symbols.attribute_number": "nombre",
    "styles.symbols.attribute_date": "date",
    "styles.symbols.attribute_datetime": "date et heure",
    "styles.symbols.attribute_boolean": "booléen",
    "styles.symbols.attribute_other": "autre",
    "styles.symbols.unknown_attributes": ({ names }) =>
        names.length > 1 ? `Attributs absents de la table : ${names.join(", ")}` : `Attribut absent de la table : ${names[0]}`,
    "styles.symbols.font": "Police",
    "styles.symbols.font_imported": ({ font }) => `${font} (importée)`,
    "styles.symbols.text_color": "Couleur du texte",
    "styles.symbols.placement": "Placement",
    "styles.symbols.placement_line": "Le long de la ligne",
    "styles.symbols.placement_point": "Horizontal",
    "styles.symbols.offset_x": "Décalage horizontal (px)",
    "styles.symbols.shape": "Forme",
    "styles.symbols.shape_circle": "Cercle",
    "styles.symbols.shape_square": "Carré",
    "styles.symbols.shape_triangle": "Triangle",
    "styles.symbols.shape_star": "Étoile",
    "styles.symbols.shape_cross": "Croix",
    "styles.symbols.shape_x": "Croix en X",
    "styles.symbols.mark_color": "Couleur de la forme",
    "styles.symbols.size": "Taille (px)",
    "styles.symbols.offset_y": "Décalage vertical (px)",
    "styles.symbols.rotation": "Rotation (°)",
    "styles.symbols.mark_stroke": "Bordure",
    "styles.symbols.stroke_width": "Épaisseur (px)",
    "styles.symbols.line_color": "Couleur de la ligne",
    "styles.symbols.dashes": "Tirets",
    "styles.symbols.dash_add": "Ajouter un tiret",
    "styles.symbols.cap": "Terminaison",
    "styles.symbols.cap_butt": "Plate",
    "styles.symbols.cap_round": "Ronde",
    "styles.symbols.cap_square": "Carrée",
    "styles.symbols.fill_color": "Couleur du fond",
    "styles.symbols.outline_color": "Couleur de la bordure",
    "styles.symbols.pattern": "Motif",
    "styles.symbols.pattern_none": "Aucun",
    "styles.symbols.pattern_horline": "Hachures horizontales",
    "styles.symbols.pattern_vertline": "Hachures verticales",
    "styles.symbols.pattern_slash": "Diagonales /",
    "styles.symbols.pattern_backslash": "Diagonales \\",
    "styles.symbols.pattern_plus": "Quadrillage (+)",
    "styles.symbols.pattern_times": "Croisillons (×)",
    "styles.symbols.pattern_dot": "Points",
    "styles.symbols.pattern_custom": "Motif personnalisé (importé)",
    "styles.symbols.pattern_color": "Couleur du motif",
    "styles.symbols.pattern_size": "Taille du motif (px)",
    "styles.symbols.fill_offset_hint": "Une surface ne se décale pas : ajoutez un symbole « Ligne » décalé.",
    "styles.symbols.pattern_background_hint": "Un motif n’a pas de fond : pour un fond coloré, ajoutez un symbole « Surface » placé avant celui-ci.",
    "styles.symbols.color_value": ({ label, color, opacity }) => `${label} : ${color}, opacité ${opacity} %`,
    "styles.symbols.dash": ({ n }) => `Tiret ${n} (px)`,
    "styles.symbols.gap": ({ n }) => `Espace ${n} (px)`,
    "styles.symbols.dash_remove": ({ n }) => `Retirer le tiret ${n}`,
    "styles.symbols.add": "Ajouter un symbole",
    "styles.symbols.order_hint": "Les symboles sont dessinés de haut en bas : le dernier recouvre les autres.",
    "styles.symbols.title": ({ n }) => `Symbole ${n}`,
    "styles.symbols.move": ({ n }) => `Déplacer le symbole ${n} (flèches haut et bas au clavier)`,
    "styles.symbols.delete": ({ n }) => `Supprimer le symbole ${n}`,
    "styles.symbols.moved": ({ position, count }) => `Symbole déplacé en position ${position} sur ${count}`,
    "styles.editor.add": "Ajouter un style",
    "styles.editor.no_rule": "Ajoutez au moins une règle pour enregistrer le style.",
    "styles.editor.save": "Enregistrer",
    "styles.editor.cancel": "Annuler",
    "styles.editor.save_failed": "Le style n’a pas pu être écrit en SLD.",
    "featureinfo.enabled": "Activer les infobulles",
    "featureinfo.hint":
        "Sans infobulle paramétrée, la carte affiche tous les attributs de l’objet cliqué. Ce choix règle seulement l’affichage : tous les attributs restent accessibles dans le flux.",
    "featureinfo.no_table": "Cochez d’abord une ou plusieurs tables.",
    "featureinfo.no_attribute": "Cette table n’a aucun attribut à afficher.",
    "featureinfo.attributes.legend": "Attributs à afficher",
    "featureinfo.format.legend": "Format d’affichage",
    "featureinfo.format.list": "Liste",
    "featureinfo.format.table": "Tableau",
    "featureinfo.example": "Exemple",
    "access.legend": "Accès",
    "access.public": "Accès libre pour tous",
    "access.public.hint": "En acceptant, le service sera accessible à tout utilisateur, dans cartes.gouv.fr ou tout autre outil tiers.",
    "access.restricted_visible": "Flux restreint mais visible pour tous sur cartes.gouv.fr",
    "access.restricted_visible.hint":
        "Le service sera visible sur cartes.gouv.fr mais une clé d’accès sera nécessaire pour accéder au flux dans les outils tiers.",
    "access.restricted": "Flux restreint pour tous",
    "access.restricted.hint": "Le service ne sera visible qu’aux utilisateurs disposant d’une clé d’accès, dans cartes.gouv.fr ou tout autre outil tiers.",
    "access.change_warning.to_public":
        "Vous passez le flux d’un accès restreint à un accès libre. Le flux changera d’adresse et sera retiré de ses permissions.",
    "access.change_warning.to_restricted": "Vous passez le flux d’un accès libre à un accès restreint. Le flux changera d’adresse.",
    "attribution.title": "Droits et attributions",
    "attribution.explanation":
        "Ajouter une attribution pour que les utilisateurs de vos services affichent une mention sur leurs cartes. Elle indique la source de données et permet un renvoi vers un site internet ou une licence.",
    "attribution.enabled": "Ajouter une attribution",
    "attribution.text.label": "Texte à afficher",
    "attribution.url.label": "URL de l’attribution",
    "attribution.url.hint": "Site web de l’organisme producteur, conditions d’utilisation des données ou toute autre URL en lien avec les données",
    "attribution.logo.label": "Logo (optionnel)",
    "attribution.logo.modal_title": "Ajouter un logo",
    "validation.stored_data.required": "Veuillez sélectionner un jeu de données vecteur",
    "validation.stored_data.required_wms": "Veuillez sélectionner un jeu de données",
    "validation.stored_data.required_wmts": "Veuillez sélectionner une pyramide raster",
    "validation.stored_data.required_tms": "Veuillez sélectionner une pyramide vecteur",
    "validation.title.required": "Le titre du flux est obligatoire",
    "validation.technical_name.required": "Le nom technique du flux est obligatoire",
    "validation.technical_name.chars": "Le nom technique ne doit contenir ni espace ni caractère spécial",
    "validation.technical_name.taken": "Ce nom technique existe déjà",
    "validation.technical_name.prefix": ({ prefix }) => `Le nom technique doit commencer par « ${prefix}_ »`,
    "validation.technical_name.prefix_only": "Le nom technique doit contenir au moins un caractère après le préfixe de l’entrepôt",
    "validation.themes.required": "Sélectionnez au moins une thématique",
    "validation.themes.max": ({ max }) => `Retirez des thématiques : la sélection dépasse la limite de ${max} caractères`,
    "validation.tables.required": "Veuillez choisir au moins une table",
    "validation.tables.max": ({ max }) => `Choisissez au plus ${max} tables`,
    "validation.table.title.required": "Le titre de la table est obligatoire",
    "validation.table.public_name.required": "Le nom technique de la table est obligatoire",
    "validation.table.public_name.chars": "Le nom technique de la table ne doit contenir que des minuscules, chiffres, tirets, points et tirets bas",
    "validation.table.description.required": "Le résumé de la table est obligatoire",
    "validation.description.required": "La description du flux est obligatoire",
    "validation.table.style.required": "Le fichier de style de la table est obligatoire",
    "validation.table.style.unsaved": "Enregistrez ou annulez les modifications du style de la table",
    "validation.table.style.extension": "Le fichier de style doit être au format SLD ou QML",
    "validation.table.style.empty": "Le fichier de style est vide",
    "validation.table.style.unreadable": "Le fichier de style n’a pas pu être lu : choisissez-le à nouveau",
    "validation.table.style.malformed": "Le fichier de style n’est pas un XML valide",
    "validation.table.style.root":
        "Le fichier n’est pas un style SLD : la racine doit être StyledLayerDescriptor dans l’espace de noms http://www.opengis.net/sld",
    "validation.table.style.version": "Le SLD doit être en version 1.0.0 ou 1.1.0",
    "validation.table.style.named_layer_count": "Le SLD doit contenir exactement un NamedLayer avec un seul UserStyle, et aucun UserLayer",
    "validation.table.style.layer_name": ({ expected }) => `Le nom du NamedLayer doit être celui de la table : ${expected}`,
    "validation.table.style.no_rule": "Le SLD doit contenir au moins une règle (Rule)",
    "validation.table.style.rule_without_symbolizer": "Chaque règle (Rule) du SLD doit contenir au moins un symboliseur",
    "validation.featureinfo.attributes.required": "Choisissez au moins un attribut à afficher",
    "validation.access.required": "Veuillez choisir un type d’accès",
    "validation.access.unavailable": "Ce type d’accès n’est pas disponible pour cet entrepôt",
    "validation.attribution.text.required": "Le texte de l’attribution est obligatoire",
    "validation.attribution.url.required": "L’URL de l’attribution est obligatoire",
    "validation.attribution.url.invalid": "L’URL de l’attribution n’est pas valide",
};

export const ServiceFormEnTranslations: Translations<"en">["ServiceForm"] = {
    title: "Create a service",
    mandatory_fields: "Unless marked “(optional)”, all fields are mandatory.",
    loading: "Loading the datasheet",
    load_error: "The datasheet could not be loaded",
    publishing: "Publishing the service",
    error_title: "The service was not published",
    "metadata_missing.title": "Fill in the datasheet description first",
    "metadata_missing.description": "Publishing a service relies on the datasheet description.",
    "metadata_missing.link": "Complete the description",
    cancel: "Cancel",
    submit: "Publish the service",
    "section.type": "Service type",
    "section.description": "Service description",
    "section.tables": "Tables",
    "section.styles": "Styles",
    "section.featureinfo": "Pop-ups (GetFeatureInfo)",
    "section.access": "Rights and access",
    "type.legend": "Service type",
    "type.help_link": "How to choose the type of service to publish?",
    "pyramid.notice.title.raster": ({ service }) => `Create a ${service} service from a raster data pyramid`,
    "pyramid.notice.title.vector": ({ service }) => `Create a ${service} service from a vector data pyramid`,
    "pyramid.notice.description": ({ service }) =>
        `Can’t find your data? Compute data pyramids from your datasets on cartes.gouv.fr, then come back here to create your ${service} service.`,
    "pyramid.notice.generate": "Generate a pyramid",
    "pyramid.notice.help": "Read the help",
    "type.wfs": "WFS service",
    "type.wms": "WMS service",
    "type.tms": "TMS service",
    "type.wmts": "WMTS service",
    "type.wfs.description": "Web Feature Service",
    "type.wms.description": "Web Map Service",
    "type.tms.description": "Tile Map Service",
    "type.wmts.description": "Web Map Tile Service",
    "type.vector": "Vector",
    "type.raster": "Raster",
    "type.quota_reached": "Quota reached",
    "quota.full": ({ service, access }) => `The quota for ${service} with ${access} access is reached.`,
    "quota.switch_full": ({ access }) => `The quota for services with ${access} access is reached.`,
    "quota.all_full":
        "This datastore has reached its publication quotas for every service type. Delete an existing service or contact support to request more quota.",
    "quota.service.WFS": "WFS services",
    "quota.service.WMS-VECTOR": "WMS vector services",
    "quota.service.WMS-RASTER": "WMS raster services",
    "quota.service.WMTS-TMS": "WMTS and TMS services",
    "quota.access": ({ open }) => (open ? "open" : "restricted"),
    "stored_data.label": "Dataset",
    "stored_data.label_pyramid": "Data pyramid",
    "stored_data.placeholder": "Select an option",
    "title.label": "Service title",
    "title.hint": "Short, non-technical title that tells users what the service is about",
    "technical_name.label": "Service technical name",
    "technical_name.hint": "The technical name must be unique and contain no spaces or special characters. It identifies the service in the tools that use it.",
    "description.label": "Description",
    "image.hint": ({ max }) => `Maximum size: ${max} MB. Supported formats: jpg, png.`,
    "thumbnail.label": "Thumbnail (optional)",
    "thumbnail.modal_title": "Add a thumbnail",
    "themes.label": "Themes",
    "themes.hint": "You can select several themes",
    "tables.no_stored_data": "Please select a vector dataset",
    "tables.loading": "Loading the tables",
    "tables.load_error": "The dataset tables could not be loaded",
    "tables.none": "This dataset has no geometric table",
    "tables.legend": "Tables to publish",
    "tables.hint": "No table is selected by default.",
    "table.title.label": "Table title",
    "table.title.hint": "Short, non-technical title that tells users what the table is about",
    "table.public_name.label": "Table technical name",
    "table.public_name.hint":
        "The technical name must be unique and contain no spaces or special characters. It identifies the table in the tools that use the service.",
    "table.description.label": "Table summary",
    "table.keywords.label": "Keywords (optional)",
    "table.keywords.hint": "Use autocompletion or type free keywords, pressing Enter after each one.",
    "table.missing": "This table no longer exists in the dataset: it will no longer be published when you save.",
    "table.styled": "This table has a style: changing its technical name or unchecking it detaches this style from the service.",
    "styles.label": "Add a style file",
    "styles.hint": "Maximum size: 5 MB. Supported formats: SLD, QML. A QML or SLD 1.1.0 file is converted to SLD 1.0.0, possibly with losses.",
    "styles.no_table": "Select one or more tables first.",
    "styles.raster": "The service style depends on the source raster data.",
    "styles.no_file": "No file selected.",
    "styles.browse": "Browse…",
    "styles.change": "Replace",
    "styles.remove": ({ table }) => `Remove the style file of table ${table}`,
    "styles.current": "Current style kept.",
    "styles.download": ({ table }) => `Download the current style of table ${table}`,
    "styles.download_error": "The current style could not be downloaded.",
    "styles.converting": "Converting the file…",
    "styles.intact":
        "The SLD style will be used as is for this layer, without interpretation. Warning: if the file is misconfigured, it may be rejected when the service is published.",
    "styles.rewritten": "The file was saved again as UTF-8 with an XML declaration; its content is unchanged.",
    "styles.converted":
        "This file was converted to SLD 1.0.0. The conversion is not guaranteed to be faithful: symbols, filters, labels or opacities may be lost without being listed here. Check the service rendering after publishing.",
    "styles.rules_lost": ({ lost, total }) =>
        lost === 1 ? `1 rule out of ${total} could not be converted.` : `${lost} rules out of ${total} could not be converted.`,
    "styles.loss.sprite": "images taken from a sprite are not kept.",
    "styles.loss.empty_symbol": "empty symbol ignored.",
    "styles.loss.filter": "QGIS filter not converted, rule removed.",
    "styles.loss.else_rule": "ELSE rule not supported by the conversion, removed.",
    "styles.loss.hidden": "item hidden in QGIS, removed.",
    "styles.loss.other_values": "“all other values” category not supported by the conversion, removed.",
    "styles.loss.merged_category": "category with several values not supported by the conversion, removed.",
    "styles.loss.inline_image": "image embedded in the style removed, the service cannot display it. Use a link to the image.",
    "styles.loss.opacity": "fill transparency lost, the fill will be opaque.",
    "styles.loss.unit": "sizes in millimetres, points or map units written as is in pixels: lines and symbols may change size.",
    "styles.loss.scale": "unreadable scale removed.",
    "styles.loss.nested_rule": "rule nested in another rule not supported by the conversion, removed.",
    "styles.loss.in_rule": ({ rule, text }) => `Rule “${rule}”: ${text}`,
    "styles.refusal.too_large": "The file exceeds 5 MB.",
    "styles.refusal.sld_error": ({ message }) => `The SLD file could not be read: ${message}`,
    "styles.refusal.qml_symbol": ({ symbol }) =>
        `This QML file uses a symbol type the conversion does not support (${symbol}). Export the style as SLD from QGIS.`,
    "styles.refusal.malformed": "This file is not valid XML.",
    "styles.refusal.qml_advice": "Export the style as SLD from QGIS.",
    "styles.refusal.sld_layers": "This SLD must contain a single layer (NamedLayer) with a single style (UserStyle).",
    "styles.refusal.nothing_left": "No symbol of this file could be converted.",
    "styles.refusal.qml_empty": "This QML displays no feature in QGIS: unchecked rules, hidden categories or no symbol.",
    "styles.refusal.encoding": "The encoding of this file is not recognized or does not match its content. Save it as UTF-8.",
    "styles.refusal.failed": "The conversion of this file failed.",
    "styles.refusal.qml_failed": "The conversion of this file failed. Export the style as SLD from QGIS.",
    "styles.refusal.previous_kept": "The previous style is kept.",
    "styles.create": "Create",
    "styles.create_title": ({ table }) => `Create a style for table ${table}`,
    "styles.edit": "Edit",
    "styles.edit_title": ({ table }) => `Edit the style of table ${table}`,
    "styles.current_name": "Current style",
    "styles.edit_lossy": "Some advanced SLD parameters may be misinterpreted during editing.",
    "styles.remove_confirm.title": "Remove the style?",
    "styles.remove_confirm.body": "Unsaved changes will be lost.",
    "styles.remove_confirm.yes": "Remove",
    "styles.remove_confirm.no": "Cancel",
    "styles.cancel_confirm.title": "Discard the changes?",
    "styles.cancel_confirm.yes": "Discard",
    "styles.cancel_confirm.no": "Keep editing",
    "styles.editor.title": ({ table }) => `Style of table ${table}`,
    "styles.editor.loading": "Loading the editor…",
    "styles.editor.view": "View",
    "styles.editor.table": "Table",
    "styles.editor.code": "Code",
    "styles.editor.code_failed": "The SLD code could not be generated.",
    "styles.editor.rule_name": ({ n }) => `Rule ${n}`,
    "styles.editor.copy_name": ({ name }) => `${name} (copy)`,
    "styles.editor.unnamed": "Unnamed rule",
    "styles.editor.no_filter": "No filter",
    "styles.editor.filter": ({ cql }) => `Filter: ${cql}`,
    "styles.editor.filter_unreadable": "Filter cannot be displayed",
    "styles.editor.all_scales": "All scales",
    "styles.editor.scales": ({ min, max }) => (min && max ? `From 1:${min} to 1:${max}` : min ? `From 1:${min}` : `Up to 1:${max}`),
    "styles.editor.duplicate": ({ rule }) => `Duplicate rule ${rule}`,
    "styles.editor.delete": ({ rule }) => `Delete rule ${rule}`,
    "styles.editor.move": ({ rule }) => `Move rule ${rule} (up and down arrow keys)`,
    "styles.editor.moved": ({ position, count }) => `Rule moved to position ${position} of ${count}`,
    "styles.editor.edit": ({ rule }) => `Edit rule ${rule}`,
    "styles.rule_modal.title": "Edit the rule",
    "styles.rule_modal.name": "Rule name",
    "styles.rule_modal.preview": "Preview",
    "styles.rule_modal.symbols": "Symbols",
    "styles.rule_modal.filters": "Filters",
    "styles.rule_modal.scale": "Scale",
    "styles.rule_modal.cancel": "Cancel",
    "styles.rule_modal.apply": "Apply",
    "styles.scale.intro": "Leave a field empty to keep the scale unlimited. Without any limit, the rule applies at all scales.",
    "styles.scale.min": "Min. scale",
    "styles.scale.min_hint": "Limit when zooming in, for example 1:1,000",
    "styles.scale.max": "Max. scale",
    "styles.scale.max_hint": "Limit when zooming out, for example 1:100,000",
    "styles.scale.zoom": ({ level }) => `≈ zoom level ${level}`,
    "styles.scale.order": "The max. scale must be greater than the min. scale.",
    "styles.filters.intro": "Without a filter, the rule applies to every object of the table.",
    "styles.filters.add_and_group": "Add an AND group",
    "styles.filters.add_or_group": "Add an OR group",
    "styles.filters.add_condition": "Add a condition",
    "styles.filters.readonly": "Filter from the imported file, not editable here:",
    "styles.filters.replace": "Replace",
    "styles.filters.combinator": ({ n }) => (n ? `How the conditions of group ${n} combine` : "How the group’s conditions combine"),
    "styles.filters.and": "AND",
    "styles.filters.or": "OR",
    "styles.filters.not": ({ n }) => (n ? `NOT (group ${n})` : "NOT"),
    "styles.filters.delete_group_confirm": "Delete this group and everything in it?",
    "styles.filters.delete_confirm": "Delete",
    "styles.filters.cancel": "Cancel",
    "styles.filters.attribute": "Attribute",
    "styles.filters.attribute_placeholder": "Choose an attribute",
    "styles.filters.operator": "Operator",
    "styles.filters.value": "Value",
    "styles.filters.from": "From",
    "styles.filters.to": "To",
    "styles.filters.values": "Values",
    "styles.filters.values_hint": "Press Enter after each value.",
    "styles.filters.like_hint": "Case-insensitive comparison.",
    "styles.filters.true": "True",
    "styles.filters.false": "False",
    "styles.filters.attribute_required": "Choose an attribute.",
    "styles.filters.value_required": "Enter a value.",
    "styles.filters.number": "Enter a number, for example 42 or 3.14.",
    "styles.filters.date": "Enter a valid date.",
    "styles.filters.boolean": "Choose True or False.",
    "styles.filters.order": "The start bound must be less than or equal to the end bound.",
    "styles.filters.values_required": "Add at least one value.",
    "styles.filters.group_empty": "Add a condition to the group or delete it.",
    "styles.filters.operator_eq": "equal to (=)",
    "styles.filters.operator_ne": "not equal to (≠)",
    "styles.filters.operator_gte": "greater than or equal to (≥)",
    "styles.filters.operator_lte": "less than or equal to (≤)",
    "styles.filters.operator_gt": "greater than (>)",
    "styles.filters.operator_lt": "less than (<)",
    "styles.filters.operator_between": "is between",
    "styles.filters.operator_contains": "contains",
    "styles.filters.operator_not_contains": "does not contain",
    "styles.filters.operator_starts": "starts with",
    "styles.filters.operator_not_starts": "does not start with",
    "styles.filters.operator_ends": "ends with",
    "styles.filters.operator_not_ends": "does not end with",
    "styles.filters.operator_in": "is one of",
    "styles.filters.operator_not_in": "is not one of",
    "styles.filters.operator_null": "is null",
    "styles.filters.operator_not_null": "is not null",
    "styles.filters.condition": ({ n }) => (n ? `Condition ${n}` : "Condition"),
    "styles.filters.duplicate_condition": ({ n }) => (n ? `Duplicate condition ${n}` : "Duplicate condition"),
    "styles.filters.delete_condition": ({ n }) => (n ? `Delete condition ${n}` : "Delete condition"),
    "styles.filters.move_condition": ({ n }) => `Move condition ${n} (up and down arrow keys)`,
    "styles.filters.group": ({ n }) => (n ? `Group ${n}` : "Group"),
    "styles.filters.add_condition_to": ({ n }) => `Add a condition to group ${n}`,
    "styles.filters.duplicate_group": ({ n }) => (n ? `Duplicate group ${n}` : "Duplicate group"),
    "styles.filters.delete_group": ({ n }) => (n ? `Delete group ${n}` : "Delete group"),
    "styles.filters.move_group": ({ n }) => `Move group ${n} (up and down arrow keys)`,
    "styles.filters.attribute_unknown": ({ name }) => `The attribute “${name}” does not exist in the table.`,
    "styles.filters.moved": ({ position, count }) => `Item moved to position ${position} of ${count}`,
    "styles.symbols.type": "Type",
    "styles.symbols.kind_Mark": "Point",
    "styles.symbols.kind_Line": "Line",
    "styles.symbols.kind_Fill": "Polygon",
    "styles.symbols.kind_Text": "Text",
    "styles.symbols.kind_Icon": "Icon",
    "styles.symbols.label_required": "Enter the text.",
    "styles.symbols.icon_source": "Source (URL)",
    "styles.symbols.icon_source_required": "Enter the icon URL.",
    "styles.symbols.icon_source_format": "The URL must end with .svg, .png, .jpg, .jpeg or .gif.",
    "styles.symbols.icon_source_host": "Only images hosted on data.geopf.fr are displayed, for example a datastore annex.",
    "styles.symbols.opacity": "Opacity (%)",
    "styles.symbols.not_editable": "Unsupported symbol, kept as is",
    "styles.symbols.label": "Text",
    "styles.symbols.label_hint": "Type {{ to insert an attribute, for example {{name}}.",
    "styles.symbols.label_expression": "Text computed in the imported file, cannot be edited here.",
    "styles.symbols.label_replace": "Replace",
    "styles.symbols.insert_attribute": "Insert an attribute",
    "styles.symbols.no_attribute": "No known attribute for this table.",
    "styles.symbols.attribute_option": ({ name, kind }) => `${name} (${kind})`,
    "styles.symbols.attribute_text": "text",
    "styles.symbols.attribute_number": "number",
    "styles.symbols.attribute_date": "date",
    "styles.symbols.attribute_datetime": "date and time",
    "styles.symbols.attribute_boolean": "boolean",
    "styles.symbols.attribute_other": "other",
    "styles.symbols.unknown_attributes": ({ names }) =>
        names.length > 1 ? `Attributes missing from the table: ${names.join(", ")}` : `Attribute missing from the table: ${names[0]}`,
    "styles.symbols.font": "Font",
    "styles.symbols.font_imported": ({ font }) => `${font} (imported)`,
    "styles.symbols.text_color": "Text color",
    "styles.symbols.placement": "Placement",
    "styles.symbols.placement_line": "Along the line",
    "styles.symbols.placement_point": "Horizontal",
    "styles.symbols.offset_x": "Horizontal offset (px)",
    "styles.symbols.shape": "Shape",
    "styles.symbols.shape_circle": "Circle",
    "styles.symbols.shape_square": "Square",
    "styles.symbols.shape_triangle": "Triangle",
    "styles.symbols.shape_star": "Star",
    "styles.symbols.shape_cross": "Cross",
    "styles.symbols.shape_x": "X",
    "styles.symbols.mark_color": "Shape color",
    "styles.symbols.size": "Size (px)",
    "styles.symbols.offset_y": "Vertical offset (px)",
    "styles.symbols.rotation": "Rotation (°)",
    "styles.symbols.mark_stroke": "Border",
    "styles.symbols.stroke_width": "Width (px)",
    "styles.symbols.line_color": "Line color",
    "styles.symbols.dashes": "Dashes",
    "styles.symbols.dash_add": "Add a dash",
    "styles.symbols.cap": "Line end",
    "styles.symbols.cap_butt": "Flat",
    "styles.symbols.cap_round": "Round",
    "styles.symbols.cap_square": "Square",
    "styles.symbols.fill_color": "Fill color",
    "styles.symbols.outline_color": "Border color",
    "styles.symbols.pattern": "Pattern",
    "styles.symbols.pattern_none": "None",
    "styles.symbols.pattern_horline": "Horizontal hatching",
    "styles.symbols.pattern_vertline": "Vertical hatching",
    "styles.symbols.pattern_slash": "Diagonals /",
    "styles.symbols.pattern_backslash": "Diagonals \\",
    "styles.symbols.pattern_plus": "Grid (+)",
    "styles.symbols.pattern_times": "Crosshatch (×)",
    "styles.symbols.pattern_dot": "Dots",
    "styles.symbols.pattern_custom": "Custom pattern (imported)",
    "styles.symbols.pattern_color": "Pattern color",
    "styles.symbols.pattern_size": "Pattern size (px)",
    "styles.symbols.fill_offset_hint": "A polygon cannot be offset: add an offset “Line” symbol.",
    "styles.symbols.pattern_background_hint": "A pattern has no background: for a colored background, add a “Polygon” symbol before this one.",
    "styles.symbols.color_value": ({ label, color, opacity }) => `${label}: ${color}, opacity ${opacity}%`,
    "styles.symbols.dash": ({ n }) => `Dash ${n} (px)`,
    "styles.symbols.gap": ({ n }) => `Gap ${n} (px)`,
    "styles.symbols.dash_remove": ({ n }) => `Remove dash ${n}`,
    "styles.symbols.add": "Add a symbol",
    "styles.symbols.order_hint": "Symbols are drawn from top to bottom: the last one covers the others.",
    "styles.symbols.title": ({ n }) => `Symbol ${n}`,
    "styles.symbols.move": ({ n }) => `Move symbol ${n} (up and down arrow keys)`,
    "styles.symbols.delete": ({ n }) => `Delete symbol ${n}`,
    "styles.symbols.moved": ({ position, count }) => `Symbol moved to position ${position} of ${count}`,
    "styles.editor.add": "Add a style",
    "styles.editor.no_rule": "Add at least one rule to save the style.",
    "styles.editor.save": "Save",
    "styles.editor.cancel": "Cancel",
    "styles.editor.save_failed": "The style could not be written as SLD.",
    "featureinfo.enabled": "Enable pop-ups",
    "featureinfo.hint":
        "Without pop-up settings, the map shows every attribute of the clicked feature. This only sets the display: every attribute stays available in the service.",
    "featureinfo.no_table": "First check one or more tables.",
    "featureinfo.no_attribute": "This table has no attribute to display.",
    "featureinfo.attributes.legend": "Attributes to display",
    "featureinfo.format.legend": "Display format",
    "featureinfo.format.list": "List",
    "featureinfo.format.table": "Table",
    "featureinfo.example": "Example",
    "access.legend": "Access",
    "access.public": "Open access for everyone",
    "access.public.hint": "The service will be available to any user, in cartes.gouv.fr or any third-party tool.",
    "access.restricted_visible": "Restricted service, visible to everyone on cartes.gouv.fr",
    "access.restricted_visible.hint": "The service will be visible on cartes.gouv.fr but an access key will be needed in third-party tools.",
    "access.restricted": "Restricted service for everyone",
    "access.restricted.hint": "The service will only be visible to users with an access key, in cartes.gouv.fr or any third-party tool.",
    "access.change_warning.to_public":
        "You are moving the service from restricted to open access. The service will change address and will be removed from its permissions.",
    "access.change_warning.to_restricted": "You are moving the service from open to restricted access. The service will change address.",
    "attribution.title": "Rights and attributions",
    "attribution.explanation":
        "Add an attribution so that users of your services display a notice on their maps. It gives the data source and links to a website or a licence.",
    "attribution.enabled": "Add an attribution",
    "attribution.text.label": "Text to display",
    "attribution.url.label": "Attribution URL",
    "attribution.url.hint": "Website of the producer, data terms of use or any other URL related to the data",
    "attribution.logo.label": "Logo (optional)",
    "attribution.logo.modal_title": "Add a logo",
    "validation.stored_data.required": "Please select a vector dataset",
    "validation.stored_data.required_wms": "Please select a dataset",
    "validation.stored_data.required_wmts": "Please select a raster pyramid",
    "validation.stored_data.required_tms": "Please select a vector pyramid",
    "validation.title.required": "The service title is required",
    "validation.technical_name.required": "The technical name is required",
    "validation.technical_name.chars": "The technical name must not contain spaces or special characters",
    "validation.technical_name.taken": "This technical name already exists",
    "validation.technical_name.prefix": ({ prefix }) => `The technical name must start with “${prefix}_”`,
    "validation.technical_name.prefix_only": "The technical name must contain at least one character after the datastore prefix",
    "validation.themes.required": "Select at least one theme",
    "validation.themes.max": ({ max }) => `Remove themes: the selection exceeds the ${max} character limit`,
    "validation.tables.required": "Please choose at least one table",
    "validation.tables.max": ({ max }) => `Choose at most ${max} tables`,
    "validation.table.title.required": "The table title is required",
    "validation.table.public_name.required": "The table technical name is required",
    "validation.table.public_name.chars": "The table technical name may only contain lowercase letters, digits, hyphens, dots and underscores",
    "validation.table.description.required": "The table summary is required",
    "validation.description.required": "The service description is required",
    "validation.table.style.required": "The table style file is required",
    "validation.table.style.unsaved": "Save or cancel the changes to the table style",
    "validation.table.style.extension": "The style file must be an SLD or QML file",
    "validation.table.style.empty": "The style file is empty",
    "validation.table.style.unreadable": "The style file could not be read: select it again",
    "validation.table.style.malformed": "The style file is not valid XML",
    "validation.table.style.root": "The file is not an SLD style: the root must be StyledLayerDescriptor in the http://www.opengis.net/sld namespace",
    "validation.table.style.version": "The SLD must be version 1.0.0 or 1.1.0",
    "validation.table.style.named_layer_count": "The SLD must contain exactly one NamedLayer with a single UserStyle, and no UserLayer",
    "validation.table.style.layer_name": ({ expected }) => `The NamedLayer name must be the table name: ${expected}`,
    "validation.table.style.no_rule": "The SLD must contain at least one Rule",
    "validation.table.style.rule_without_symbolizer": "Each SLD Rule must contain at least one symbolizer",
    "validation.featureinfo.attributes.required": "Choose at least one attribute to display",
    "validation.access.required": "Please choose an access type",
    "validation.access.unavailable": "This access type is not available for this datastore",
    "validation.attribution.text.required": "The attribution text is required",
    "validation.attribution.url.required": "The attribution URL is required",
    "validation.attribution.url.invalid": "The attribution URL is not valid",
};
