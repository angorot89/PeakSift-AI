"""French for the server's own words: English template → French (see app/core/i18n.py).

Style: formal « vous », typographic apostrophes (’), a no-break space before ? ! : ; (written
``\u00a0`` so it shows) — checked by tests/test_server_language.py, which also checks that every
entry is used and keeps its ``{placeholders}``. Glossary: docs/interface-languages.md. PeakSift
never writes Darija.
"""

MESSAGES: dict[str, str] = {
    # === Server errors (app/core/errors.py) ===
    "Internal server error": "Erreur interne du serveur",
    "Media storage is temporarily unavailable": (
        "Le stockage des médias est momentanément indisponible"
    ),
    # === Errors: editing, rendering, captions, audio, B-roll, brand, clips, Ask PeakSift API ===
    # --- rate limits (core/rate_limit.py) ---------------------------------------------------
    "Too many requests. Try again in {wait}.": "Trop de requêtes. Réessayez dans {wait}.",
    "The service is temporarily unavailable. Please try again shortly.": (
        "Le service est momentanément indisponible. Réessayez dans un instant."
    ),
    "{n} second": "{n} seconde",
    "{n} seconds": "{n} secondes",
    "{n:g} seconds": "{n:g} secondes",
    "{n} minute": "{n} minute",
    "{n} minutes": "{n} minutes",
    # --- authentication (api/deps.py) -------------------------------------------------------
    "Not authenticated": "Non connecté",
    # --- common -----------------------------------------------------------------------------
    "Not found": "Introuvable",
    "Project not found": "Projet introuvable",
    "Media storage is unavailable. Try again in a moment.": (
        "Le stockage des médias est indisponible. Réessayez dans un instant."
    ),
    "The video must be ready first": "La vidéo doit d’abord être prête",
    "The source video is not ready": "La vidéo source n’est pas prête",
    "ready": "prêt",
    # --- clips (api/clips.py, clip_media.py, clip_render) -----------------------------------
    "Clip not found": "Clip introuvable",
    "Clip is not ready": "Le clip n’est pas prêt",
    "Clip file not found": "Fichier du clip introuvable",
    "No clip generated yet": "Aucun clip n’a encore été généré",
    "The rendering queue is unavailable. Try again in a moment.": (
        "La file de rendu est indisponible. Réessayez dans un instant."
    ),
    "The last render failed; use the retry endpoint": (
        "Le dernier rendu a échoué\u00a0; relancez-le"
    ),
    "Restore the dismissed candidate before generating a clip": (
        "Restaurez le moment écarté avant de générer un clip"
    ),
    "Only a failed or stalled render can be retried": (
        "Seul un rendu échoué ou bloqué peut être relancé"
    ),
    "This clip has been retried too many times": "Ce clip a été relancé trop de fois",
    "The clip start time is not a valid number": (
        "L’heure de début du clip n’est pas un nombre valide"
    ),
    "The clip end time is not a valid number": "L’heure de fin du clip n’est pas un nombre valide",
    "The clip starts before the beginning of the video": (
        "Le clip commence avant le début de la vidéo"
    ),
    "The clip must end after it starts": "Le clip doit se terminer après son début",
    "The clip starts after the end of the video": "Le clip commence après la fin de la vidéo",
    "The clip ends after the end of the video": "Le clip se termine après la fin de la vidéo",
    # --- moments (api/clip_detection.py, services/clip_detection) ---------------------------
    "Transcribe the video before detecting clips": (
        "Transcrivez la vidéo avant de chercher des moments"
    ),
    "Detection run not found": "Recherche de moments introuvable",
    "Candidate not found": "Moment introuvable",
    "The clip detection queue is unavailable. Try again in a moment.": (
        "La file de recherche de moments est indisponible. Réessayez dans un instant."
    ),
    "A clip detection is already running for this video": (
        "Une recherche de moments est déjà en cours pour cette vidéo"
    ),
    "Only a failed or stalled detection can be retried": (
        "Seule une recherche échouée ou bloquée peut être relancée"
    ),
    "This detection has been retried too many times; start a new detection": (
        "Cette recherche a été relancée trop de fois\u00a0; lancez une nouvelle recherche"
    ),
    "The transcript has changed since this run; start a new detection instead": (
        "La transcription a changé depuis cette recherche\u00a0; lancez plutôt une nouvelle "
        "recherche"
    ),
    "Candidates are not available until the detection is complete": (
        "Les moments ne sont pas disponibles tant que la recherche n’est pas terminée"
    ),
    "Local (Ollama)": "En local (Ollama)",
    "The local provider is disabled on this server": (
        "Le fournisseur local est désactivé sur ce serveur"
    ),
    "No local models are allowed on this server": (
        "Aucun modèle local n’est autorisé sur ce serveur"
    ),
    "OpenAI is not configured on this server": "OpenAI n’est pas configuré sur ce serveur",
    "No OpenAI models are allowed on this server": (
        "Aucun modèle OpenAI n’est autorisé sur ce serveur"
    ),
    "Provider unavailable": "Fournisseur indisponible",
    "Unknown provider '{provider}'. Supported: {supported}": (
        "Fournisseur inconnu («\u00a0{provider}\u00a0»). Fournisseurs pris en charge\u00a0: "
        "{supported}"
    ),
    "Model is not allowed for provider '{provider}'": (
        "Ce modèle n’est pas autorisé pour le fournisseur «\u00a0{provider}\u00a0»"
    ),
    "Clip provider '{name}' is not available: {reason}": (
        "Le fournisseur «\u00a0{name}\u00a0» n’est pas disponible\u00a0: {reason}"
    ),
    "The local inference server is not reachable": ("Le serveur d’inférence local est injoignable"),
    "The local inference server returned an unexpected answer": (
        "Le serveur d’inférence local a renvoyé une réponse inattendue"
    ),
    "Model '{model}' is not installed on the local inference server": (
        "Le modèle «\u00a0{model}\u00a0» n’est pas installé sur le serveur d’inférence local"
    ),
    "OpenAI rejected the API key": "OpenAI a refusé la clé d’API",
    "OpenAI model '{model}' is not available to this API key": (
        "Le modèle OpenAI «\u00a0{model}\u00a0» n’est pas disponible pour cette clé d’API"
    ),
    "OpenAI rate limit reached": "Limite de requêtes OpenAI atteinte",
    "OpenAI did not answer in time": "OpenAI n’a pas répondu à temps",
    "Could not reach OpenAI": "Impossible de joindre OpenAI",
    "OpenAI returned a server error": "OpenAI a renvoyé une erreur de serveur",
    "OpenAI rejected the request (HTTP {status})": "OpenAI a refusé la requête (HTTP {status})",
    "OpenAI request failed ({kind})": "La requête OpenAI a échoué ({kind})",
    "Transcript line {index}: {problem}": "Ligne {index} de la transcription\u00a0: {problem}",
    "Transcript line {index} is out of order": (
        "La ligne {index} de la transcription n’est pas dans l’ordre"
    ),
    "The transcript contains no spoken words": "La transcription ne contient aucune parole",
    "The transcript needs more than {n} analysis windows": (
        "La transcription demande plus de {n} fenêtres d’analyse"
    ),
    # --- Short editing (api/clip_edits.py, services/clip_edit) ------------------------------
    "Edit is not ready": "Le montage n’est pas prêt",
    "Edit file not found": "Fichier du montage introuvable",
    "Generate the clip before editing it": "Générez le clip avant de le modifier",
    "Effects are not available on this server": (
        "Les effets ne sont pas disponibles sur ce serveur"
    ),
    "Analyze the framing of this clip before rendering a smart reframe": (
        "Analysez le cadrage de ce clip avant de lancer le rendu d’un recadrage intelligent"
    ),
    "Text overlays are not available on this server": (
        "Les textes à l’écran ne sont pas disponibles sur ce serveur"
    ),
    "This caption style's font is not installed on this server; choose another style": (
        "La police de ce style de sous-titres n’est pas installée sur ce serveur\u00a0; "
        "choisissez un autre style"
    ),
    "Generate word timing for this clip first, or choose phrase timing": (
        "Générez d’abord la synchronisation des mots de ce clip, ou choisissez la "
        "synchronisation par phrase"
    ),
    "Captions need a completed transcript for this video": (
        "Les sous-titres nécessitent une transcription terminée de cette vidéo"
    ),
    "Captions are not available on this server": (
        "Les sous-titres ne sont pas disponibles sur ce serveur"
    ),
    "Choose background music from this project's audio": (
        "Choisissez la musique de fond parmi les sons de ce projet"
    ),
    "The music start is after the end of the track": (
        "Le début de la musique se situe après la fin du morceau"
    ),
    "Choose sound effects from this project's audio": (
        "Choisissez les effets sonores parmi les sons de ce projet"
    ),
    "A sound effect starts after the end of the clip": (
        "Un effet sonore commence après la fin du clip"
    ),
    "Visual elements are not available on this server": (
        "Les visuels ne sont pas disponibles sur ce serveur"
    ),
    "Brand logos are not available on this server": (
        "Les logos de marque ne sont pas disponibles sur ce serveur"
    ),
    "The brand logo is no longer one of your images; choose another logo in Brand Studio, or "
    "remove the branding from this Short": (
        "Le logo de la marque ne fait plus partie de vos images\u00a0; choisissez un autre logo "
        "dans le Studio de marque, ou retirez la marque de ce Short"
    ),
    "The last render of these settings failed; use the retry endpoint": (
        "Le dernier rendu de ces réglages a échoué\u00a0; relancez-le"
    ),
    "Only a failed or stalled edit can be retried": (
        "Seul un montage échoué ou bloqué peut être relancé"
    ),
    "This edit has been retried too many times": "Ce montage a été relancé trop de fois",
    # edit configuration (services/clip_edit/config.py)
    "Manual crop needs a focal point (x and y between 0 and 1)": (
        "Le recadrage manuel nécessite un point focal (x et y entre 0 et 1)"
    ),
    "The focal point must lie inside the frame (0 to 1)": (
        "Le point focal doit se trouver dans l’image (de 0 à 1)"
    ),
    "hook_enabled must be a boolean": "hook_enabled doit être un booléen",
    "captions_enabled must be a boolean": "captions_enabled doit être un booléen",
    "Smart reframe needs a completed framing analysis": (
        "Le recadrage intelligent nécessite une analyse du cadrage terminée"
    ),
    "The hook and the captions cannot share the same position": (
        "L’accroche et les sous-titres ne peuvent pas occuper la même position"
    ),
    "This caption style needs word timing; generate word sync first": (
        "Ce style de sous-titres nécessite la synchronisation des mots\u00a0; générez-la d’abord"
    ),
    "Word-synced captions need a completed word timing track": (
        "Les sous-titres synchronisés mot à mot nécessitent une synchronisation des mots terminée"
    ),
    "Unsupported edit configuration version": (
        "Version de configuration du montage non prise en charge"
    ),
    # opening hook (services/clip_edit/hook.py)
    "The hook needs some text": "L’accroche a besoin d’un texte",
    "The hook can be at most {n} characters": "L’accroche ne peut pas dépasser {n} caractères",
    "The hook duration must be a number of seconds": (
        "La durée de l’accroche doit être un nombre de secondes"
    ),
    "The hook shows for {low:g}–{high:g} seconds": (
        "L’accroche s’affiche pendant {low:g} à {high:g} secondes"
    ),
    "The hook text does not fit": "Le texte de l’accroche ne tient pas à l’écran",
    "The hook text is too long to fit on screen; shorten it": (
        "Le texte de l’accroche est trop long pour l’écran\u00a0; raccourcissez-le"
    ),
    # handle tag (services/clip_edit/handle.py)
    "The handle tag must be an object": "Le pseudo doit être un objet",
    "Unknown handle tag option": "Option de pseudo inconnue",
    "The handle must be text": "Le pseudo doit être du texte",
    "Type your handle": "Saisissez votre pseudo",
    "A handle has at most {n} characters": "Un pseudo compte au maximum {n} caractères",
    "A handle has only letters, digits, dots, dashes and underscores": (
        "Un pseudo ne contient que des lettres, des chiffres, des points, des tirets et des "
        "tirets bas"
    ),
    "Unsupported handle tag version": "Version de pseudo non prise en charge",
    # cuts (services/clip_edit/cuts.py)
    "Cuts must be a list of [start, end] ranges": (
        "Les coupes doivent être une liste de plages [début, fin]"
    ),
    "A Short can leave out at most {n} parts": "Un Short peut retirer au maximum {n} passages",
    "Each cut is a [start, end] pair": "Chaque coupe est une paire [début, fin]",
    "Cut times must be numbers of seconds": (
        "Les temps de coupe doivent être des nombres de secondes"
    ),
    "A cut must end after it starts, inside the clip": (
        "Une coupe doit se terminer après son début, à l’intérieur du clip"
    ),
    "A cut ends after the end of the clip": "Une coupe se termine après la fin du clip",
    "Leave at least one second of the clip": "Gardez au moins une seconde du clip",
    "Unsupported cuts version": "Version des coupes non prise en charge",
    # hook clip (services/clip_edit/teaser.py)
    "The teaser must be an object": "L’extrait d’ouverture doit être un objet",
    "The teaser's times must be numbers of seconds": (
        "Les temps de l’extrait d’ouverture doivent être des nombres de secondes"
    ),
    "The teaser must end after it starts, inside the clip": (
        "L’extrait d’ouverture doit se terminer après son début, à l’intérieur du clip"
    ),
    "A teaser lasts {low:g} to {high:g} seconds": (
        "Un extrait d’ouverture dure de {low:g} à {high:g} secondes"
    ),
    "The teaser ends after the end of the clip": (
        "L’extrait d’ouverture se termine après la fin du clip"
    ),
    "Unsupported teaser version": "Version de l’extrait d’ouverture non prise en charge",
    # effects (services/clip_edit/effects.py)
    "{what} must be a number": "«\u00a0{what}\u00a0» doit être un nombre",
    "{what} must lie inside the frame (0 to 1)": (
        "«\u00a0{what}\u00a0» doit se trouver dans l’image (de 0 à 1)"
    ),
    "Each effect must be an object": "Chaque effet doit être un objet",
    "Unknown effect": "Effet inconnu",
    "A flash's time": "Instant du flash",
    "A flash must be inside the Short": "Un flash doit se trouver dans le Short",
    "An effect's start": "Début de l’effet",
    "An effect's end": "Fin de l’effet",
    "An effect must end after it starts, inside the Short": (
        "Un effet doit se terminer après son début, à l’intérieur du Short"
    ),
    "A zoom lasts at least {n:g} seconds": "Un zoom dure au moins {n:g} secondes",
    "A zoom level": "Niveau de zoom",
    "A zoom level is between {low:g}× and {high:g}×": (
        "Un niveau de zoom est compris entre {low:g}× et {high:g}×"
    ),
    "Unknown zoom style": "Style de zoom inconnu",
    "The zoom point": "Point du zoom",
    "A shake lasts {low:g} to {high:g} seconds": (
        "Un tremblement dure de {low:g} à {high:g} secondes"
    ),
    "Unknown shake strength": "Intensité de tremblement inconnue",
    "Effects must be a list": "Les effets doivent être une liste",
    "A Short can have at most {n} effects": "Un Short peut avoir au maximum {n} effets",
    "Zooms cannot overlap": "Les zooms ne peuvent pas se chevaucher",
    "Shakes cannot overlap": "Les tremblements ne peuvent pas se chevaucher",
    "Unsupported effects version": "Version des effets non prise en charge",
    "An effect starts after the end of the Short": "Un effet commence après la fin du Short",
    "An effect runs past the end of the Short": "Un effet dépasse la fin du Short",
    "A frame rate is needed for effects": "Les effets nécessitent une fréquence d’images",
    # facecam layouts (services/clip_edit/facecam.py)
    "Box positions must be numbers between 0 and 1": (
        "Les positions des cadres doivent être des nombres entre 0 et 1"
    ),
    "The {name} box is missing": "Le cadre «\u00a0{name}\u00a0» est manquant",
    "The {name} box is too small": "Le cadre «\u00a0{name}\u00a0» est trop petit",
    "The {name} box must lie inside the frame": (
        "Le cadre «\u00a0{name}\u00a0» doit se trouver dans l’image"
    ),
    "The {name} box does not have this layout's shape": (
        "Le cadre «\u00a0{name}\u00a0» n’a pas la forme de cette disposition"
    ),
    "facecam": "caméra",
    "main": "principal",
    "Facecam layouts need a facecam box and a main box": (
        "Les dispositions avec caméra nécessitent un cadre «\u00a0caméra\u00a0» et un cadre "
        "«\u00a0principal\u00a0»"
    ),
    "Unsupported facecam boxes version": "Version des cadres de caméra non prise en charge",
    "The clip's size is unknown": "La taille du clip est inconnue",
    # caption extras (services/clip_edit/caption_look.py)
    "The caption look must be an object": "L’apparence des sous-titres doit être un objet",
    "The caption size must be small, medium or large": (
        "La taille des sous-titres doit être petite, moyenne ou grande"
    ),
    "hide_punctuation must be a boolean": "hide_punctuation doit être un booléen",
    "Big words must be a list of word positions": (
        "Les mots en grand doivent être une liste de positions de mots"
    ),
    "A Short can have at most {n} big words": "Un Short peut avoir au maximum {n} mots en grand",
    "A big word must be a position in the word timing": (
        "Un mot en grand doit être une position dans la synchronisation des mots"
    ),
    "Big words need a word timing track": (
        "Les mots en grand nécessitent une synchronisation des mots"
    ),
    "Big words need word-synced captions": (
        "Les mots en grand nécessitent des sous-titres synchronisés mot à mot"
    ),
    "Unsupported caption look version": (
        "Version de l’apparence des sous-titres non prise en charge"
    ),
    # caption corrections (services/clip_edit/corrections.py)
    "A correction must be text": "Une correction doit être du texte",
    "A correction cannot be empty": "Une correction ne peut pas être vide",
    "A correction has at most {n} characters": "Une correction compte au maximum {n} caractères",
    "A correction cannot contain control characters": (
        "Une correction ne peut pas contenir de caractères de contrôle"
    ),
    "Corrections must be an object": "Les corrections doivent être un objet",
    "Corrections must list words": "Les corrections doivent lister des mots",
    "A Short can correct at most {n} words": "Un Short peut corriger au maximum {n} mots",
    "Corrections need a word timing track": (
        "Les corrections nécessitent une synchronisation des mots"
    ),
    "Each correction is a word and its text": "Chaque correction est un mot et son texte",
    "A corrected word must be a position in the word timing": (
        "Un mot corrigé doit être une position dans la synchronisation des mots"
    ),
    "Unsupported corrections version": "Version des corrections non prise en charge",
    "A corrected word ends after the clip": "Un mot corrigé se termine après le clip",
    "A corrected word has no valid timing": "Un mot corrigé n’a pas de minutage valide",
    # censor (services/clip_edit/censor.py)
    "Censor needs a sound, a word timing track and words": (
        "La censure nécessite un son, une synchronisation des mots et des mots"
    ),
    "Censored words are a list of word positions": (
        "Les mots censurés sont une liste de positions de mots"
    ),
    "A Short can censor at most {n} words": "Un Short peut censurer au maximum {n} mots",
    "Censored words are positions in the word timing": (
        "Les mots censurés sont des positions dans la synchronisation des mots"
    ),
    "Censoring needs the clip's word timing": (
        "La censure nécessite la synchronisation des mots du clip"
    ),
    "Nothing is censored": "Rien n’est censuré",
    "Unsupported censor version": "Version de la censure non prise en charge",
    "Invalid censor range": "Plage de censure non valide",
    "A censored word ends after the clip": "Un mot censuré se termine après le clip",
    "A censored word has no valid timing": "Un mot censuré n’a pas de minutage valide",
    # word timing for captions (services/clip_edit/dynamic_text.py)
    "The word timing of the censored words is not available; generate it again": (
        "La synchronisation des mots censurés n’est pas disponible\u00a0; générez-la de nouveau"
    ),
    "A censored word is not in this clip's word timing": (
        "Un mot censuré ne fait pas partie de la synchronisation des mots de ce clip"
    ),
    "The word timing of the corrected words is not available; generate it again": (
        "La synchronisation des mots corrigés n’est pas disponible\u00a0; générez-la de nouveau"
    ),
    "A corrected word is not in this clip's word timing": (
        "Un mot corrigé ne fait pas partie de la synchronisation des mots de ce clip"
    ),
    "The word timing for these captions is not available; generate it again": (
        "La synchronisation des mots de ces sous-titres n’est pas disponible\u00a0; "
        "générez-la de nouveau"
    ),
    "The word timing for these captions is not valid": (
        "La synchronisation des mots de ces sous-titres n’est pas valide"
    ),
    "The word timing of the big words is not available; generate it again": (
        "La synchronisation des mots en grand n’est pas disponible\u00a0; générez-la de nouveau"
    ),
    "Big words need word-synced captions from the same word timing": (
        "Les mots en grand nécessitent des sous-titres synchronisés mot à mot issus de la même "
        "synchronisation des mots"
    ),
    "A big word is not in this clip's word timing": (
        "Un mot en grand ne fait pas partie de la synchronisation des mots de ce clip"
    ),
    # brand on a Short (services/clip_edit/brand.py)
    "The {name} is missing": "Il manque «\u00a0{name}\u00a0»",
    "The {name} can be at most {maximum} characters": (
        "«\u00a0{name}\u00a0» ne peut pas dépasser {maximum} caractères"
    ),
    "brand name": "nom de la marque",
    "end-card line": "phrase de l’écran de fin",
    "The logo must be one of your images": "Le logo doit être l’une de vos images",
    "The end card lasts 1 to 3 seconds": "L’écran de fin dure de 1 à 3 secondes",
    "The brand settings are not valid": "Les réglages de la marque ne sont pas valides",
    "Unsupported brand settings version": "Version des réglages de marque non prise en charge",
    # --- visuals (services/visuals) -----------------------------------------------------------
    "{name} must be a number": "«\u00a0{name}\u00a0» doit être un nombre",
    "{name} must be a finite number": "«\u00a0{name}\u00a0» doit être un nombre fini",
    "{name} must not be negative": "«\u00a0{name}\u00a0» ne doit pas être négatif",
    "Unsupported {name}": "Valeur non prise en charge pour «\u00a0{name}\u00a0»",
    "Each visual needs a visual asset id": "Chaque visuel a besoin d’un identifiant de visuel",
    "Each visual must be an object": "Chaque visuel doit être un objet",
    "visual mode": "mode du visuel",
    "Visual start": "Début du visuel",
    "Visual end": "Fin du visuel",
    "A visual must last at least {n:g} seconds": "Un visuel doit durer au moins {n:g} secondes",
    "Video start": "Début dans la vidéo",
    "loop must be true or false": "loop doit valoir vrai ou faux",
    "fit": "ajustement",
    "position": "emplacement",
    "size": "taille",
    "Picture-in-picture goes in a corner": "L’incrustation se place dans un coin",
    "Only overlays can fill the frame": "Seules les superpositions peuvent remplir l’image",
    "Opacity": "Opacité",
    "Opacity must be between {low:g} and {high:g}": (
        "L’opacité doit être comprise entre {low:g} et {high:g}"
    ),
    "transition": "type de transition",
    "Fade length": "Durée du fondu",
    "A fade lasts between {low:g} and {high:g} seconds": (
        "Un fondu dure entre {low:g} et {high:g} secondes"
    ),
    "A fade cannot be longer than half the visual": (
        "Un fondu ne peut pas durer plus de la moitié du visuel"
    ),
    "visuals must be an object": "visuals doit être un objet",
    "visuals.elements must be a list": "visuals.elements doit être une liste",
    "An edit can have at most {n} visuals": "Un montage peut avoir au maximum {n}\u00a0visuels",
    "cutaways": "plans de coupe",
    "picture-in-picture or overlay visuals": "visuels en incrustation ou en superposition",
    "Two {label} cannot overlap; adjust their timing": (
        "Deux {label} ne peuvent pas se chevaucher\u00a0; ajustez leur minutage"
    ),
    "Unsupported visuals configuration version": (
        "Version de configuration des visuels non prise en charge"
    ),
    "Choose visuals from this project's visual assets": (
        "Choisissez des visuels parmi ceux de ce projet"
    ),
    "A visual ends after the end of the clip": "Un visuel se termine après la fin du clip",
    "Images have no video start or loop": (
        "Les images n’ont ni début dans la vidéo ni lecture en boucle"
    ),
    "Overlays use images or transparent videos; use picture-in-picture for a video": (
        "Les superpositions utilisent des images ou des vidéos transparentes\u00a0; utilisez "
        "l’incrustation pour une vidéo"
    ),
    "The video start is after the end of the video": (
        "Le début dans la vidéo se situe après la fin de la vidéo"
    ),
    "This video is shorter than the visual: shorten the visual, start earlier in the video, "
    "or turn on loop": (
        "Cette vidéo est plus courte que le visuel\u00a0: raccourcissez le visuel, commencez "
        "plus tôt dans la vidéo, ou activez la lecture en boucle"
    ),
    # --- sound (services/audio_mix, audio_assets.py, api/audio_assets.py) ------------------
    "{name} must be between {low:g} and {high:g} dB": (
        "«\u00a0{name}\u00a0» doit être compris entre {low:g} et {high:g} dB"
    ),
    "{name} must be between 0 seconds": "«\u00a0{name}\u00a0» doit être positif ou nul",
    "{name} must be between 0 and {maximum:g} seconds": (
        "«\u00a0{name}\u00a0» doit être compris entre 0 et {maximum:g} secondes"
    ),
    "{name} must be an audio asset id": ("«\u00a0{name}\u00a0» doit être un identifiant de son"),
    "{name} must be true or false": "«\u00a0{name}\u00a0» doit valoir vrai ou faux",
    "music must be an object": "music doit être un objet",
    "Music volume": "Volume de la musique",
    "Music start": "Début de la musique",
    "Fade in": "Fondu d’entrée",
    "Fade out": "Fondu de sortie",
    "Each sound effect must be an object": "Chaque effet sonore doit être un objet",
    "Sound effect time": "Instant de l’effet sonore",
    "Effect volume": "Volume de l’effet",
    "audio must be an object": "audio doit être un objet",
    "sfx must be a list": "sfx doit être une liste",
    "An edit can have at most {n} sound effects": (
        "Un montage peut avoir au maximum {n}\u00a0effets sonores"
    ),
    "Original volume": "Volume d’origine",
    "Unsupported audio configuration version": (
        "Version de configuration audio non prise en charge"
    ),
    "Audio not found": "Son introuvable",
    "Audio file is missing": "Le fichier audio est introuvable",
    "This audio is used by {n} edit; delete those edits first": (
        "Ce son est utilisé par {n}\u00a0montage\u00a0; supprimez d’abord ce montage"
    ),
    "This audio is used by {n} edits; delete those edits first": (
        "Ce son est utilisé par {n}\u00a0montages\u00a0; supprimez d’abord ces montages"
    ),
    "Unsupported audio type. Use one of: {types}": (
        "Type de fichier audio non pris en charge. Utilisez l’un de ceux-ci\u00a0: {types}"
    ),
    "The file's content type does not match its extension": (
        "Le type de contenu du fichier ne correspond pas à son extension"
    ),
    "The file's contents do not match its extension": (
        "Le contenu du fichier ne correspond pas à son extension"
    ),
    "This file contains video. Upload an audio file": (
        "Ce fichier contient de la vidéo. Importez un fichier audio"
    ),
    "The file does not contain an audio stream": "Le fichier ne contient pas de piste audio",
    "This audio codec is not supported": "Ce codec audio n’est pas pris en charge",
    "The audio could not be read (no duration or format)": (
        "Le son n’a pas pu être lu (ni durée ni format)"
    ),
    "The audio file could not be read": "Le fichier audio n’a pas pu être lu",
    "The audio file could not be decoded": "Le fichier audio n’a pas pu être décodé",
    "Reading the audio took too long": "La lecture du son a pris trop de temps",
    "The uploaded file is empty": "Le fichier importé est vide",
    "Sound effects can be at most {duration} long": (
        "Les effets sonores peuvent durer au maximum {duration}"
    ),
    "Audio files can be at most {duration} long": (
        "Les fichiers audio peuvent durer au maximum {duration}"
    ),
    # --- word timing (api/caption_tracks.py) --------------------------------------------------
    "Caption track not found": "Synchronisation des mots introuvable",
    "Generate the clip before timing captions": (
        "Générez le clip avant de synchroniser les sous-titres"
    ),
    "Word timing is not available on this server": (
        "La synchronisation des mots n’est pas disponible sur ce serveur"
    ),
    "The caption timing queue is unavailable. Try again in a moment.": (
        "La file de synchronisation des sous-titres est indisponible. Réessayez dans un instant."
    ),
    "The last word timing failed; use the retry endpoint": (
        "La dernière synchronisation des mots a échoué\u00a0; relancez-la"
    ),
    "No word timing yet": "Pas encore de synchronisation des mots",
    "The word timing is not complete": "La synchronisation des mots n’est pas terminée",
    "Only a failed or stalled word timing can be retried": (
        "Seule une synchronisation des mots échouée ou bloquée peut être relancée"
    ),
    "This word timing has been retried too many times": (
        "Cette synchronisation des mots a été relancée trop de fois"
    ),
    # --- B-roll (api/broll.py) ------------------------------------------------------------------
    "Analysis not found": "Analyse introuvable",
    "Suggestion not found": "Suggestion introuvable",
    "Generate the clip before asking for B-roll": (
        "Générez le clip avant de demander des plans de coupe"
    ),
    "B-roll suggestions need a completed transcript for this video": (
        "Les suggestions de plans de coupe nécessitent une transcription terminée de cette vidéo"
    ),
    "The suggestion queue is unavailable. Try again in a moment.": (
        "La file des suggestions est indisponible. Réessayez dans un instant."
    ),
    "The last suggestion run failed; use the retry endpoint": (
        "Les dernières suggestions ont échoué\u00a0; relancez-les"
    ),
    "Suggestions are still being made; wait for them before regenerating": (
        "Les suggestions sont en cours\u00a0; attendez-les avant d’en demander de nouvelles"
    ),
    "The suggestions are not ready yet": "Les suggestions ne sont pas encore prêtes",
    "Only a failed or stalled suggestion run can be retried": (
        "Seules des suggestions échouées ou bloquées peuvent être relancées"
    ),
    "This suggestion run has been retried too many times": (
        "Ces suggestions ont été relancées trop de fois"
    ),
    # --- Auto Edit (api/auto_edit.py, schemas/auto_edit.py) ---------------------------------
    "Plan not found": "Plan introuvable",
    "Generate the clip before using Auto Edit": ("Générez le clip avant d’utiliser Montage auto"),
    "Choose music from this project's audio": "Choisissez la musique parmi les sons de ce projet",
    "The planning queue is unavailable. Try again in a moment.": (
        "La file de Montage auto est indisponible. Réessayez dans un instant."
    ),
    "The last plan for these inputs failed; use the retry endpoint": (
        "Le dernier plan pour ces réglages a échoué\u00a0; relancez-le"
    ),
    "Only a failed or stalled plan can be retried": (
        "Seul un plan échoué ou bloqué peut être relancé"
    ),
    "This plan has been retried too many times": "Ce plan a été relancé trop de fois",
    "This plan is still being made; wait for it before trying another": (
        "Ce plan est encore en préparation\u00a0; attendez-le avant d’en essayer un autre"
    ),
    "This plan's version was deleted; open its settings in the editor instead": (
        "La version de ce plan a été supprimée\u00a0; ouvrez plutôt ses réglages dans l’éditeur"
    ),
    "Only a ready plan can be applied": "Seul un plan prêt peut être appliqué",
    "This plan can no longer be applied; try another plan": (
        "Ce plan ne peut plus être appliqué\u00a0; essayez-en un autre"
    ),
    "Choose a recipe or a template": "Choisissez un style ou un modèle",
    # --- brands and templates (api/brand.py, services/branding) -----------------------------
    "A brand needs a name": "Une marque a besoin d’un nom",
    "A brand needs a primary colour": "Une marque a besoin d’une couleur principale",
    "A template needs a name": "Un modèle a besoin d’un nom",
    "Brand not found": "Marque introuvable",
    "Template not found": "Modèle introuvable",
    "Give the brand a name of 1–{n} characters": (
        "Donnez à la marque un nom de 1 à {n} caractères"
    ),
    "The end-card line can be at most {n} characters": (
        "La phrase de l’écran de fin ne peut pas dépasser {n} caractères"
    ),
    "That logo image was not found": "Cette image de logo est introuvable",
    "A logo must be an image (PNG, WebP or JPEG), not a video": (
        "Un logo doit être une image (PNG, WebP ou JPEG), pas une vidéo"
    ),
    "The logo goes in one of the four corners": "Le logo se place dans l’un des quatre coins",
    "The logo size is small, medium or large": ("La taille du logo est petite, moyenne ou grande"),
    "You already have a brand with that name": "Vous avez déjà une marque de ce nom",
    "Another change to your brands happened at the same time": (
        "Une autre modification de vos marques a eu lieu au même moment"
    ),
    "You can have up to {n} brands": "Vous pouvez avoir jusqu’à {n} marques",
    "Colours are hex values like #FF3A72": (
        "Les couleurs sont des valeurs hexadécimales comme #FF3A72"
    ),
    "Give the template a name of 1–{n} characters": (
        "Donnez au modèle un nom de 1 à {n} caractères"
    ),
    "Unknown starting style": "Style de départ inconnu",
    "You already have a template with that name": "Vous avez déjà un modèle de ce nom",
    "Another change to your templates happened at the same time": (
        "Une autre modification de vos modèles a eu lieu au même moment"
    ),
    "You can have up to {n} templates": "Vous pouvez avoir jusqu’à {n} modèles",
    "“{name}” can't be used as it is; open it in Brand Studio and save it again": (
        "«\u00a0{name}\u00a0» ne peut pas être utilisé tel quel\u00a0; ouvrez-le dans le Studio "
        "de marque et enregistrez-le de nouveau"
    ),
    "Unknown template setting": "Réglage de modèle inconnu",
    "Unsupported template version": "Version de modèle non prise en charge",
    "{name} must be a number of seconds": "«\u00a0{name}\u00a0» doit être un nombre de secondes",
    "{name} must be between {low:g} and {high:g} seconds": (
        "«\u00a0{name}\u00a0» doit être compris entre {low:g} et {high:g} secondes"
    ),
    "Captions": "Sous-titres",
    "Opening hook": "Accroche d’ouverture",
    "End card": "Écran de fin",
    "framing": "cadrage",
    "caption style": "style de sous-titres",
    "caption position": "position des sous-titres",
    "hook style": "style d’accroche",
    "hook position": "position de l’accroche",
    "The hook": "L’accroche",
    "B-roll amount": "quantité de plans de coupe",
    "music level": "niveau de la musique",
    "ducking": "atténuation sous la voix",
    "Sound effects": "Effets sonores",
    "Loudness": "Volume sonore",
    "Logo": "Logo de la marque",
    "The end card": "L’écran de fin",
    # Morocco formats (services/branding/market_starters.py): curated, never "trending"
    "Morocco Vox Pop": "Micro-trottoir Maroc",
    "Street interviews and quick answers: faces kept in frame, big readable captions for "
    "Darija, French or mixed speech, a question as the opening, no B-roll over the people.": (
        "Interviews de rue et réponses rapides\u00a0: visages gardés dans le cadre, grands "
        "sous-titres lisibles pour la darija, le français ou un mélange des deux, une question "
        "en accroche, aucun plan de coupe sur les personnes."
    ),
    "Darija Reaction": "Réaction en darija",
    "Reactions and hot takes: the active word emphasised, a short punchy opening and room for "
    "one sound effect.": (
        "Réactions et avis tranchés\u00a0: le mot prononcé mis en valeur, une accroche courte "
        "et percutante, et la place pour un effet sonore."
    ),
    "Local Storytime": "Histoire locale",
    "A story told at its own pace: calm captions, a minimal opening and B-roll from your own "
    "visuals where it helps.": (
        "Une histoire racontée à son rythme\u00a0: des sous-titres sobres, une accroche "
        "minimale et des plans de coupe tirés de vos propres visuels là où ils aident."
    ),
    "Lesson / Explainer": "Leçon / Explication",
    "Tips and explanations: boxed captions that stay readable in Arabic script and Latin "
    "letters, a clear opening and at most one visual.": (
        "Conseils et explications\u00a0: des sous-titres encadrés qui restent lisibles en "
        "écriture arabe comme en lettres latines, une accroche claire et au plus un visuel."
    ),
    "Morocco Product Showcase": "Vitrine produit Maroc",
    "A product or a shop: the whole frame kept (fit), your logo and an end card, and your own "
    "product visuals.": (
        "Un produit ou une boutique\u00a0: l’image entière conservée (ajustée), votre logo et "
        "un écran de fin, et vos propres visuels du produit."
    ),
    "Food & Place Review": "Avis cuisine et lieux",
    "A café, a dish or a place: the story first, B-roll from your own footage of it, and a "
    "warm music bed under your voice when you pick music.": (
        "Un café, un plat ou un lieu\u00a0: l’histoire d’abord, des plans de coupe tirés de vos "
        "propres images, et une musique chaleureuse sous votre voix quand vous en choisissez une."
    ),
    "Clean Talking Head": "Face caméra épuré",
    "Just you and your words: minimal captions, no opening overlay, no B-roll, no effects.": (
        "Vous et vos mots, simplement\u00a0: des sous-titres minimaux, aucun texte d’ouverture, "
        "aucun plan de coupe, aucun effet."
    ),
    # --- Ask PeakSift (api/copilot.py) --------------------------------------------------------
    "Ask PeakSift is turned off": "Demander à PeakSift est désactivé",
    "Write a question first": "Écrivez d’abord une question",
    "Questions can be up to {n} characters": (
        "Les questions peuvent compter jusqu’à {n} caractères"
    ),
    "PeakSift is still answering your last question here.": (
        "PeakSift répond encore à votre dernière question ici."
    ),
    "This conversation was cleared while PeakSift was answering.": (
        "Cette conversation a été effacée pendant que PeakSift répondait."
    ),
    "Action not found": "Action introuvable",
    # === Errors: uploads, visuals, library, projects, publishing, analytics, transcription ===
    # --- not found / generic -------------------------------------------------------------
    "File not found": "Fichier introuvable",
    "Video not found": "Vidéo introuvable",
    "Video file not found": "Fichier vidéo introuvable",
    "Edit not found": "Version introuvable",
    "Short not found": "Short introuvable",
    "Insight not found": "Enseignement introuvable",
    "Archive not found": "Archive introuvable",
    "Publish job not found": "Publication introuvable",
    "Visual not found": "Visuel introuvable",
    "Visual file is missing": "Le fichier du visuel est manquant",
    "Thumbnail is missing": "La miniature est manquante",
    "Try again": "Réessayer",
    "Unknown market": "Marché inconnu",
    "Unknown content language": "Langue du contenu inconnue",
    "Unknown hook language": "Langue d’accroche inconnue",
    "Unknown platform": "Plateforme inconnue",
    "Unknown category": "Catégorie inconnue",
    "Type the project's exact name to confirm deletion": (
        "Saisissez le nom exact du projet pour confirmer la suppression"
    ),
    "The job queue was unavailable; retry in a moment": (
        "La file d’attente des tâches était indisponible\u00a0; réessayez dans un instant"
    ),
    # --- uploads -------------------------------------------------------------------------
    "Unsupported file type. Use one of: {allowed}": (
        "Type de fichier non pris en charge. Utilisez l’un de ceux-ci\u00a0: {allowed}"
    ),
    "File is too large. The maximum is {mb} MB": (
        "Le fichier est trop volumineux. La taille maximale est de {mb}\u00a0Mo"
    ),
    "{size} GB": "{size}\u00a0Go",
    "{size} MB": "{size}\u00a0Mo",
    "{size} KB": "{size}\u00a0Ko",
    "Your storage is full ({used} of {total}). Delete Shorts, files or projects you no longer "
    "need to make room.": (
        "Votre espace de stockage est plein ({used} sur {total}). Supprimez les Shorts, fichiers "
        "ou projets dont vous n’avez plus besoin pour libérer de la place."
    ),
    "This file is larger than the {free} you have left. Delete Shorts, files or projects you no "
    "longer need to make room.": (
        "Ce fichier dépasse les {free} qu’il vous reste. Supprimez les Shorts, fichiers ou projets "
        "dont vous n’avez plus besoin pour libérer de la place."
    ),
    # --- visuals -------------------------------------------------------------------------
    "The image is too small (at least {n} pixels)": (
        "L’image est trop petite (au moins {n}\u00a0pixels)"
    ),
    "The image is too narrow to place in a short": (
        "L’image est trop étroite pour être placée dans un Short"
    ),
    "The image is too large (at most {megapixels} megapixels)": (
        "L’image est trop grande ({megapixels}\u00a0mégapixels au maximum)"
    ),
    "The video is too small (at least {n} pixels)": (
        "La vidéo est trop petite (au moins {n}\u00a0pixels)"
    ),
    "The video is too narrow to place in a short": (
        "La vidéo est trop étroite pour être placée dans un Short"
    ),
    "The video is too large (at most {megapixels} megapixels)": (
        "La vidéo est trop grande ({megapixels}\u00a0mégapixels au maximum)"
    ),
    "The video resolution is too high (at most {megapixels} megapixels)": (
        "La résolution de la vidéo est trop élevée ({megapixels}\u00a0mégapixels au maximum)"
    ),
    "Animated images are not supported": "Les images animées ne sont pas prises en charge",
    "The image is too large to process": "L’image est trop grande pour être traitée",
    "The file is not a readable image of its type": (
        "Le fichier n’est pas une image lisible de ce type"
    ),
    "The file does not contain a video stream": "Le fichier ne contient pas de flux vidéo",
    "This video codec is not supported": "Ce codec vidéo n’est pas pris en charge",
    "The video has no usable picture size": "La vidéo n’a pas de dimensions d’image utilisables",
    "The video has no duration": "La vidéo n’a pas de durée",
    "The video could not be decoded": "La vidéo n’a pas pu être décodée",
    "The video file could not be read": "Le fichier vidéo n’a pas pu être lu",
    "Videos can be at most {limit} seconds long": (
        "Les vidéos peuvent durer au maximum {limit}\u00a0secondes"
    ),
    "The name cannot be empty": "Le nom ne peut pas être vide",
    "The description can be at most {n} characters": (
        "La description ne peut pas dépasser {n} caractères"
    ),
    "A tag can be at most {n} characters": (
        "Un mot-clé peut comporter au maximum {n}\u00a0caractères"
    ),
    "An asset can have at most {n} tags": "Un fichier peut avoir au maximum {n}\u00a0mots-clés",
    "Type what you are looking for": "Saisissez ce que vous cherchez",
    "Visual search is turned off on this server": (
        "La recherche dans les visuels est désactivée sur ce serveur"
    ),
    "Visual analysis failed too many times for this file": (
        "L’analyse visuelle a échoué trop de fois pour ce fichier"
    ),
    "Visual analysis could not start; try again": (
        "L’analyse visuelle n’a pas pu démarrer\u00a0; réessayez"
    ),
    "This visual is used by {n} edit; delete that edit first": (
        "Ce visuel est utilisé par {n}\u00a0version\u00a0; supprimez d’abord cette version"
    ),
    "This visual is used by {n} edits; delete those edits first": (
        "Ce visuel est utilisé par {n}\u00a0versions\u00a0; supprimez d’abord ces versions"
    ),
    "This image is the logo of your brand “{brand}”; choose another logo in Brand Studio first": (
        "Cette image est le logo de votre marque «\u00a0{brand}\u00a0»\u00a0; choisissez d’abord "
        "un autre logo dans le Studio de marque"
    ),
    # --- asset labels (origins and categories) -----------------------------------------
    "Made by you": "Créé par vous",
    "Owned by your company": "Appartient à votre entreprise",
    "Licensed": "Sous licence",
    "Public domain": "Domaine public",
    "CC0 (no rights reserved)": "CC0 (aucun droit réservé)",
    "MIT licence": "Licence MIT",
    "City": "Ville",
    "Street": "Rue",
    "Café": "Café",
    "Food": "Cuisine",
    "Travel": "Voyage",
    "Coast": "Côte",
    "Mountains": "Montagne",
    "Architecture": "Architecture",
    "Beauty": "Beauté",
    "Fashion": "Mode",
    "Business": "Entreprise",
    "Campus": "Campus",
    "Sports atmosphere": "Ambiance sportive",
    "Family & lifestyle": "Famille et style de vie",
    "Café ambience": "Ambiance de café",
    "Street ambience": "Ambiance de rue",
    "Market ambience": "Ambiance de marché",
    "Crowd ambience": "Ambiance de foule",
    "Celebration ambience": "Ambiance de fête",
    "Transition effect": "Effet de transition",
    "Percussion effect": "Effet de percussion",
    "Voice reaction": "Réaction vocale",
    "Choose where this asset comes from": "Indiquez la provenance de ce fichier",
    "Keep the licence note under {n} characters": (
        "La note de licence doit faire moins de {n}\u00a0caractères"
    ),
    "Write down the licence or where you licensed it from": (
        "Indiquez la licence ou la source auprès de laquelle vous l’avez obtenue"
    ),
    "Choose a location from the list": "Choisissez un lieu dans la liste",
    # --- library -------------------------------------------------------------------------
    "The library is not installed here": "La bibliothèque n’est pas installée ici",
    "The PeakSift library is not installed on this server": (
        "La bibliothèque PeakSift n’est pas installée sur ce serveur"
    ),
    # --- find clips ----------------------------------------------------------------------
    "That span does not match the transcript. Search again.": (
        "Ce passage ne correspond pas à la transcription. Relancez la recherche."
    ),
    "That span is not a valid clip length.": "Ce passage n’a pas une durée de clip valide.",
    "Could not keep that moment. Try again.": ("Impossible de garder ce moment. Réessayez."),
    # --- transcription and framing -------------------------------------------------------
    "The transcription queue is unavailable. Try again in a moment.": (
        "La file d’attente de transcription est indisponible. Réessayez dans un instant."
    ),
    "The last transcription failed; use the retry endpoint": (
        "La dernière transcription a échoué\u00a0; relancez-la"
    ),
    "The video must be ready before it can be transcribed": (
        "La vidéo doit être prête avant de pouvoir être transcrite"
    ),
    "No transcription yet": "Pas encore de transcription",
    "Only a failed or stalled transcription can be retried": (
        "Seule une transcription échouée ou bloquée peut être relancée"
    ),
    "The transcript is not available until the transcription has finished": (
        "La transcription n’est disponible qu’une fois terminée"
    ),
    "Generate the clip before framing it": "Générez le clip avant de le cadrer",
    "The clip file is missing; generate the clip again": (
        "Le fichier du clip est introuvable\u00a0; générez de nouveau le clip"
    ),
    "Smart framing is not available on this server": (
        "Le cadrage intelligent n’est pas disponible sur ce serveur"
    ),
    "The analysis queue is unavailable. Try again in a moment.": (
        "La file d’attente d’analyse est indisponible. Réessayez dans un instant."
    ),
    "The last framing analysis failed; use the retry endpoint": (
        "La dernière analyse du cadrage a échoué\u00a0; relancez-la"
    ),
    "No framing analysis yet": "Pas encore d’analyse du cadrage",
    "The framing analysis is not complete": "L’analyse du cadrage n’est pas terminée",
    "Only a failed or stalled analysis can be retried": (
        "Seule une analyse échouée ou bloquée peut être relancée"
    ),
    "This analysis has been retried too many times": ("Cette analyse a été relancée trop de fois"),
    # --- data export ---------------------------------------------------------------------
    "The job queue is unavailable. Try again in a few minutes.": (
        "La file d’attente des tâches est indisponible. Réessayez dans quelques minutes."
    ),
    "This archive has expired. Make a new one.": "Cette archive a expiré. Créez-en une nouvelle.",
    "This archive took too long and was stopped.": (
        "Cette archive prenait trop de temps et a été arrêtée."
    ),
    "PeakSift is busy. Try again in a few minutes.": (
        "PeakSift est occupé. Réessayez dans quelques minutes."
    ),
    "Storage was unavailable. Try again in a few minutes.": (
        "Le stockage était indisponible. Réessayez dans quelques minutes."
    ),
    "The archive could not be made. Try again.": "L’archive n’a pas pu être créée. Réessayez.",
    # --- analytics -----------------------------------------------------------------------
    "Analytics is not enabled on this server": (
        "Les statistiques ne sont pas activées sur ce serveur"
    ),
    "Analytics access is not connected": "L’accès aux statistiques n’est pas connecté",
    "Metrics were refreshed moments ago; try again shortly": (
        "Les chiffres viennent d’être actualisés\u00a0; réessayez dans un moment"
    ),
    "YouTube needs you to reconnect your account": (
        "YouTube vous demande de reconnecter votre compte"
    ),
    "Analytics access is not connected for this YouTube account": (
        "L’accès aux statistiques n’est pas connecté pour ce compte YouTube"
    ),
    "YouTube analytics is not available on this server's Google project": (
        "Les statistiques YouTube ne sont pas disponibles sur le projet Google de ce serveur"
    ),
    "YouTube's daily quota is used up; metrics will resume": (
        "Le quota quotidien de YouTube est épuisé\u00a0; les chiffres reprendront"
    ),
    "YouTube asked us to slow down; metrics will resume": (
        "YouTube nous a demandé de ralentir\u00a0; les chiffres reprendront"
    ),
    "YouTube could not be reached; metrics will resume": (
        "YouTube est injoignable\u00a0; les chiffres reprendront"
    ),
    "YouTube had a problem; metrics will resume": (
        "YouTube a rencontré un problème\u00a0; les chiffres reprendront"
    ),
    "YouTube returned metrics PeakSift could not verify": (
        "YouTube a renvoyé des chiffres que PeakSift n’a pas pu vérifier"
    ),
    "The metrics refresh stopped responding; it will run again": (
        "L’actualisation des chiffres ne répondait plus\u00a0; elle sera relancée"
    ),
    "Connect YouTube to see metrics": "Connectez YouTube pour voir les chiffres",
    "The metrics refresh could not start; it will run again": (
        "L’actualisation des chiffres n’a pas pu démarrer\u00a0; elle sera relancée"
    ),
    "The metrics refresh took too long; it will run again": (
        "L’actualisation des chiffres a pris trop de temps\u00a0; elle sera relancée"
    ),
    "Unexpected error while refreshing metrics; it will run again": (
        "Erreur inattendue pendant l’actualisation des chiffres\u00a0; elle sera relancée"
    ),
    # --- publishing: connections ---------------------------------------------------------
    "YouTube publishing is not enabled on this server": (
        "La publication sur YouTube n’est pas activée sur ce serveur"
    ),
    "YouTube analytics is not enabled on this server": (
        "Les statistiques YouTube ne sont pas activées sur ce serveur"
    ),
    "TikTok publishing is not enabled on this server": (
        "La publication sur TikTok n’est pas activée sur ce serveur"
    ),
    "Instagram publishing is not enabled on this server": (
        "La publication sur Instagram n’est pas activée sur ce serveur"
    ),
    "{platform} publishing is not enabled on this server": (
        "La publication sur {platform} n’est pas activée sur ce serveur"
    ),
    "No YouTube connection": "Aucun compte YouTube connecté",
    "No TikTok connection": "Aucun compte TikTok connecté",
    "No Instagram connection": "Aucun compte Instagram connecté",
    "Reconnect your TikTok account": "Reconnectez votre compte TikTok",
    "Reconnect your TikTok account to publish": "Reconnectez votre compte TikTok pour publier",
    "Reconnect your {platform} account to publish": (
        "Reconnectez votre compte {platform} pour publier"
    ),
    "Connect a TikTok account first": "Connectez d’abord un compte TikTok",
    "Connect a {platform} account first": "Connectez d’abord un compte {platform}",
    "Connect an {platform} account first": "Connectez d’abord un compte {platform}",
    # --- publishing: jobs ----------------------------------------------------------------
    "The publishing queue is unavailable. Try again in a moment.": (
        "La file d’attente de publication est indisponible. Réessayez dans un instant."
    ),
    "This post is no longer waiting for its time": ("Cette publication n’attend plus son heure"),
    "Render the short before publishing it": "Faites le rendu du Short avant de le publier",
    "This Short is already scheduled. Change its time, publish it now or cancel it.": (
        "Ce Short est déjà programmé. Changez son heure, publiez-le maintenant ou annulez-le."
    ),
    "Send a valid range with time zones": "Envoyez une période valide avec fuseaux horaires",
    "A calendar range covers at most {n} days": (
        "Une période du calendrier couvre au maximum {n}\u00a0jours"
    ),
    "This short is already on YouTube; it will not be uploaded again": (
        "Ce Short est déjà sur YouTube\u00a0; il ne sera pas mis en ligne une seconde fois"
    ),
    "This publish has been retried too many times": (
        "Cette publication a été relancée trop de fois"
    ),
    "Only a failed or stalled publish can be retried": (
        "Seule une publication échouée ou bloquée peut être relancée"
    ),
    "Send the time with its time zone": "Envoyez l’heure avec son fuseau horaire",
    "Pick a time at least a few minutes from now, or publish now": (
        "Choisissez une heure dans quelques minutes au moins, ou publiez maintenant"
    ),
    "Pick a time within the next year": "Choisissez une heure dans l’année qui vient",
    "The account was suspended at the scheduled time, so this Short was not published.": (
        "Le compte était suspendu à l’heure prévue\u00a0: ce Short n’a donc pas été publié."
    ),
    "PeakSift was not running at the scheduled time. Publish it now or pick a new time.": (
        "PeakSift ne fonctionnait pas à l’heure prévue. Publiez-le maintenant ou choisissez "
        "une nouvelle heure."
    ),
    "The Short was no longer ready at the scheduled time.": (
        "Le Short n’était plus prêt à l’heure prévue."
    ),
    "Your YouTube account was not connected at the scheduled time. Reconnect it, then publish "
    "this Short.": (
        "Votre compte YouTube n’était pas connecté à l’heure prévue. Reconnectez-le, puis "
        "publiez ce Short."
    ),
    "The short could not be read from storage; retry": (
        "Le Short n’a pas pu être lu depuis le stockage\u00a0; réessayez"
    ),
    "Publishing ran longer than the worker allows; retry to resume": (
        "La publication a duré plus longtemps que permis\u00a0; réessayez pour la reprendre"
    ),
    "Unexpected error while publishing; retry": (
        "Erreur inattendue pendant la publication\u00a0; réessayez"
    ),
    # --- publishing: posting times -------------------------------------------------------
    "Unknown time zone": "Fuseau horaire inconnu",
    "Each posting time needs a weekday and a time": (
        "Chaque horaire de publication a besoin d’un jour et d’une heure"
    ),
    "A weekday is a number from 0 (Monday) to 6 (Sunday)": (
        "Le jour est un nombre de 0 (lundi) à 6 (dimanche)"
    ),
    "A time looks like 19:30": "Une heure s’écrit comme 19:30",
    "Keep at most {n} posting times": "Gardez au maximum {n}\u00a0horaires de publication",
    # --- publishing: what the post says --------------------------------------------------
    "Add a title": "Ajoutez un titre",
    "The title is {n} characters; YouTube allows {limit}": (
        "Le titre fait {n}\u00a0caractères\u00a0; YouTube en autorise {limit}"
    ),
    "The description is {n} bytes; YouTube allows {limit}": (
        "La description fait {n}\u00a0octets\u00a0; YouTube en autorise {limit}"
    ),
    "Use at most {n} tags": "Utilisez au maximum {n}\u00a0tags",
    "Tags cannot be empty": "Les tags ne peuvent pas être vides",
    "A tag cannot contain a comma": "Un tag ne peut pas contenir de virgule",
    "Each tag can appear only once": "Chaque tag ne peut apparaître qu’une fois",
    "The tags total {n} characters; YouTube allows {limit}": (
        "Les tags totalisent {n}\u00a0caractères\u00a0; YouTube en autorise {limit}"
    ),
    "Choose private, unlisted or public": "Choisissez privée, non répertoriée ou publique",
    "YouTube does not accept < or > here": "YouTube n’accepte pas < ou > ici",
    "Remove control characters": "Supprimez les caractères de contrôle",
    "Choose yes or no": "Choisissez oui ou non",
    "Choose who can see this post": "Choisissez qui peut voir cette publication",
    "That visibility is not available for your TikTok account": (
        "Cette visibilité n’est pas disponible pour votre compte TikTok"
    ),
    "Comments are turned off in your TikTok settings": (
        "Les commentaires sont désactivés dans vos paramètres TikTok"
    ),
    "Duets are turned off in your TikTok settings": (
        "Les duos sont désactivés dans vos paramètres TikTok"
    ),
    "Stitches are turned off in your TikTok settings": (
        "Les collages sont désactivés dans vos paramètres TikTok"
    ),
    "Choose your brand, branded content or both": (
        "Choisissez votre marque, un contenu de marque ou les deux"
    ),
    "Branded content cannot be visible only to you": (
        "Un contenu de marque ne peut pas être visible par vous seul"
    ),
    "Confirm TikTok's music usage terms to post": (
        "Acceptez les conditions d’utilisation de la musique de TikTok pour publier"
    ),
    "This Short is longer than the {limit} seconds TikTok allows you": (
        "Ce Short dépasse les {limit}\u00a0secondes que TikTok vous autorise"
    ),
    "A TikTok caption is at most {n} characters": (
        "Une légende TikTok comporte au maximum {n}\u00a0caractères"
    ),
    "The caption is too long to store": "La légende est trop longue pour être enregistrée",
    "An Instagram caption is at most {n} characters": (
        "Une légende Instagram comporte au maximum {n}\u00a0caractères"
    ),
    "Instagram allows at most {n} hashtags": "Instagram autorise au maximum {n}\u00a0hashtags",
    "Instagram allows at most {n} mentions": "Instagram autorise au maximum {n}\u00a0mentions",
    "Instagram Reels last between 3 seconds and 15 minutes": (
        "Les Reels Instagram durent entre 3\u00a0secondes et 15\u00a0minutes"
    ),
    "Instagram accepts Reels up to 300 MB": "Instagram accepte les Reels jusqu’à 300\u00a0Mo",
    "Choose who can see this TikTok post": "Choisissez qui peut voir cette publication TikTok",
    # --- publishing: what the platform said ----------------------------------------------
    "{platform} needs you to reconnect your account": (
        "{platform} vous demande de reconnecter votre compte"
    ),
    "This {platform} account cannot publish videos": (
        "Ce compte {platform} ne peut pas publier de vidéos"
    ),
    "{platform}'s upload quota is used up for today; try tomorrow": (
        "Le quota de mise en ligne de {platform} est épuisé pour aujourd’hui\u00a0; "
        "réessayez demain"
    ),
    "{platform} asked us to slow down; try again in a few minutes": (
        "{platform} nous a demandé de ralentir\u00a0; réessayez dans quelques minutes"
    ),
    "{platform} rejected the title, description or tags": (
        "{platform} a refusé le titre, la description ou les tags"
    ),
    "The upload session expired; retry to start again": (
        "La session de mise en ligne a expiré\u00a0; réessayez pour recommencer"
    ),
    "{platform} could not be reached; try again": "{platform} est injoignable\u00a0; réessayez",
    "{platform} had a problem; try again": "{platform} a rencontré un problème\u00a0; réessayez",
    "{platform} could not process this video": "{platform} n’a pas pu traiter cette vidéo",
    "This YouTube account cannot upload videos (it may need a channel)": (
        "Ce compte YouTube ne peut pas mettre en ligne de vidéos (il lui faut peut-être une chaîne)"
    ),
    "TikTok only lets this app post to private accounts for now. Set your TikTok account to "
    "private, or wait until the app has passed TikTok's review": (
        "Pour l’instant, TikTok ne laisse cette application publier que sur des comptes privés. "
        "Passez votre compte TikTok en privé, ou attendez que l’application ait passé l’examen de "
        "TikTok"
    ),
    "TikTok limits how many people can post through this app each day until it has passed "
    "TikTok's review. Try again tomorrow": (
        "TikTok limite le nombre de personnes pouvant publier chaque jour avec cette application "
        "tant qu’elle n’a pas passé l’examen de TikTok. Réessayez demain"
    ),
    "TikTok's daily posting limit for this account is reached": (
        "La limite quotidienne de publications TikTok de ce compte est atteinte"
    ),
    "That visibility is not available for your TikTok account. Choose another one": (
        "Cette visibilité n’est pas disponible pour votre compte TikTok. Choisissez-en une autre"
    ),
    # === Next steps, strategy, insights, markets, languages and emails ===
    # --- next steps (services/next_action.py) ---------------------------------------------
    "Add your long video": "Ajoutez votre vidéo longue",
    "Upload a recording, stream, podcast or interview to start.": (
        "Importez un enregistrement, un live, un podcast ou une interview pour commencer."
    ),
    "Upload a video": "Importer une vidéo",
    "This file couldn't be read as a video": "Ce fichier n’a pas pu être lu comme une vidéo",
    "Upload a different export (MP4, MOV or WebM).": "Importez un autre export (MP4, MOV ou WebM).",
    "Upload a different file": "Importer un autre fichier",
    "Preparing your video": "Préparation de votre vidéo",
    "Reading the file. This usually takes a moment.": (
        "Lecture du fichier. Cela prend généralement un instant."
    ),
    "Transcribe your video": "Transcrivez votre vidéo",
    "PeakSift needs the words to find the best moments.": (
        "PeakSift a besoin des paroles pour trouver les meilleurs moments."
    ),
    "Start transcription": "Lancer la transcription",
    "Transcription needs attention": "La transcription demande votre attention",
    "It stopped before finishing. You can try again.": (
        "Elle s’est arrêtée avant la fin. Vous pouvez réessayer."
    ),
    "Review and retry": "Vérifier et réessayer",
    "Transcribing your video": "Transcription de votre vidéo en cours",
    "PeakSift finds your moments as soon as the words are ready. You can leave this page.": (
        "PeakSift trouve vos moments dès que les paroles sont prêtes. Vous pouvez quitter cette "
        "page."
    ),
    "You can leave this page; it keeps going.": (
        "Vous pouvez quitter cette page\u00a0; le travail continue."
    ),
    "Your Auto Edit draft is ready": "Votre brouillon Montage auto est prêt",
    "See what PeakSift chose, then use it or adjust it.": (
        "Voyez ce que PeakSift a choisi, puis utilisez-le ou ajustez-le."
    ),
    "Review the draft": "Voir le brouillon",
    "A Short needs attention": "Un Short demande votre attention",
    "“{title}” didn't finish rendering.": (
        "Le rendu de «\u00a0{title}\u00a0» ne s’est pas terminé."
    ),
    "Open the editor": "Ouvrir l’éditeur",
    "Rendering your Short": "Rendu de votre Short en cours",
    "“{title}” will be ready soon.": "«\u00a0{title}\u00a0» sera bientôt prêt.",
    "A YouTube upload needs attention": "Une mise en ligne sur YouTube demande votre attention",
    "Open the Short to see what happened and try again.": (
        "Ouvrez le Short pour voir ce qui s’est passé et réessayer."
    ),
    "Open the Short": "Ouvrir le Short",
    "Uploading to YouTube": "Mise en ligne sur YouTube en cours",
    "Your Short is ready": "Votre Short est prêt",
    "Publish it to YouTube or download it.": "Publiez-le sur YouTube ou téléchargez-le.",
    "Publish or download": "Publier ou télécharger",
    "See how your Shorts are doing": "Voyez comment se portent vos Shorts",
    "Your Short is on YouTube": "Votre Short est sur YouTube",
    "Views, engagement and what seems to be working.": (
        "Vues, engagement et ce qui semble fonctionner."
    ),
    "Figures appear once YouTube has processed them (2–3 days).": (
        "Les chiffres apparaissent une fois traités par YouTube (2 à 3 jours)."
    ),
    "View performance": "Voir les performances",
    "Make your clip a Short": "Faites de votre clip un Short",
    "Auto Edit prepares framing, captions, visuals and sound; you can change everything.": (
        "Montage auto prépare le cadrage, les sous-titres, les visuels et le son\u00a0; vous "
        "pouvez tout modifier."
    ),
    "Create Short": "Créer un Short",
    "Preparing your clip": "Préparation de votre clip",
    "Cutting the moment from your video.": "Découpe du moment dans votre vidéo.",
    "Find the best moments": "Trouvez les meilleurs moments",
    "PeakSift reads the transcript and ranks moments worth clipping.": (
        "PeakSift lit la transcription et classe les moments qui méritent un clip."
    ),
    "Find moments": "Trouver des moments",
    "Finding moments needs attention": "La recherche de moments demande votre attention",
    "Finding the best moments": "Recherche des meilleurs moments",
    "Reading the transcript and ranking moments.": (
        "Lecture de la transcription et classement des moments."
    ),
    "No moments stood out": "Aucun moment ne s’est démarqué",
    "Try again, or with another model if one is available.": (
        "Réessayez, éventuellement avec un autre modèle d’IA s’il y en a un de disponible."
    ),
    "{n} moment ready to review": "{n} moment à examiner",
    "{n} moments ready to review": "{n} moments à examiner",
    "Pick a moment to make into a Short": "Choisissez un moment à transformer en Short",
    "Preview the moments PeakSift found and choose one.": (
        "Prévisualisez les moments trouvés par PeakSift et choisissez-en un."
    ),
    "Review moments": "Voir les moments",
    # --- content strategy (services/strategy.py) ------------------------------------------
    "insight": "enseignement",
    "explanation": "explication",
    "story": "histoire",
    "emotional": "émotion",
    "conflict": "conflit",
    "reaction": "réaction",
    "funny": "humour",
    "hot-take": "avis tranché",
    "other": "autre",
    "Similar to a Short you've already published.": (
        "Semblable à un Short que vous avez déjà publié."
    ),
    "You've already made a clip from this moment.": "Vous avez déjà fait un clip de ce moment.",
    "You have {n} moment in this video you haven't used yet ({kinds}).": (
        "Vous avez {n} moment non utilisé dans cette vidéo ({kinds})."
    ),
    "You have {n} moments in this video you haven't used yet ({kinds}).": (
        "Vous avez {n} moments non utilisés dans cette vidéo ({kinds})."
    ),
    "You have {n} moment in this video you haven't used yet.": (
        "Vous avez {n} moment non utilisé dans cette vidéo."
    ),
    "You have {n} moments in this video you haven't used yet.": (
        "Vous avez {n} moments non utilisés dans cette vidéo."
    ),
    "You've already made clips from every ranked moment here.": (
        "Vous avez déjà fait des clips de tous les moments classés ici."
    ),
    "You haven't published from PeakSift yet, so there is no performance history to learn from.": (
        "Vous n’avez encore rien publié depuis PeakSift\u00a0: il n’y a donc pas encore "
        "d’historique de performances dont tirer des enseignements."
    ),
    "You've published {count} {kind} Shorts recently. This video also has a {other} moment: "
    "“{title}”.": (
        "Vous avez publié récemment {count} Shorts de type «\u00a0{kind}\u00a0». Cette vidéo "
        "contient aussi un moment de type «\u00a0{other}\u00a0»\u00a0: «\u00a0{title}\u00a0»."
    ),
    "Your current sample isn't large enough to recommend a length, style or kind of moment yet "
    "({sample} of {minimum} comparable Shorts).": (
        "Votre échantillon n’est pas encore assez grand pour recommander une durée, un style ou "
        "un type de moment ({sample} sur {minimum} Shorts comparables)."
    ),
    "{statement} This is an observed pattern, not a prediction.": (
        "{statement} Il s’agit d’une tendance observée, pas d’une prédiction."
    ),
    "No reliable pattern about length, style or kind of moment yet.": (
        "Aucune tendance fiable sur la durée, le style ou le type de moment pour l’instant."
    ),
    # --- insights (services/performance/insights.py): observational, never causal ---------
    "made with Auto Edit": "réalisés avec Montage auto",
    "edited by hand in the editor": "montés à la main dans l’éditeur",
    "with captions": "avec sous-titres",
    "without captions": "sans sous-titres",
    "with an opening hook": "avec une accroche d’ouverture",
    "without an opening hook": "sans accroche d’ouverture",
    "with added B-roll or overlays": "avec des plans de coupe ou des superpositions ajoutés",
    "without added visuals": "sans visuels ajoutés",
    "with background music": "avec une musique de fond",
    "without background music": "sans musique de fond",
    "under 20 seconds long": "de moins de 20 secondes",
    "20–40 seconds long": "de 20 à 40 secondes",
    "over 40 seconds long": "de plus de 40 secondes",
    "made with the “{name}” recipe": "réalisés avec la recette «\u00a0{name}\u00a0»",
    "framed with “{name}”": "cadrés en «\u00a0{name}\u00a0»",
    "with “{name}” captions": "avec les sous-titres «\u00a0{name}\u00a0»",
    "from “{name}” clip candidates": "issus de moments «\u00a0{name}\u00a0»",
    "In your recent uploads, shorts {who} have tended to get more engaged views in their first "
    "week: median {group} vs {comparison} for your other shorts ({group_n} vs {comparison_n} "
    "shorts).": (
        "Dans vos mises en ligne récentes, les Shorts {who} ont eu tendance à obtenir plus de "
        "vues engagées au cours de leur première semaine\u00a0: médiane de {group} contre "
        "{comparison} pour vos autres Shorts ({group_n} contre {comparison_n} Shorts)."
    ),
    "In your recent uploads, shorts {who} have tended to get fewer engaged views in their first "
    "week: median {group} vs {comparison} for your other shorts ({group_n} vs {comparison_n} "
    "shorts).": (
        "Dans vos mises en ligne récentes, les Shorts {who} ont eu tendance à obtenir moins de "
        "vues engagées au cours de leur première semaine\u00a0: médiane de {group} contre "
        "{comparison} pour vos autres Shorts ({group_n} contre {comparison_n} Shorts)."
    ),
    "In your recent uploads, shorts {who} have tended to be watched for a larger share of their "
    "length in their first week: median {group} vs {comparison} for your other shorts "
    "({group_n} vs {comparison_n} shorts).": (
        "Dans vos mises en ligne récentes, les Shorts {who} ont eu tendance à être regardés sur "
        "une plus grande part de leur durée au cours de leur première semaine\u00a0: médiane de "
        "{group} contre {comparison} pour vos autres Shorts ({group_n} contre {comparison_n} "
        "Shorts)."
    ),
    "In your recent uploads, shorts {who} have tended to be watched for a smaller share of "
    "their length in their first week: median {group} vs {comparison} for your other shorts "
    "({group_n} vs {comparison_n} shorts).": (
        "Dans vos mises en ligne récentes, les Shorts {who} ont eu tendance à être regardés sur "
        "une plus petite part de leur durée au cours de leur première semaine\u00a0: médiane de "
        "{group} contre {comparison} pour vos autres Shorts ({group_n} contre {comparison_n} "
        "Shorts)."
    ),
    # --- markets and languages (services/markets.py, services/language.py) ---------------
    "Detect from the video": "Détecter depuis la vidéo",
    "Darija (Moroccan Arabic)": "Darija (arabe marocain)",
    "Arabic": "Arabe",
    "French": "Français",
    "English": "Anglais",
    "Mixed languages": "Plusieurs langues",
    "Global": "International",
    "Morocco": "Maroc",
    "Moroccan": "Marocain",
    "Not enough speech to tell": "Pas assez de parole pour le dire",
    "Likely {language}": "Langue probable\u00a0: {language}",
    "Possibly {language}": "Langue possible\u00a0: {language}",
    "Likely mixed ({languages})": "Probablement plusieurs langues ({languages})",
    "Possibly mixed ({languages})": "Peut-être plusieurs langues ({languages})",
    # --- accounts and emails (api/auth.py, email_verification, password_reset, invites) --
    "An account with this email already exists": (
        "Un compte existe déjà avec cette adresse e-mail"
    ),
    "Invalid email or password": "E-mail ou mot de passe incorrect",
    "This account is suspended. Contact PeakSift support to find out why.": (
        "Ce compte est suspendu. Contactez l’assistance PeakSift pour en connaître la raison."
    ),
    "That password is not right": "Ce mot de passe n’est pas le bon",
    "If an account uses that email, a link to choose a new password is on its way.": (
        "Si un compte utilise cette adresse, un lien pour choisir un nouveau mot de passe est "
        "en route."
    ),
    "Password reset by email is not set up on this server yet": (
        "La réinitialisation du mot de passe par e-mail n’est pas encore configurée sur ce serveur"
    ),
    "This reset link is invalid or has expired. Ask for a new one.": (
        "Ce lien de réinitialisation n’est pas valide ou a expiré. Demandez-en un nouveau."
    ),
    "This confirmation link is invalid or has expired. Send a new one from Settings.": (
        "Ce lien de confirmation n’est pas valide ou a expiré. Envoyez-en un nouveau depuis les "
        "Paramètres."
    ),
    "Email is not set up on this server yet": "L’e-mail n’est pas encore configuré sur ce serveur",
    "Your email is already confirmed": "Votre adresse e-mail est déjà confirmée",
    "A new confirmation link is on its way.": "Un nouveau lien de confirmation est en route.",
    "PeakSift isn't taking new sign-ups right now.": (
        "PeakSift n’accepte pas de nouvelles inscriptions pour le moment."
    ),
    "PeakSift is invite-only for now: you need an invite link to create an account.": (
        "PeakSift est pour l’instant sur invitation\u00a0: il vous faut un lien d’invitation "
        "pour créer un compte."
    ),
    "This invite link isn't valid any more. Ask for a new one.": (
        "Ce lien d’invitation n’est plus valide. Demandez-en un nouveau."
    ),
    "This invite is for a different email address. Use the address it was sent to.": (
        "Cette invitation est destinée à une autre adresse e-mail. Utilisez l’adresse à laquelle "
        "elle a été envoyée."
    ),
    "Confirm your email for PeakSift": "Confirmez votre adresse e-mail pour PeakSift",
    "Welcome to PeakSift.": "Bienvenue sur PeakSift.",
    "Confirm that this is your email address (the link works for {hours} hours):": (
        "Confirmez qu’il s’agit bien de votre adresse e-mail (le lien est valable {hours} "
        "heures)\u00a0:"
    ),
    "If you didn't create a PeakSift account, ignore this email.": (
        "Si vous n’avez pas créé de compte PeakSift, ignorez cet e-mail."
    ),
    "Reset your PeakSift password": "Réinitialisez votre mot de passe PeakSift",
    "Someone asked to reset the password of your PeakSift account.": (
        "Quelqu’un a demandé à réinitialiser le mot de passe de votre compte PeakSift."
    ),
    "Choose a new password here (the link works once, for {minutes} minutes):": (
        "Choisissez un nouveau mot de passe ici (le lien fonctionne une seule fois, pendant "
        "{minutes} minutes)\u00a0:"
    ),
    "If it wasn't you, ignore this email: your password stays the same.": (
        "Si ce n’était pas vous, ignorez cet e-mail\u00a0: votre mot de passe reste le même."
    ),
    "You're invited to PeakSift": "Votre invitation à PeakSift",
    "You're invited to PeakSift, which finds the moments worth clipping in your long videos and "
    "turns them into Shorts.": (
        "Voici votre invitation à PeakSift, qui trouve les moments qui méritent un clip dans vos "
        "longues vidéos et en fait des Shorts."
    ),
    "Create your account here (the link works once, for {days} days, and only with this email "
    "address):": (
        "Créez votre compte ici (le lien fonctionne une seule fois, pendant {days} jours, et "
        "uniquement avec cette adresse e-mail)\u00a0:"
    ),
    # === Ask PeakSift's own answers and Auto Edit ===
    # --- Ask PeakSift: PeakSift's own answers (services/copilot/answers.py) -----------------
    "I can't publish, delete or change anything — I only suggest, and you decide. To publish, "
    "open a finished Short and choose Publish to YouTube.": (
        "Je ne peux rien publier, supprimer ni modifier — je fais seulement des suggestions, et "
        "c’est vous qui décidez. Pour publier, ouvrez un Short terminé et choisissez Publier sur "
        "YouTube."
    ),
    "I can't share how I'm set up. I answer from your own projects, moments, Shorts and "
    "analytics — ask me about them.": (
        "Je ne peux pas vous dire comment je suis configuré. Je réponds à partir de vos propres "
        "projets, moments, Shorts et statistiques — posez-moi vos questions à leur sujet."
    ),
    "Rankings are PeakSift's editorial judgement of the transcript, not a prediction of views.": (
        "Les classements sont le jugement éditorial de PeakSift sur la transcription, pas une "
        "prédiction de vues."
    ),
    "These figures are simulated, not real YouTube data.": (
        "Ces chiffres sont simulés, ce ne sont pas de vraies données YouTube."
    ),
    "{project}: {title}.": "{project}\u00a0: {title}.",
    "Then {project}: {title}.": "Ensuite, {project}\u00a0: {title}.",
    "Create your first project and upload a long video to start.": (
        "Créez votre premier projet et importez une longue vidéo pour commencer."
    ),
    "Start with “{title}” ({time}) — {ranking}.": (
        "Commencez par «\u00a0{title}\u00a0» ({time}) — {ranking}."
    ),
    "Here is {n} Short idea from this video.": "Voici {n} idée de Short tirée de cette vidéo.",
    "Here are {n} Short ideas from this video.": (
        "Voici {n} idées de Shorts tirées de cette vidéo."
    ),
    "Your top pick is {moment}, editorial score {score}.": (
        "Votre meilleur choix est {moment}, note éditoriale {score}."
    ),
    "You've already made a clip from it; the best moment you haven't used is {moment}.": (
        "Vous en avez déjà fait un clip\u00a0; le meilleur moment que vous n’avez pas encore "
        "utilisé est {moment}."
    ),
    "You've already made a clip from it.": "Vous en avez déjà fait un clip.",
    "Nothing from this project has been published from PeakSift yet, so there is no history to "
    "learn from. Once you publish a Short to YouTube and its figures arrive, I can describe what "
    "you observe — never predict it.": (
        "Rien de ce projet n’a encore été publié depuis PeakSift, il n’y a donc pas encore "
        "d’historique. Dès que vous publierez un Short sur YouTube et que ses chiffres "
        "arriveront, je pourrai décrire ce que vous observez — jamais le prédire."
    ),
    "Nothing has been published from PeakSift yet, so there is no history to learn from. Once "
    "you publish a Short to YouTube and its figures arrive, I can describe what you observe — "
    "never predict it.": (
        "Rien n’a encore été publié depuis PeakSift, il n’y a donc pas encore d’historique. Dès "
        "que vous publierez un Short sur YouTube et que ses chiffres arriveront, je pourrai "
        "décrire ce que vous observez — jamais le prédire."
    ),
    "{count} view": "{count}\u00a0vue",
    "{count} views": "{count}\u00a0vues",
    "{count} engaged view": "{count}\u00a0vue engagée",
    "{count} engaged views": "{count}\u00a0vues engagées",
    "{percent}% viewed on average": "{percent}\u00a0% regardé en moyenne",
    "YouTube hasn't reported its figures yet": "YouTube n’a pas encore communiqué ses chiffres",
    "Your Short": "Votre Short",
    "“{title}” (published {day}): {figures}.": (
        "«\u00a0{title}\u00a0» (publié le {day})\u00a0: {figures}."
    ),
    "“{title}”: {figures}.": "«\u00a0{title}\u00a0»\u00a0: {figures}.",
    "You've published {count} Short from this project.": (
        "Vous avez publié {count}\u00a0Short de ce projet."
    ),
    "You've published {count} Shorts from this project.": (
        "Vous avez publié {count}\u00a0Shorts de ce projet."
    ),
    "You've published {count} Short from PeakSift.": (
        "Vous avez publié {count}\u00a0Short depuis PeakSift."
    ),
    "You've published {count} Shorts from PeakSift.": (
        "Vous avez publié {count}\u00a0Shorts depuis PeakSift."
    ),
    "These are observed figures, not predictions.": (
        "Ce sont des chiffres observés, pas des prédictions."
    ),
    "These are patterns observed among your own Shorts — associations, not causes, and never a "
    "prediction.": (
        "Ce sont des tendances observées parmi vos propres Shorts — des associations, pas des "
        "causes, et jamais une prédiction."
    ),
    "YouTube hasn't reported figures for it yet.": (
        "YouTube n’a pas encore communiqué de chiffres pour ce Short."
    ),
    "YouTube hasn't reported figures for them yet.": (
        "YouTube n’a pas encore communiqué de chiffres pour ces Shorts."
    ),
    "YouTube has reported figures for {reported} of them so far.": (
        "Pour l’instant, YouTube a communiqué des chiffres pour {reported} d’entre eux."
    ),
    "So far it has {views} views.": "Pour l’instant, il compte {views}\u00a0vues.",
    "So far they have {views} views.": "Pour l’instant, ils comptent {views}\u00a0vues.",
    "PeakSift compared your Shorts and found no reliable pattern yet — nothing stood out beyond "
    "what chance would explain.": (
        "PeakSift a comparé vos Shorts et n’a pas encore trouvé de tendance fiable — rien ne se "
        "démarque au-delà de ce que le hasard expliquerait."
    ),
    "There isn't enough performance history yet to make a reliable comparison.": (
        "Il n’y a pas encore assez d’historique de résultats pour une comparaison fiable."
    ),
    "PeakSift needs at least {needed} published Shorts with a complete first week of analytics "
    "({compared} so far) before it can identify a pattern.": (
        "PeakSift a besoin d’au moins {needed}\u00a0Shorts publiés avec une première semaine de "
        "statistiques complète ({compared} pour l’instant) avant de pouvoir repérer une tendance."
    ),
    "PeakSift needs at least {needed} published Shorts with a complete first week of analytics "
    "before it can identify a pattern.": (
        "PeakSift a besoin d’au moins {needed}\u00a0Shorts publiés avec une première semaine de "
        "statistiques complète avant de pouvoir repérer une tendance."
    ),
    "PeakSift needs more published Shorts with complete analytics before it can identify a "
    "pattern.": (
        "PeakSift a besoin de plus de Shorts publiés avec des statistiques complètes avant de "
        "pouvoir repérer une tendance."
    ),
    "There's no video in this project yet. Upload a long video and PeakSift will find the "
    "moments worth clipping — then I can suggest Short ideas from them.": (
        "Ce projet n’a pas encore de vidéo. Importez une longue vidéo et PeakSift trouvera les "
        "moments à découper — je pourrai ensuite vous suggérer des idées de Shorts."
    ),
    "Short ideas come from this video's transcript and moments, which aren't ready yet. Ask "
    "again once PeakSift has found the moments.": (
        "Les idées de Shorts viennent de la transcription et des moments de cette vidéo, qui ne "
        "sont pas encore prêts. Reposez la question quand PeakSift aura trouvé les moments."
    ),
    "Short ideas come from a video's moments and transcript. Open a project with a video and "
    "ask there.": (
        "Les idées de Shorts viennent des moments et de la transcription d’une vidéo. Ouvrez un "
        "projet qui contient une vidéo et posez la question là-bas."
    ),
    "This project has no visuals yet. Upload images or B-roll videos in Assets.": (
        "Ce projet n’a pas encore de visuels. Importez des images ou des vidéos de plans de coupe "
        "dans Ressources."
    ),
    " (of the {count} newest)": " (parmi les {count} plus récents)",
    "Every visual{listed} is used in at least one Short version.": (
        "Chaque visuel{listed} est utilisé dans au moins une version de Short."
    ),
    "None of your visuals{listed} is used in a Short yet: {names}.": (
        "Aucun de vos visuels{listed} n’est encore utilisé dans un Short\u00a0: {names}."
    ),
    "These visuals{listed} aren't used in any Short yet: {names}.": (
        "Ces visuels{listed} ne sont encore utilisés dans aucun Short\u00a0: {names}."
    ),
    # --- Ask PeakSift: service, ideas, context, actions -------------------------------------
    "PeakSift's local assistant isn't available right now.": (
        "L’assistant local de PeakSift n’est pas disponible pour le moment."
    ),
    "PeakSift's local assistant couldn't give a usable answer this time. Please try again.": (
        "L’assistant local de PeakSift n’a pas pu donner de réponse exploitable cette fois. "
        "Réessayez."
    ),
    "Here are Short ideas from this video's moments instead.": (
        "Voici plutôt des idées de Shorts tirées des moments de cette vidéo."
    ),
    "Overlaps a clip you've already made.": "Chevauche un clip que vous avez déjà fait.",
    "Moment: {name}": "Moment\u00a0: {name}",
    "Clip: {name}": "Clip\u00a0: {name}",
    "Short: {name}": "Short\u00a0: {name}",
    "Visual: {name}": "Visuel\u00a0: {name}",
    "Published: {name}": "Publié\u00a0: {name}",
    "Auto Edit draft: {recipe}": "Brouillon de Montage auto\u00a0: {recipe}",
    "Your analytics": "Vos statistiques",
    "Pattern in your Shorts": "Tendance dans vos Shorts",
    "This project is no longer available.": "Ce projet n’est plus disponible.",
    "This moment is no longer available.": "Ce moment n’est plus disponible.",
    "This clip is no longer available.": "Ce clip n’est plus disponible.",
    "This Short is no longer available.": "Ce Short n’est plus disponible.",
    "This published Short is no longer available.": "Ce Short publié n’est plus disponible.",
    "This Auto Edit draft is no longer available.": (
        "Ce brouillon de Montage auto n’est plus disponible."
    ),
    "This template is no longer available.": "Ce modèle n’est plus disponible.",
    "This clip isn't ready yet. Try again in a moment.": (
        "Ce clip n’est pas encore prêt. Réessayez dans un instant."
    ),
    "This step isn't available.": "Cette étape n’est pas disponible.",
    "Go to Home": "Aller à l’accueil",
    "Create a project": "Créer un projet",
    "Open analytics": "Ouvrir les statistiques",
    "Open project": "Ouvrir le projet",
    "Open the source video": "Ouvrir la vidéo source",
    "Open visuals": "Ouvrir les visuels",
    "Search visuals": "Rechercher dans les visuels",
    "See how this project's Shorts are doing": "Voir les résultats des Shorts de ce projet",
    "Open Auto Edit": "Ouvrir le Montage auto",
    "See its performance": "Voir ses résultats",
    "Open Brand Studio": "Ouvrir le Studio de marque",
    "Open the template": "Ouvrir le modèle",
    "Use this template": "Utiliser ce modèle",
    "Search visuals for “{query}”": "Rechercher «\u00a0{query}\u00a0» dans les visuels",
    "Open {name}": "Ouvrir {name}",
    "Use “{name}”": "Utiliser «\u00a0{name}\u00a0»",
    "Open “{name}”": "Ouvrir «\u00a0{name}\u00a0»",
    "{label}: {name}": "{label}\u00a0: {name}",
    # --- Ask PeakSift: brands and templates (services/copilot/branding.py) ------------------
    "no B-roll": "sans plans de coupe",
    "light B-roll": "quelques plans de coupe",
    "B-roll as the style suggests": "des plans de coupe selon le style",
    "no captions": "sans sous-titres",
    "{preset} captions": "sous-titres {preset}",
    "the style’s captions": "les sous-titres du style",
    "{style} hook": "accroche {style}",
    "no hook": "sans accroche",
    "a hook": "une accroche",
    "end card +{seconds}s": "écran de fin +{seconds}\u00a0s",
    "captions are off here": "les sous-titres sont désactivés ici",
    "captions are on here": "les sous-titres sont activés ici",
    "captions are {style} here (template: {template})": (
        "les sous-titres sont en style {style} ici (modèle\u00a0: {template})"
    ),
    "the hook is {style} here (template: {template})": (
        "l’accroche est en style {style} ici (modèle\u00a0: {template})"
    ),
    "there is no opening hook here": "il n’y a pas d’accroche d’ouverture ici",
    "{n} visual was added here (template: no B-roll)": (
        "{n}\u00a0visuel a été ajouté ici (modèle\u00a0: sans plans de coupe)"
    ),
    "{n} visuals were added here (template: no B-roll)": (
        "{n}\u00a0visuels ont été ajoutés ici (modèle\u00a0: sans plans de coupe)"
    ),
    "there is no end card here": "il n’y a pas d’écran de fin ici",
    "this Short has an end card (template: none)": (
        "ce Short a un écran de fin (modèle\u00a0: aucun)"
    ),
    "Template: {name}": "Modèle\u00a0: {name}",
    "This Short didn't start from a template, so there is nothing to compare it with.": (
        "Ce Short n’a pas été créé à partir d’un modèle, il n’y a donc rien à comparer."
    ),
    "This Short started from “{name}”, which has since been deleted. Shorts keep the settings "
    "they were made with.": (
        "Ce Short a été créé à partir de «\u00a0{name}\u00a0», supprimé depuis. Les Shorts gardent "
        "les réglages avec lesquels ils ont été faits."
    ),
    "“{name}” changed after this Short was made (version {made} → {now}); Shorts keep the "
    "settings they were made with.": (
        "«\u00a0{name}\u00a0» a changé après la création de ce Short (version {made} → "
        "{now})\u00a0; "
        "les Shorts gardent les réglages avec lesquels ils ont été faits."
    ),
    "Compared with the template now: {differences}.": (
        "Par rapport au modèle actuel\u00a0: {differences}."
    ),
    "It matches your “{name}” template. Changes you make in the editor apply to this Short only.": (
        "Il correspond à votre modèle «\u00a0{name}\u00a0». Les modifications faites dans "
        "l’éditeur ne s’appliquent qu’à ce Short."
    ),
    "This Short started from your “{template}” template with your “{brand}” brand.": (
        "Ce Short a été créé à partir de votre modèle «\u00a0{template}\u00a0» avec votre marque "
        "«\u00a0{brand}\u00a0»."
    ),
    "This Short started from your “{template}” template.": (
        "Ce Short a été créé à partir de votre modèle «\u00a0{template}\u00a0»."
    ),
    "Your default template is “{name}” ({settings}). New Shorts start from it; you can change "
    "anything for each Short.": (
        "Votre modèle par défaut est «\u00a0{name}\u00a0» ({settings}). Les nouveaux Shorts "
        "partent de ce modèle\u00a0; vous pouvez tout modifier pour chaque Short."
    ),
    "You don't have a default template yet. Templates save how your Shorts are edited — create "
    "one in Brand Studio.": (
        "Vous n’avez pas encore de modèle par défaut. Un modèle enregistre la façon dont vos "
        "Shorts sont montés — créez-en un dans le Studio de marque."
    ),
    "Yes — your default brand is “{name}” with a logo.": (
        "Oui — votre marque par défaut est «\u00a0{name}\u00a0», avec un logo."
    ),
    "Yes — your default brand is “{name}” (no logo yet).": (
        "Oui — votre marque par défaut est «\u00a0{name}\u00a0» (pas encore de logo)."
    ),
    "You don't have a brand yet. Create one in Brand Studio: colours, logo and an end card.": (
        "Vous n’avez pas encore de marque. Créez-en une dans le Studio de marque\u00a0: couleurs, "
        "logo et écran de fin."
    ),
    "I can't find a template with that name. Your templates are in Brand Studio.": (
        "Je ne trouve pas de modèle portant ce nom. Vos modèles sont dans le Studio de marque."
    ),
    "Here's Auto Edit with your “{name}” template for this clip — you can still change anything "
    "before rendering.": (
        "Voici le Montage auto avec votre modèle «\u00a0{name}\u00a0» pour ce clip — vous pouvez "
        "encore tout modifier avant le rendu."
    ),
    "Open a clip’s Create a Short to use “{name}”, or set it as your default so every new Short "
    "starts from it.": (
        "Ouvrez Créer un Short sur un clip pour utiliser «\u00a0{name}\u00a0», ou faites-en votre "
        "modèle par défaut pour que chaque nouveau Short en parte."
    ),
    "“{name}” is a reasonable fit because this is a {seconds}s {kind} moment and it starts from "
    "the {style} style.": (
        "«\u00a0{name}\u00a0» convient bien, car c’est un moment de type {kind} de "
        "{seconds}\u00a0s et ce modèle part du style {style}."
    ),
    "“{name}” is a reasonable fit because this is a {kind} moment and it starts from the {style} "
    "style.": (
        "«\u00a0{name}\u00a0» convient bien, car c’est un moment de type {kind} et ce modèle part "
        "du style {style}."
    ),
    "“{name}”, your default, is a reasonable start — none of your templates is made for a "
    "{seconds}s {kind} moment.": (
        "«\u00a0{name}\u00a0», votre modèle par défaut, est un bon point de départ — aucun de vos "
        "modèles n’est fait pour un moment de type {kind} de {seconds}\u00a0s."
    ),
    "“{name}”, your default, is a reasonable start — none of your templates is made for a {kind} "
    "moment.": (
        "«\u00a0{name}\u00a0», votre modèle par défaut, est un bon point de départ — aucun de vos "
        "modèles n’est fait pour un moment de type {kind}."
    ),
    "“{name}”, your default, is a reasonable start.": (
        "«\u00a0{name}\u00a0», votre modèle par défaut, est un bon point de départ."
    ),
    "“{name}” is a reasonable start.": "«\u00a0{name}\u00a0» est un bon point de départ.",
    "This is a suggestion, not a prediction.": "C’est une suggestion, pas une prédiction.",
    "Your performance history isn't large enough to prefer one statistically.": (
        "Votre historique de résultats n’est pas assez étendu pour en préférer un statistiquement."
    ),
    # --- Ask PeakSift: Morocco Mode (services/copilot/market.py) ----------------------------
    # {local} is the market's name ("Maroc"); {adjective} its lower-case adjective
    # ("marocain"), always after a masculine singular noun ("du marché marocain").
    "detect its language": "la détection de sa langue",
    "{names} and {more} more": "{names} et {more} de plus",
    "PeakSift can't tell how {adjective} viewers — or any audience — will react, and it never "
    "predicts performance or speaks for a group of people. What it can tell you: this project "
    "is made for {local}, set to {setting}, with {n} {adjective} visual ready. After you "
    "publish, Analytics shows how your own Shorts are doing.": (
        "PeakSift ne peut pas dire comment réagira le public {adjective} — ni aucun public — et "
        "ne prédit jamais de résultats ni ne parle au nom d’un groupe de personnes. Ce qu’il peut "
        "vous dire\u00a0: ce projet est fait pour le marché {adjective}, réglé sur {setting}, "
        "avec {n}\u00a0visuel prêt pour le {local}. Après publication, Statistiques montre "
        "les résultats de vos propres Shorts."
    ),
    "PeakSift can't tell how {adjective} viewers — or any audience — will react, and it never "
    "predicts performance or speaks for a group of people. What it can tell you: this project "
    "is made for {local}, set to {setting}, with {n} {adjective} visuals ready. After you "
    "publish, Analytics shows how your own Shorts are doing.": (
        "PeakSift ne peut pas dire comment réagira le public {adjective} — ni aucun public — et "
        "ne prédit jamais de résultats ni ne parle au nom d’un groupe de personnes. Ce qu’il peut "
        "vous dire\u00a0: ce projet est fait pour le marché {adjective}, réglé sur {setting}, "
        "avec {n}\u00a0visuels prêts pour le {local}. Après publication, Statistiques montre "
        "les résultats de vos propres Shorts."
    ),
    "Yes. {local} Mode never changes your language: this project is set to {setting}, captions "
    "use your words as you said them, and hook ideas start from your clip's own lines. Darija, "
    "Arabic, French, English or a mix all work.": (
        "Oui. Le Mode {local} ne change jamais votre langue\u00a0: ce projet est réglé sur "
        "{setting}, les sous-titres reprennent vos mots tels que vous les avez dits, et les idées "
        "d’accroche partent des phrases de votre clip. La darija, l’arabe, le français, "
        "l’anglais ou un mélange fonctionnent tous."
    ),
    "Your clip isn't in Darija, so PeakSift has no Darija lines to offer: it only offers Darija "
    "from words you said, never written for you. You can write your own opening in the editor "
    "(Arabic script and Latin letters both work).": (
        "Votre clip n’est pas en darija, PeakSift n’a donc pas de phrases en darija à vous "
        "proposer\u00a0: il ne propose la darija qu’à partir de vos propres mots, jamais écrite "
        "pour vous. Vous pouvez écrire votre propre ouverture dans l’éditeur (l’alphabet arabe "
        "comme l’alphabet latin fonctionnent)."
    ),
    "From your clip's own words: {quoted} In the editor's Opening tool, Hook ideas can also "
    "show them in the other script.": (
        "D’après les mots de votre clip\u00a0: {quoted} Dans l’outil Ouverture de l’éditeur, "
        "les idées d’accroche peuvent aussi les afficher dans l’autre alphabet."
    ),
    "Your clip has no sentence that works as an opening yet. PeakSift offers openings only from "
    "your own words — write one in the editor's Opening tool.": (
        "Votre clip n’a pas encore de phrase qui fonctionne comme ouverture. PeakSift ne propose "
        "des ouvertures qu’à partir de vos propres mots — écrivez-en une dans l’outil Ouverture "
        "de l’éditeur."
    ),
    "From your clip's own words: {quoted} PeakSift offers openings only from what you said; the "
    "editor's Opening tool shows them as Hook ideas, in another script or language where it can "
    "do that faithfully.": (
        "D’après les mots de votre clip\u00a0: {quoted} PeakSift ne propose des ouvertures qu’à "
        "partir de ce que vous avez dit\u00a0; l’outil Ouverture de l’éditeur les montre comme "
        "idées d’accroche, dans un autre alphabet ou une autre langue quand il peut le faire "
        "fidèlement."
    ),
    "For a {category} moment, the curated “{format}” format is a natural start (an editorial "
    "pairing, not a prediction).": (
        "Pour un moment de type {category}, le format sélectionné «\u00a0{format}\u00a0» est un "
        "point de départ naturel (un rapprochement éditorial, pas une prédiction)."
    ),
    "{local} formats: {formats}.": "Formats {local}\u00a0: {formats}.",
    "Your own {adjective} templates: {names}.": (
        "Vos propres modèles du marché {adjective}\u00a0: {names}."
    ),
    "Global templates stay available too.": (
        "Les modèles International restent aussi disponibles."
    ),
    "{n} Global visual": "{n}\u00a0visuel International",
    "{n} Global visuals": "{n}\u00a0visuels International",
    "{n} Global sound": "{n}\u00a0son International",
    "{n} Global sounds": "{n}\u00a0sons International",
    "Everything Global stays available in {local} Mode: {visuals}, {sounds}, and the Clean, "
    "Punchy, Story and Minimal templates. Search ranks your local matches first and keeps "
    "Global alternatives right after them.": (
        "Tout ce qui relève d’International reste disponible en Mode {local}\u00a0: {visuals}, "
        "{sounds}, et les modèles Clean, Punchy, Story et Minimal. La recherche classe d’abord "
        "vos correspondances locales et garde les alternatives International juste après."
    ),
    "{local} Mode already does this: search and Auto Edit put your {adjective} visuals first "
    "when they match as strongly as a Global one, and never force one that doesn't fit.": (
        "Le Mode {local} le fait déjà\u00a0: la recherche et le Montage auto placent en premier "
        "vos visuels du marché {adjective} quand ils correspondent aussi bien qu’un visuel "
        "International, et n’imposent jamais un visuel qui ne convient pas."
    ),
    "You have {n} {adjective} visual in this project.": (
        "Vous avez {n}\u00a0visuel du marché {adjective} dans ce projet."
    ),
    "You have {n} {adjective} visuals in this project.": (
        "Vous avez {n}\u00a0visuels du marché {adjective} dans ce projet."
    ),
    "Not yet: no visual or sound in this project is marked {adjective}. In Assets, open one you "
    "made or licensed and set its market to {adjective}. Your Global visuals and sounds stay "
    "available.": (
        "Pas encore\u00a0: aucun visuel ni son de ce projet n’est associé au marché {adjective}. "
        "Dans Ressources, ouvrez-en un que vous avez créé ou acquis sous licence et réglez son "
        "marché sur {adjective}. Vos visuels et sons International restent disponibles."
    ),
    "{n} {adjective} visual ({names})": "{n}\u00a0visuel du marché {adjective} ({names})",
    "{n} {adjective} visuals ({names})": "{n}\u00a0visuels du marché {adjective} ({names})",
    "{n} {adjective} sound": "{n}\u00a0son du marché {adjective}",
    "{n} {adjective} sounds": "{n}\u00a0sons du marché {adjective}",
    "{first} and {second}": "{first} et {second}",
    "Yes: {found} in this project.": "Oui\u00a0: {found} dans ce projet.",
    # --- Auto Edit: recipes (services/auto_edit/recipes.py) ---------------------------------
    "Professional and clear, with little on screen besides you.": (
        "Professionnel et clair, avec peu de choses à l’écran en dehors de vous."
    ),
    "High-energy short-form: bold captions, a sharp hook, quick cutaways.": (
        "Format court plein d’énergie\u00a0: sous-titres marqués, accroche percutante, plans de "
        "coupe rapides."
    ),
    "For explainers and stories: calm captions and meaningful cutaways.": (
        "Pour les explications et les récits\u00a0: sous-titres sobres et plans de coupe qui ont "
        "du sens."
    ),
    "Speaker first: minimal captions, original sound, almost nothing added.": (
        "L’orateur d’abord\u00a0: sous-titres minimalistes, son d’origine, presque rien d’ajouté."
    ),
    # --- Auto Edit: plan validation (services/auto_edit/validation.py) ----------------------
    "Smart Reframe": "Recadrage intelligent",
    "Blur background": "Fond flou",
    "Center crop": "Recadrage centré",
    "Fit": "Ajusté",
    "top": "en haut",
    "center": "au centre",
    "bottom": "en bas",
    "{preset} captions · {position} · word synced": (
        "Sous-titres {preset} · {position} · synchronisés mot à mot"
    ),
    "{preset} captions · {position} · phrase timed": (
        "Sous-titres {preset} · {position} · calés sur les phrases"
    ),
    "“{text}” · {seconds} s · {position}": "«\u00a0{text}\u00a0» · {seconds}\u00a0s · {position}",
    "Smart Reframe was not used because framing is not analyzed or not confident enough; "
    "{layout} was used instead.": (
        "Le recadrage intelligent n’a pas été utilisé, car le cadrage n’est pas analysé ou pas "
        "assez fiable\u00a0; {layout} a été utilisé à la place."
    ),
    "Keeps the whole landscape frame so no one is cut off.": (
        "Garde tout le cadre horizontal pour que personne ne soit coupé."
    ),
    "The source is already close to vertical.": "La source est déjà presque verticale.",
    "Keeps the whole frame over a blurred fill.": "Garde tout le cadre sur un fond flou.",
    "Fills the vertical frame from the centre.": "Remplit le cadre vertical depuis le centre.",
    "Shows the whole frame on a dark background.": "Montre tout le cadre sur un fond sombre.",
    "No captions": "Sans sous-titres",
    "Captions are off.": "Les sous-titres sont désactivés.",
    "Captions were left out because this clip has no transcript timing yet.": (
        "Les sous-titres ont été laissés de côté, car ce clip n’a pas encore de minutage de "
        "transcription."
    ),
    "This clip has no transcript timing yet.": (
        "Ce clip n’a pas encore de minutage de transcription."
    ),
    "The caption style was changed to {preset} to match the recipe.": (
        "Le style de sous-titres a été changé pour {preset} afin de suivre la recette."
    ),
    "Each spoken word is highlighted as it is said.": (
        "Chaque mot est mis en évidence au moment où il est prononcé."
    ),
    "Captions follow the transcript phrases (word timing is not generated yet).": (
        "Les sous-titres suivent les phrases de la transcription (le minutage des mots n’est pas "
        "encore généré)."
    ),
    "No hook": "Sans accroche",
    "No opening hook.": "Pas d’accroche d’ouverture.",
    "The hook was left out because this recipe or server does not show one.": (
        "L’accroche a été laissée de côté, car cette recette ou ce serveur n’en affiche pas."
    ),
    "No hook fits this clip without inventing anything.": (
        "Aucune accroche ne convient à ce clip sans rien inventer."
    ),
    "A short opening line from the clip itself.": "Une courte phrase d’ouverture tirée du clip.",
    "The planner's hook was empty, so the clip's own hook was used instead.": (
        "L’accroche proposée était vide, l’accroche du clip a donc été utilisée à la place."
    ),
    "The planner's hook was empty, so no hook was added.": (
        "L’accroche proposée était vide, aucune accroche n’a donc été ajoutée."
    ),
    "The planner's hook was too long, so the clip's own hook was used instead.": (
        "L’accroche proposée était trop longue, l’accroche du clip a donc été utilisée à la place."
    ),
    "The planner's hook was too long, so no hook was added.": (
        "L’accroche proposée était trop longue, aucune accroche n’a donc été ajoutée."
    ),
    "The planner's hook was not grounded in what was said, so the clip's own hook was used "
    "instead.": (
        "L’accroche proposée ne reprenait pas ce qui a été dit, l’accroche du clip a donc été "
        "utilisée à la place."
    ),
    "The planner's hook was not grounded in what was said, so no hook was added.": (
        "L’accroche proposée ne reprenait pas ce qui a été dit, aucune accroche n’a donc été "
        "ajoutée."
    ),
    "The planner's hook repeated the first caption word for word, so the clip's own hook was "
    "used instead.": (
        "L’accroche proposée répétait mot pour mot le premier sous-titre, l’accroche du clip a "
        "donc été utilisée à la place."
    ),
    "The planner's hook repeated the first caption word for word, so no hook was added.": (
        "L’accroche proposée répétait mot pour mot le premier sous-titre, aucune accroche n’a "
        "donc été ajoutée."
    ),
    "The planner's hook did not fit on screen, so the clip's own hook was used instead.": (
        "L’accroche proposée ne tenait pas à l’écran, l’accroche du clip a donc été utilisée à "
        "la place."
    ),
    "The planner's hook did not fit on screen, so no hook was added.": (
        "L’accroche proposée ne tenait pas à l’écran, aucune accroche n’a donc été ajoutée."
    ),
    "There were no B-roll suggestions for this clip.": (
        "Il n’y avait aucune suggestion de plans de coupe pour ce clip."
    ),
    "No project visual strongly matched a B-roll suggestion; possible matches are offered in the "
    "editor.": (
        "Aucun visuel du projet ne correspondait nettement à une suggestion de plan de "
        "coupe\u00a0; "
        "des correspondances possibles sont proposées dans l’éditeur."
    ),
    "No project asset matched a B-roll suggestion.": (
        "Aucune ressource du projet ne correspondait à une suggestion de plan de coupe."
    ),
    "No visuals": "Sans visuels",
    "Visuals were left out because this recipe or server does not add them.": (
        "Les visuels ont été laissés de côté, car cette recette ou ce serveur n’en ajoute pas."
    ),
    "A visual pointing at an unknown B-roll suggestion was ignored.": (
        "Un visuel renvoyant à une suggestion de plan de coupe inconnue a été ignoré."
    ),
    "A visual for “{query}” was left out: no project asset matched it.": (
        "Un visuel pour «\u00a0{query}\u00a0» a été laissé de côté\u00a0: aucune ressource du "
        "projet n’y correspondait."
    ),
    "A visual for “{query}” was left out: the closest asset was only a possible match. Review "
    "it in the editor if you want it.": (
        "Un visuel pour «\u00a0{query}\u00a0» a été laissé de côté\u00a0: la ressource la plus "
        "proche n’était qu’une correspondance possible. Vérifiez-la dans l’éditeur si vous la "
        "voulez."
    ),
    "A visual for “{query}” was left out: it would overlap another.": (
        "Un visuel pour «\u00a0{query}\u00a0» a été laissé de côté\u00a0: il en chevaucherait un "
        "autre."
    ),
    "A visual for “{query}” was left out: the asset cannot fill it.": (
        "Un visuel pour «\u00a0{query}\u00a0» a été laissé de côté\u00a0: la ressource ne peut pas "
        "en remplir la durée."
    ),
    "A visual for “{query}” was left out: it would clash with another.": (
        "Un visuel pour «\u00a0{query}\u00a0» a été laissé de côté\u00a0: il entrerait en conflit "
        "avec un autre."
    ),
    "{n} suggested visual was left out to keep this recipe's pacing.": (
        "{n}\u00a0visuel suggéré a été laissé de côté pour garder le rythme de cette recette."
    ),
    "{n} suggested visuals were left out to keep this recipe's pacing.": (
        "{n}\u00a0visuels suggérés ont été laissés de côté pour garder le rythme de cette recette."
    ),
    "{n} cutaway": "{n}\u00a0plan de coupe",
    "{n} cutaways": "{n}\u00a0plans de coupe",
    "{n} visual": "{n}\u00a0visuel",
    "{n} visuals": "{n}\u00a0visuels",
    "Matched this image to “{query}” by what it shows.": (
        "Cette image a été associée à «\u00a0{query}\u00a0» d’après ce qu’elle montre."
    ),
    "Matched this video to “{query}” by what it shows.": (
        "Cette vidéo a été associée à «\u00a0{query}\u00a0» d’après ce qu’elle montre."
    ),
    "Supports “{query}” with a visual whose name or tags match it.": (
        "Illustre «\u00a0{query}\u00a0» avec un visuel dont le nom ou les mots-clés y "
        "correspondent."
    ),
    "Supports {queries}.": "Illustre {queries}.",
    "Visuals were matched by what they show.": (
        "Les visuels ont été associés d’après ce qu’ils montrent."
    ),
    "Original audio": "Son d’origine",
    "Original audio, normalized": "Son d’origine, normalisé",
    "music {gain} dB with off ducking": "musique à {gain}\u00a0dB sans atténuation",
    "music {gain} dB with light ducking": "musique à {gain}\u00a0dB avec atténuation légère",
    "music {gain} dB with medium ducking": "musique à {gain}\u00a0dB avec atténuation moyenne",
    "music {gain} dB with strong ducking": "musique à {gain}\u00a0dB avec atténuation forte",
    "{n} transition sound": "{n}\u00a0son de transition",
    "{n} transition sounds": "{n}\u00a0sons de transition",
    "Music was left out because no track was chosen for this plan.": (
        "La musique a été laissée de côté, car aucun morceau n’a été choisi pour ce plan."
    ),
    "Music was left out because this recipe keeps the original audio only.": (
        "La musique a été laissée de côté, car cette recette ne garde que le son d’origine."
    ),
    "No transition sound was added: no matching sound effect exists.": (
        "Aucun son de transition n’a été ajouté\u00a0: aucun effet sonore correspondant n’existe."
    ),
    "Your music stays under the voice and dips while you speak.": (
        "Votre musique reste sous la voix et baisse quand vous parlez."
    ),
    "The voice comes first: the original audio, evenly loud.": (
        "La voix d’abord\u00a0: le son d’origine, à un volume régulier."
    ),
    "The plan does not form a valid edit configuration": (
        "Le plan ne forme pas une configuration de montage valide"
    ),
    # --- Auto Edit: templates (services/auto_edit/template.py) ------------------------------
    "Your template prefers Smart Reframe, but this clip's framing isn't analyzed confidently "
    "yet, so {layout} was kept.": (
        "Votre modèle préfère le recadrage intelligent, mais le cadrage de ce clip n’est pas "
        "encore analysé de façon fiable, {layout} a donc été gardé."
    ),
    "Your template shows captions, but this clip has no transcript timing yet.": (
        "Votre modèle affiche des sous-titres, mais ce clip n’a pas encore de minutage de "
        "transcription."
    ),
    "Your template's caption style shows words as they are spoken, which needs word sync; this "
    "clip has none yet, so Focus captions are used. Generate word sync in the editor to "
    "switch.": (
        "Le style de sous-titres de votre modèle affiche les mots au fil de la parole, ce qui "
        "demande la synchronisation des mots\u00a0; ce clip n’en a pas encore, les sous-titres "
        "Focus sont donc utilisés. Générez la synchronisation des mots dans l’éditeur pour "
        "changer."
    ),
    "Your template shows an opening hook, but no line from this clip worked as one, so there is "
    "none — add one in the editor if you like.": (
        "Votre modèle affiche une accroche d’ouverture, mais aucune phrase de ce clip ne "
        "convenait, il n’y en a donc pas — ajoutez-en une dans l’éditeur si vous le souhaitez."
    ),
    "Your template uses no B-roll, so the suggested visuals were left out.": (
        "Votre modèle n’utilise pas de plans de coupe, les visuels suggérés ont donc été laissés "
        "de côté."
    ),
    "Your template keeps B-roll light, so only the first visual was kept.": (
        "Votre modèle limite les plans de coupe, seul le premier visuel a donc été gardé."
    ),
    "Some of your template's settings don't fit this clip, so Auto Edit's own choices were kept.": (
        "Certains réglages de votre modèle ne conviennent pas à ce clip, les choix du Montage "
        "auto ont donc été gardés."
    ),
    "Set by your {name} template.": "Défini par votre modèle {name}.",
    "The clip's own words, styled by your {name} template.": (
        "Les mots du clip, mis en forme par votre modèle {name}."
    ),
    "Started from your {name} template.": "Créé à partir de votre modèle {name}.",
    "Used your {name} brand.": "Avec votre marque {name}.",
    # --- Auto Edit: fallback planner (services/auto_edit/fallback.py) -----------------------
    "Smart Reframe follows the speaker; framing confidence is good.": (
        "Le recadrage intelligent suit la personne qui parle\u00a0; le cadrage est fiable."
    ),
    "The source is already close to vertical, so it fills the frame.": (
        "La source est déjà presque verticale, elle remplit donc le cadre."
    ),
    "Framing confidence was too low for Smart Reframe, so the whole frame is kept.": (
        "Le cadrage n’était pas assez fiable pour le recadrage intelligent, tout le cadre est "
        "donc gardé."
    ),
    "Blur background keeps the whole landscape frame, so no one is cut off.": (
        "Le fond flou garde tout le cadre horizontal, personne n’est donc coupé."
    ),
    "limited evidence": "indices limités",
    "moderate evidence": "indices modérés",
    "{confidence} evidence": "indices {confidence}",
    "No opening hook: your shorts without one have tended to do better ({evidence}).": (
        "Pas d’accroche d’ouverture\u00a0: vos Shorts sans accroche ont eu tendance à mieux "
        "marcher ({evidence})."
    ),
    "No opening hook for this recipe.": "Pas d’accroche d’ouverture pour cette recette.",
    "No concise hook was available for this clip, so none was added.": (
        "Aucune accroche concise n’était disponible pour ce clip, aucune n’a donc été ajoutée."
    ),
    "Uses the clip's own hook from the moment selection.": (
        "Reprend l’accroche du clip issue de la sélection des moments."
    ),
    "The full frame stays visible throughout the clip.": (
        "L’image entière reste visible pendant tout l’extrait."
    ),
    "No visuals for this recipe.": "Pas de visuels pour cette recette.",
    "No cutaway: your shorts without added visuals have tended to do better ({evidence}).": (
        "Pas de plan de coupe\u00a0: vos Shorts sans visuels ajoutés ont eu tendance à mieux "
        "marcher ({evidence})."
    ),
    "One cutaway where a project visual strongly matches “{query}”.": (
        "Un plan de coupe là où un visuel du projet correspond nettement à «\u00a0{query}\u00a0»."
    ),
    "No project visual strongly matched a B-roll suggestion, so none was added.": (
        "Aucun visuel du projet ne correspondait nettement à une suggestion de plan de coupe, "
        "aucun n’a donc été ajouté."
    ),
    "Your chosen music stays low under the voice, ducked while you speak.": (
        "La musique choisie reste discrète sous la voix et baisse quand vous parlez."
    ),
    "Original audio, normalized. Music for this recipe is off.": (
        "Son d’origine, normalisé. La musique est désactivée pour cette recette."
    ),
    "Original audio, normalized. No music was chosen.": (
        "Son d’origine, normalisé. Aucune musique n’a été choisie."
    ),
    "Captions follow each spoken word.": "Les sous-titres suivent chaque mot prononcé.",
    "Captions follow the transcript phrases.": (
        "Les sous-titres suivent les phrases de la transcription."
    ),
    "No captions: this clip has no transcript timing yet.": (
        "Pas de sous-titres\u00a0: ce clip n’a pas encore de minutage de transcription."
    ),
    "The “{preset}” style is one your shorts have tended to do better with ({evidence}).": (
        "Vos Shorts ont eu tendance à mieux marcher avec le style «\u00a0{preset}\u00a0» "
        "({evidence})."
    ),
    # --- Auto Edit: planning job and planners (pipeline, ollama, planners, contract) --------
    "Media storage is unavailable; retry in a moment": (
        "Le stockage des médias est indisponible\u00a0; réessayez dans un instant"
    ),
    "Planning ran longer than the worker allows; retry it": (
        "La préparation du plan a pris plus de temps que permis\u00a0; relancez-la"
    ),
    "Unexpected error while planning the edit": (
        "Erreur inattendue pendant la préparation du montage"
    ),
    "This Auto Edit plan's configuration is not supported": (
        "La configuration de ce plan de Montage auto n’est pas prise en charge"
    ),
    "The music you chose is no longer available, so no music was added.": (
        "La musique que vous avez choisie n’est plus disponible, aucune musique n’a donc été "
        "ajoutée."
    ),
    "{market} Mode put your {local} visuals first for this Short.": (
        "Le Mode {market} a placé en premier vos visuels du marché {local} pour ce Short."
    ),
    "No strong {local} visual matched these moments, so PeakSift used one from your Global "
    "library.": (
        "Aucun visuel du marché {local} ne correspondait nettement à ces moments, PeakSift en a "
        "donc utilisé un de votre bibliothèque International."
    ),
    "The local model": "Le modèle local",
    "The model did not return valid JSON": "Le modèle n’a pas renvoyé de JSON valide",
    "The local model ran out of planning time": "Le modèle local a manqué de temps pour le plan",
    "The local inference server did not answer in time": (
        "Le serveur d’inférence local n’a pas répondu à temps"
    ),
    "Could not talk to the local inference server": (
        "Impossible de communiquer avec le serveur d’inférence local"
    ),
    "The configured local model is not installed": ("Le modèle local configuré n’est pas installé"),
    "The local inference server failed (HTTP {status})": (
        "Le serveur d’inférence local a échoué (HTTP {status})"
    ),
    "The local inference server rejected the request (HTTP {status})": (
        "Le serveur d’inférence local a refusé la requête (HTTP {status})"
    ),
    "The local inference server returned an unexpected response": (
        "Le serveur d’inférence local a renvoyé une réponse inattendue"
    ),
    "No local model is configured for Auto Edit": (
        "Aucun modèle local n’est configuré pour le Montage auto"
    ),
    "The Auto Edit planner is not supported": (
        "Ce planificateur de Montage auto n’est pas pris en charge"
    ),
    "{provider} returned a plan that does not match the expected schema ({count} problem(s))": (
        "{provider} a renvoyé un plan qui ne correspond pas au schéma attendu ({count} problème(s))"
    ),
}
