"""Arabic (Modern Standard Arabic) for the server's own words:
Errors: editing, rendering, captions, audio, B-roll, brand, clips, Ask PeakSift API (fr.py's
first section)

English template → Arabic. Counts are in ``PLURALS``: the English plural template → its six
Arabic forms (see app/i18n/ar/__init__.py). The two durations ("{n} seconds", "{n} minutes") are
written in the accusative/genitive ("ثانيتين", "دقيقتين"): every sentence that receives them puts
them after a preposition or as an object.
"""

MESSAGES: dict[str, str] = {
    # --- Server errors (app/core/errors.py)
    "Internal server error": "خطأ داخلي في الخادم",
    "Media storage is temporarily unavailable": "تخزين الوسائط غير متاح مؤقتًا",
    # --- rate limits (core/rate_limit.py)
    "Too many requests. Try again in {wait}.": "طلبات كثيرة جدًا. أعد المحاولة بعد {wait}.",
    "The service is temporarily unavailable. Please try again shortly.": (
        "الخدمة غير متاحة مؤقتًا. يُرجى إعادة المحاولة بعد قليل."
    ),
    "{n:g} seconds": "{n:g} ثانية",
    # --- authentication and common
    "Not authenticated": "لم يتم تسجيل الدخول",
    "Not found": "غير موجود",
    "Project not found": "المشروع غير موجود",
    "Media storage is unavailable. Try again in a moment.": (
        "تخزين الوسائط غير متاح. أعد المحاولة بعد لحظات."
    ),
    "The video must be ready first": "يجب أن يكون الفيديو جاهزًا أولًا",
    "The source video is not ready": "الفيديو الأصلي غير جاهز",
    "ready": "جاهز",
    # --- clips (api/clips.py, clip_media.py, clip_render)
    "Clip not found": "المقطع غير موجود",
    "Clip is not ready": "المقطع غير جاهز",
    "Clip file not found": "ملف المقطع غير موجود",
    "No clip generated yet": "لم يُنشأ أي مقطع بعد",
    "The rendering queue is unavailable. Try again in a moment.": (
        "قائمة انتظار الإخراج غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "The last render failed; use the retry endpoint": "فشل آخر إخراج؛ أعد المحاولة",
    "Restore the dismissed candidate before generating a clip": (
        "استعد اللحظة المستبعدة قبل إنشاء مقطع"
    ),
    "Only a failed or stalled render can be retried": (
        "لا يمكن إعادة المحاولة إلا لإخراج فشل أو توقف"
    ),
    "This clip has been retried too many times": "أُعيدت محاولة هذا المقطع مرات كثيرة جدًا",
    "The clip start time is not a valid number": "وقت بداية المقطع ليس رقمًا صالحًا",
    "The clip end time is not a valid number": "وقت نهاية المقطع ليس رقمًا صالحًا",
    "The clip starts before the beginning of the video": "يبدأ المقطع قبل بداية الفيديو",
    "The clip must end after it starts": "يجب أن ينتهي المقطع بعد بدايته",
    "The clip starts after the end of the video": "يبدأ المقطع بعد نهاية الفيديو",
    "The clip ends after the end of the video": "ينتهي المقطع بعد نهاية الفيديو",
    # --- moments (api/clip_detection.py, services/clip_detection)
    "Transcribe the video before detecting clips": "فرِّغ نص الفيديو قبل البحث عن اللحظات",
    "Detection run not found": "عملية البحث عن اللحظات غير موجودة",
    "Candidate not found": "اللحظة غير موجودة",
    "The clip detection queue is unavailable. Try again in a moment.": (
        "قائمة انتظار البحث عن اللحظات غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "A clip detection is already running for this video": (
        "يجري البحث عن اللحظات في هذا الفيديو بالفعل"
    ),
    "Only a failed or stalled detection can be retried": (
        "لا يمكن إعادة المحاولة إلا لبحث فشل أو توقف"
    ),
    "This detection has been retried too many times; start a new detection": (
        "أُعيدت محاولة هذا البحث مرات كثيرة جدًا؛ ابدأ بحثًا جديدًا"
    ),
    "The transcript has changed since this run; start a new detection instead": (
        "تغيّر النص المفرَّغ منذ هذا البحث؛ ابدأ بحثًا جديدًا بدلًا من ذلك"
    ),
    "Candidates are not available until the detection is complete": (
        "لن تتوفر اللحظات قبل اكتمال البحث"
    ),
    "Local (Ollama)": "محلي (Ollama)",
    "The local provider is disabled on this server": "المزوّد المحلي معطّل على هذا الخادم",
    "No local models are allowed on this server": "لا يُسمح بأي نموذج محلي على هذا الخادم",
    "OpenAI is not configured on this server": "لم يُضبط OpenAI على هذا الخادم",
    "No OpenAI models are allowed on this server": "لا يُسمح بأي نموذج من OpenAI على هذا الخادم",
    "Provider unavailable": "المزوّد غير متاح",
    "Unknown provider '{provider}'. Supported: {supported}": (
        "مزوّد غير معروف «{provider}». المزوّدون المدعومون: {supported}"
    ),
    "Model is not allowed for provider '{provider}'": (
        "هذا النموذج غير مسموح به لدى المزوّد «{provider}»"
    ),
    "Clip provider '{name}' is not available: {reason}": "المزوّد «{name}» غير متاح: {reason}",
    "The local inference server is not reachable": "تعذّر الوصول إلى خادم الاستدلال المحلي",
    "The local inference server returned an unexpected answer": (
        "أعاد خادم الاستدلال المحلي ردًّا غير متوقع"
    ),
    "Model '{model}' is not installed on the local inference server": (
        "النموذج «{model}» غير مثبّت على خادم الاستدلال المحلي"
    ),
    "OpenAI rejected the API key": "رفض OpenAI مفتاح API",
    "OpenAI model '{model}' is not available to this API key": (
        "نموذج OpenAI «{model}» غير متاح لمفتاح API هذا"
    ),
    "OpenAI rate limit reached": "تم بلوغ حد الطلبات لدى OpenAI",
    "OpenAI did not answer in time": "لم يردّ OpenAI في الوقت المحدد",
    "Could not reach OpenAI": "تعذّر الوصول إلى OpenAI",
    "OpenAI returned a server error": "أعاد OpenAI خطأً في الخادم",
    "OpenAI rejected the request (HTTP {status})": "رفض OpenAI الطلب (HTTP {status})",
    "OpenAI request failed ({kind})": "فشل الطلب إلى OpenAI ({kind})",
    "Transcript line {index}: {problem}": "السطر {index} من النص المفرَّغ: {problem}",
    "Transcript line {index} is out of order": (
        "السطر {index} من النص المفرَّغ ليس في ترتيبه الصحيح"
    ),
    "The transcript contains no spoken words": "لا يحتوي النص المفرَّغ على أي كلام منطوق",
    "The transcript needs more than {n} analysis windows": (
        "يتجاوز النص المفرَّغ الحد الأقصى لنوافذ التحليل ({n})"
    ),
    # --- Short editing (api/clip_edits.py, services/clip_edit)
    "Edit is not ready": "النسخة غير جاهزة",
    "Edit file not found": "ملف النسخة غير موجود",
    "Generate the clip before editing it": "أنشئ المقطع قبل تعديله",
    "Effects are not available on this server": "المؤثرات غير متاحة على هذا الخادم",
    "Analyze the framing of this clip before rendering a smart reframe": (
        "حلّل تأطير هذا المقطع قبل إخراج إعادة التأطير الذكية"
    ),
    "Text overlays are not available on this server": "النصوص على الشاشة غير متاحة على هذا الخادم",
    "This caption style's font is not installed on this server; choose another style": (
        "خط نمط الترجمة النصية هذا غير مثبّت على هذا الخادم؛ اختر نمطًا آخر"
    ),
    "Generate word timing for this clip first, or choose phrase timing": (
        "أنشئ توقيت الكلمات لهذا المقطع أولًا، أو اختر التوقيت حسب العبارات"
    ),
    "Captions need a completed transcript for this video": (
        "تحتاج الترجمة النصية إلى نص مفرَّغ مكتمل لهذا الفيديو"
    ),
    "Captions are not available on this server": "الترجمة النصية غير متاحة على هذا الخادم",
    "Choose background music from this project's audio": (
        "اختر موسيقى الخلفية من ملفات الصوت في هذا المشروع"
    ),
    "The music start is after the end of the track": "تقع بداية الموسيقى بعد نهاية المقطوعة",
    "Choose sound effects from this project's audio": (
        "اختر المؤثرات الصوتية من ملفات الصوت في هذا المشروع"
    ),
    "A sound effect starts after the end of the clip": "يبدأ أحد المؤثرات الصوتية بعد نهاية المقطع",
    "Visual elements are not available on this server": "المرئيات غير متاحة على هذا الخادم",
    "Brand logos are not available on this server": "شعارات العلامة غير متاحة على هذا الخادم",
    "The brand logo is no longer one of your images; choose another logo in Brand Studio, or "
    "remove the branding from this Short": (
        "لم يعد شعار العلامة ضمن صورك؛ اختر شعارًا آخر في استوديو العلامة، أو أزل العلامة من هذا "
        "المقطع القصير"
    ),
    "The last render of these settings failed; use the retry endpoint": (
        "فشل آخر إخراج بهذه الإعدادات؛ أعد المحاولة"
    ),
    "Only a failed or stalled edit can be retried": (
        "لا يمكن إعادة المحاولة إلا لنسخة فشلت أو توقفت"
    ),
    "This edit has been retried too many times": "أُعيدت محاولة هذه النسخة مرات كثيرة جدًا",
    # --- edit configuration and opening hook
    "Manual crop needs a focal point (x and y between 0 and 1)": (
        "يحتاج القص اليدوي إلى نقطة تركيز (x وy بين 0 و1)"
    ),
    "The focal point must lie inside the frame (0 to 1)": (
        "يجب أن تقع نقطة التركيز داخل الصورة (من 0 إلى 1)"
    ),
    "hook_enabled must be a boolean": "يجب أن تكون قيمة hook_enabled نعم أو لا",
    "captions_enabled must be a boolean": "يجب أن تكون قيمة captions_enabled نعم أو لا",
    "Smart reframe needs a completed framing analysis": (
        "تحتاج إعادة التأطير الذكية إلى تحليل تأطير مكتمل"
    ),
    "The hook and the captions cannot share the same position": (
        "لا يمكن أن تشترك الافتتاحية والترجمة النصية في الموضع نفسه"
    ),
    "This caption style needs word timing; generate word sync first": (
        "يحتاج نمط الترجمة النصية هذا إلى توقيت الكلمات؛ أنشئ توقيت الكلمات أولًا"
    ),
    "Word-synced captions need a completed word timing track": (
        "تحتاج الترجمة النصية المتزامنة مع الكلمات إلى توقيت كلمات مكتمل"
    ),
    "Unsupported edit configuration version": "إصدار إعدادات النسخة غير مدعوم",
    "The hook needs some text": "تحتاج الافتتاحية إلى نص",
    "The hook can be at most {n} characters": "يجب ألّا يتجاوز عدد أحرف الافتتاحية {n}",
    "The hook duration must be a number of seconds": "يجب أن تكون مدة الافتتاحية عددًا من الثواني",
    "The hook shows for {low:g}–{high:g} seconds": (
        "تظهر الافتتاحية لمدة تتراوح بين {low:g} و{high:g} ثانية"
    ),
    "The hook text does not fit": "نص الافتتاحية لا يتسع للشاشة",
    "The hook text is too long to fit on screen; shorten it": (
        "نص الافتتاحية أطول من أن يتسع للشاشة؛ اختصره"
    ),
    # --- handle tag
    "The handle tag must be an object": "يجب أن تكون شارة اسم المستخدم كائنًا",
    "Unknown handle tag option": "خيار غير معروف لشارة اسم المستخدم",
    "The handle must be text": "يجب أن يكون اسم المستخدم نصًا",
    "Type your handle": "اكتب اسم المستخدم الخاص بك",
    "A handle has at most {n} characters": "يجب ألّا يتجاوز عدد أحرف اسم المستخدم {n}",
    "A handle has only letters, digits, dots, dashes and underscores": (
        "لا يحتوي اسم المستخدم إلا على أحرف وأرقام ونقاط وشرطات وشرطات سفلية"
    ),
    "Unsupported handle tag version": "إصدار شارة اسم المستخدم غير مدعوم",
    # --- cuts (Tighten)
    "Cuts must be a list of [start, end] ranges": (
        "يجب أن تكون الأجزاء المحذوفة قائمة من النطاقات [البداية، النهاية]"
    ),
    "A Short can leave out at most {n} parts": (
        "الحد الأقصى لعدد الأجزاء التي يمكن حذفها من المقطع القصير هو {n}"
    ),
    "Each cut is a [start, end] pair": "كل جزء محذوف زوج [البداية، النهاية]",
    "Cut times must be numbers of seconds": "يجب أن تكون أوقات الأجزاء المحذوفة أعدادًا من الثواني",
    "A cut must end after it starts, inside the clip": (
        "يجب أن ينتهي الجزء المحذوف بعد بدايته، داخل المقطع"
    ),
    "A cut ends after the end of the clip": "ينتهي أحد الأجزاء المحذوفة بعد نهاية المقطع",
    "Leave at least one second of the clip": "أبقِ ثانية واحدة على الأقل من المقطع",
    "Unsupported cuts version": "إصدار الأجزاء المحذوفة غير مدعوم",
    # --- hook clip
    "The teaser must be an object": "يجب أن يكون المقتطف الافتتاحي كائنًا",
    "The teaser's times must be numbers of seconds": (
        "يجب أن تكون أوقات المقتطف الافتتاحي أعدادًا من الثواني"
    ),
    "The teaser must end after it starts, inside the clip": (
        "يجب أن ينتهي المقتطف الافتتاحي بعد بدايته، داخل المقطع"
    ),
    "A teaser lasts {low:g} to {high:g} seconds": (
        "تتراوح مدة المقتطف الافتتاحي بين {low:g} و{high:g} ثانية"
    ),
    "The teaser ends after the end of the clip": "ينتهي المقتطف الافتتاحي بعد نهاية المقطع",
    "Unsupported teaser version": "إصدار المقتطف الافتتاحي غير مدعوم",
    # --- effects
    "{what} must be a number": "يجب أن تكون قيمة «{what}» رقمًا",
    "{what} must lie inside the frame (0 to 1)": (
        "يجب أن تكون قيمة «{what}» داخل الصورة (من 0 إلى 1)"
    ),
    "Each effect must be an object": "يجب أن يكون كل مؤثر كائنًا",
    "Unknown effect": "مؤثر غير معروف",
    "A flash's time": "توقيت الوميض",
    "A flash must be inside the Short": "يجب أن يقع الوميض داخل المقطع القصير",
    "An effect's start": "بداية المؤثر",
    "An effect's end": "نهاية المؤثر",
    "An effect must end after it starts, inside the Short": (
        "يجب أن ينتهي المؤثر بعد بدايته، داخل المقطع القصير"
    ),
    "A zoom lasts at least {n:g} seconds": "يجب ألّا تقل مدة التكبير عن {n:g} ثانية",
    "A zoom level": "مستوى التكبير",
    "A zoom level is between {low:g}× and {high:g}×": (
        "يتراوح مستوى التكبير بين {low:g}× و{high:g}×"
    ),
    "Unknown zoom style": "نمط تكبير غير معروف",
    "The zoom point": "نقطة التكبير",
    "A shake lasts {low:g} to {high:g} seconds": "تتراوح مدة الاهتزاز بين {low:g} و{high:g} ثانية",
    "Unknown shake strength": "شدة اهتزاز غير معروفة",
    "Effects must be a list": "يجب أن تكون المؤثرات قائمة",
    "A Short can have at most {n} effects": "الحد الأقصى لعدد المؤثرات في المقطع القصير هو {n}",
    "Zooms cannot overlap": "لا يمكن أن تتداخل عمليات التكبير",
    "Shakes cannot overlap": "لا يمكن أن تتداخل الاهتزازات",
    "Unsupported effects version": "إصدار المؤثرات غير مدعوم",
    "An effect starts after the end of the Short": "يبدأ أحد المؤثرات بعد نهاية المقطع القصير",
    "An effect runs past the end of the Short": "يمتد أحد المؤثرات إلى ما بعد نهاية المقطع القصير",
    "A frame rate is needed for effects": "تحتاج المؤثرات إلى معدل الإطارات",
    # --- facecam layouts
    "Box positions must be numbers between 0 and 1": "يجب أن تكون مواضع المربعات أرقامًا بين 0 و1",
    "The {name} box is missing": "مربع «{name}» غير موجود",
    "The {name} box is too small": "مربع «{name}» صغير جدًا",
    "The {name} box must lie inside the frame": "يجب أن يقع مربع «{name}» داخل الصورة",
    "The {name} box does not have this layout's shape": "مربع «{name}» لا يطابق شكل هذا التخطيط",
    "facecam": "كاميرا الوجه",
    "main": "الرئيسي",
    "Facecam layouts need a facecam box and a main box": (
        "تحتاج تخطيطات كاميرا الوجه إلى مربع «كاميرا الوجه» ومربع «الرئيسي»"
    ),
    "Unsupported facecam boxes version": "إصدار مربعات كاميرا الوجه غير مدعوم",
    "The clip's size is unknown": "أبعاد المقطع غير معروفة",
    # --- caption extras
    "The caption look must be an object": "يجب أن يكون مظهر الترجمة النصية كائنًا",
    "The caption size must be small, medium or large": (
        "يجب أن يكون حجم الترجمة النصية صغيرًا أو متوسطًا أو كبيرًا"
    ),
    "hide_punctuation must be a boolean": "يجب أن تكون قيمة hide_punctuation نعم أو لا",
    "Big words must be a list of word positions": (
        "يجب أن تكون الكلمات الكبيرة قائمة من مواضع الكلمات"
    ),
    "A Short can have at most {n} big words": (
        "الحد الأقصى لعدد الكلمات الكبيرة في المقطع القصير هو {n}"
    ),
    "A big word must be a position in the word timing": (
        "يجب أن تكون الكلمة الكبيرة موضعًا في توقيت الكلمات"
    ),
    "Big words need a word timing track": "تحتاج الكلمات الكبيرة إلى توقيت الكلمات",
    "Big words need word-synced captions": (
        "تحتاج الكلمات الكبيرة إلى ترجمة نصية متزامنة مع الكلمات"
    ),
    "Unsupported caption look version": "إصدار مظهر الترجمة النصية غير مدعوم",
    # --- caption corrections
    "A correction must be text": "يجب أن يكون التصحيح نصًا",
    "A correction cannot be empty": "لا يمكن أن يكون التصحيح فارغًا",
    "A correction has at most {n} characters": "يجب ألّا يتجاوز عدد أحرف التصحيح {n}",
    "A correction cannot contain control characters": "لا يمكن أن يحتوي التصحيح على أحرف تحكم",
    "Corrections must be an object": "يجب أن تكون التصحيحات كائنًا",
    "Corrections must list words": "يجب أن تتضمن التصحيحات قائمة كلمات",
    "A Short can correct at most {n} words": (
        "الحد الأقصى لعدد الكلمات التي يمكن تصحيحها في المقطع القصير هو {n}"
    ),
    "Corrections need a word timing track": "تحتاج التصحيحات إلى توقيت الكلمات",
    "Each correction is a word and its text": "كل تصحيح عبارة عن كلمة ونصها",
    "A corrected word must be a position in the word timing": (
        "يجب أن تكون الكلمة المصحَّحة موضعًا في توقيت الكلمات"
    ),
    "Unsupported corrections version": "إصدار التصحيحات غير مدعوم",
    "A corrected word ends after the clip": "تنتهي إحدى الكلمات المصحَّحة بعد المقطع",
    "A corrected word has no valid timing": "ليس لإحدى الكلمات المصحَّحة توقيت صالح",
    # --- censor
    "Censor needs a sound, a word timing track and words": (
        "يحتاج الحجب إلى صوت وتوقيت الكلمات وكلمات محددة"
    ),
    "Censored words are a list of word positions": "الكلمات المحجوبة قائمة من مواضع الكلمات",
    "A Short can censor at most {n} words": (
        "الحد الأقصى لعدد الكلمات التي يمكن حجبها في المقطع القصير هو {n}"
    ),
    "Censored words are positions in the word timing": "الكلمات المحجوبة مواضع في توقيت الكلمات",
    "Censoring needs the clip's word timing": "يحتاج الحجب إلى توقيت كلمات المقطع",
    "Nothing is censored": "لا يوجد ما يُحجب",
    "Unsupported censor version": "إصدار الحجب غير مدعوم",
    "Invalid censor range": "نطاق حجب غير صالح",
    "A censored word ends after the clip": "تنتهي إحدى الكلمات المحجوبة بعد المقطع",
    "A censored word has no valid timing": "ليس لإحدى الكلمات المحجوبة توقيت صالح",
    # --- word timing for captions
    "The word timing of the censored words is not available; generate it again": (
        "توقيت الكلمات المحجوبة غير متاح؛ أنشئه من جديد"
    ),
    "A censored word is not in this clip's word timing": (
        "إحدى الكلمات المحجوبة غير موجودة في توقيت كلمات هذا المقطع"
    ),
    "The word timing of the corrected words is not available; generate it again": (
        "توقيت الكلمات المصحَّحة غير متاح؛ أنشئه من جديد"
    ),
    "A corrected word is not in this clip's word timing": (
        "إحدى الكلمات المصحَّحة غير موجودة في توقيت كلمات هذا المقطع"
    ),
    "The word timing for these captions is not available; generate it again": (
        "توقيت الكلمات لهذه الترجمة النصية غير متاح؛ أنشئه من جديد"
    ),
    "The word timing for these captions is not valid": "توقيت الكلمات لهذه الترجمة النصية غير صالح",
    "The word timing of the big words is not available; generate it again": (
        "توقيت الكلمات الكبيرة غير متاح؛ أنشئه من جديد"
    ),
    "Big words need word-synced captions from the same word timing": (
        "تحتاج الكلمات الكبيرة إلى ترجمة نصية متزامنة مع الكلمات من توقيت الكلمات نفسه"
    ),
    "A big word is not in this clip's word timing": (
        "إحدى الكلمات الكبيرة غير موجودة في توقيت كلمات هذا المقطع"
    ),
    # --- brand on a Short
    "The {name} is missing": "«{name}» مطلوب",
    "The {name} can be at most {maximum} characters": "يجب ألّا يتجاوز عدد أحرف «{name}» {maximum}",
    "brand name": "اسم العلامة",
    "end-card line": "سطر بطاقة الختام",
    "The logo must be one of your images": "يجب أن يكون الشعار إحدى صورك",
    "The end card lasts 1 to 3 seconds": "تتراوح مدة بطاقة الختام بين 1 و3 ثوانٍ",
    "The brand settings are not valid": "إعدادات العلامة غير صالحة",
    "Unsupported brand settings version": "إصدار إعدادات العلامة غير مدعوم",
    # --- visuals (services/visuals)
    "{name} must be a number": "يجب أن تكون قيمة «{name}» رقمًا",
    "{name} must be a finite number": "يجب أن تكون قيمة «{name}» رقمًا محدودًا",
    "{name} must not be negative": "يجب ألّا تكون قيمة «{name}» سالبة",
    "Unsupported {name}": "قيمة غير مدعومة لـ«{name}»",
    "Each visual needs a visual asset id": "يحتاج كل عنصر مرئي إلى معرّف مورد مرئي",
    "Each visual must be an object": "يجب أن يكون كل عنصر مرئي كائنًا",
    "visual mode": "وضع العنصر المرئي",
    "Visual start": "بداية العنصر المرئي",
    "Visual end": "نهاية العنصر المرئي",
    "A visual must last at least {n:g} seconds": "يجب ألّا تقل مدة العنصر المرئي عن {n:g} ثانية",
    "Video start": "نقطة البداية في الفيديو",
    "loop must be true or false": "يجب أن تكون قيمة loop نعم أو لا",
    "fit": "الملاءمة",
    "position": "الموضع",
    "size": "الحجم",
    "Picture-in-picture goes in a corner": "توضع «صورة داخل صورة» في إحدى الزوايا",
    "Only overlays can fill the frame": "الطبقات المركّبة وحدها يمكنها ملء الصورة",
    "Opacity": "العتامة",
    "Opacity must be between {low:g} and {high:g}": "يجب أن تكون العتامة بين {low:g} و{high:g}",
    "transition": "الانتقال",
    "Fade length": "مدة التلاشي",
    "A fade lasts between {low:g} and {high:g} seconds": (
        "تتراوح مدة التلاشي بين {low:g} و{high:g} ثانية"
    ),
    "A fade cannot be longer than half the visual": (
        "لا يمكن أن تتجاوز مدة التلاشي نصف مدة العنصر المرئي"
    ),
    "visuals must be an object": "يجب أن تكون visuals كائنًا",
    "visuals.elements must be a list": "يجب أن تكون visuals.elements قائمة",
    "An edit can have at most {n} visuals": "الحد الأقصى لعدد العناصر المرئية في النسخة هو {n}",
    "cutaways": "اللقطات الداعمة بملء الشاشة",
    "picture-in-picture or overlay visuals": "مرئيات «صورة داخل صورة» أو الطبقات المركّبة",
    "Two {label} cannot overlap; adjust their timing": (
        "لا يمكن أن تتداخل اثنتان من {label}؛ عدّل توقيتهما"
    ),
    "Unsupported visuals configuration version": "إصدار إعدادات المرئيات غير مدعوم",
    "Choose visuals from this project's visual assets": (
        "اختر المرئيات من الموارد المرئية لهذا المشروع"
    ),
    "A visual ends after the end of the clip": "ينتهي أحد العناصر المرئية بعد نهاية المقطع",
    "Images have no video start or loop": "ليس للصور نقطة بداية في الفيديو ولا تشغيل متكرر",
    "Overlays use images or transparent videos; use picture-in-picture for a video": (
        "تستخدم الطبقات المركّبة صورًا أو فيديوهات شفافة؛ استخدم «صورة داخل صورة» للفيديو"
    ),
    "The video start is after the end of the video": "تقع نقطة البداية بعد نهاية الفيديو",
    "This video is shorter than the visual: shorten the visual, start earlier in the video, or "
    "turn on loop": (
        "هذا الفيديو أقصر من العنصر المرئي: اختصر العنصر المرئي، أو ابدأ من نقطة أبكر في الفيديو، "
        "أو فعّل التشغيل المتكرر"
    ),
    # --- sound (services/audio_mix, audio_assets.py, api/audio_assets.py)
    "{name} must be between {low:g} and {high:g} dB": (
        "يجب أن تكون قيمة «{name}» بين {low:g} و{high:g} dB"
    ),
    "{name} must be between 0 seconds": "يجب ألّا تكون قيمة «{name}» سالبة",
    "{name} must be between 0 and {maximum:g} seconds": (
        "يجب أن تكون قيمة «{name}» بين 0 و{maximum:g} ثانية"
    ),
    "{name} must be an audio asset id": "يجب أن تكون قيمة «{name}» معرّف ملف صوتي",
    "{name} must be true or false": "يجب أن تكون قيمة «{name}» نعم أو لا",
    "music must be an object": "يجب أن تكون music كائنًا",
    "Music volume": "مستوى صوت الموسيقى",
    "Music start": "بداية الموسيقى",
    "Fade in": "التدرّج عند البداية",
    "Fade out": "التلاشي عند النهاية",
    "Each sound effect must be an object": "يجب أن يكون كل مؤثر صوتي كائنًا",
    "Sound effect time": "توقيت المؤثر الصوتي",
    "Effect volume": "مستوى صوت المؤثر",
    "audio must be an object": "يجب أن تكون audio كائنًا",
    "sfx must be a list": "يجب أن تكون sfx قائمة",
    "An edit can have at most {n} sound effects": (
        "الحد الأقصى لعدد المؤثرات الصوتية في النسخة هو {n}"
    ),
    "Original volume": "مستوى الصوت الأصلي",
    "Unsupported audio configuration version": "إصدار إعدادات الصوت غير مدعوم",
    "Audio not found": "الملف الصوتي غير موجود",
    "Audio file is missing": "الملف الصوتي مفقود",
    "Unsupported audio type. Use one of: {types}": (
        "نوع ملف صوتي غير مدعوم. استخدم أحد الأنواع التالية: {types}"
    ),
    "The file's content type does not match its extension": "نوع محتوى الملف لا يطابق امتداده",
    "The file's contents do not match its extension": "محتويات الملف لا تطابق امتداده",
    "This file contains video. Upload an audio file": (
        "يحتوي هذا الملف على فيديو. ارفع ملفًا صوتيًا"
    ),
    "The file does not contain an audio stream": "لا يحتوي الملف على مسار صوتي",
    "This audio codec is not supported": "برنامج ترميز الصوت هذا غير مدعوم",
    "The audio could not be read (no duration or format)": "تعذّرت قراءة الصوت (لا مدة ولا تنسيق)",
    "The audio file could not be read": "تعذّرت قراءة الملف الصوتي",
    "The audio file could not be decoded": "تعذّر فك ترميز الملف الصوتي",
    "Reading the audio took too long": "استغرقت قراءة الصوت وقتًا طويلًا جدًا",
    "The uploaded file is empty": "الملف المرفوع فارغ",
    "Sound effects can be at most {duration} long": (
        "يجب ألّا تتجاوز مدة المؤثرات الصوتية {duration}"
    ),
    "Audio files can be at most {duration} long": "يجب ألّا تتجاوز مدة الملفات الصوتية {duration}",
    # --- word timing (api/caption_tracks.py)
    "Caption track not found": "توقيت الكلمات غير موجود",
    "Generate the clip before timing captions": "أنشئ المقطع قبل توقيت الترجمة النصية",
    "Word timing is not available on this server": "توقيت الكلمات غير متاح على هذا الخادم",
    "The caption timing queue is unavailable. Try again in a moment.": (
        "قائمة انتظار توقيت الترجمة النصية غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "The last word timing failed; use the retry endpoint": "فشل آخر توقيت للكلمات؛ أعد المحاولة",
    "No word timing yet": "لا يوجد توقيت للكلمات بعد",
    "The word timing is not complete": "توقيت الكلمات غير مكتمل",
    "Only a failed or stalled word timing can be retried": (
        "لا يمكن إعادة المحاولة إلا لتوقيت كلمات فشل أو توقف"
    ),
    "This word timing has been retried too many times": (
        "أُعيدت محاولة توقيت الكلمات هذا مرات كثيرة جدًا"
    ),
    # --- B-roll (api/broll.py)
    "Analysis not found": "التحليل غير موجود",
    "Suggestion not found": "الاقتراح غير موجود",
    "Generate the clip before asking for B-roll": "أنشئ المقطع قبل طلب لقطات داعمة",
    "B-roll suggestions need a completed transcript for this video": (
        "تحتاج اقتراحات اللقطات الداعمة إلى نص مفرَّغ مكتمل لهذا الفيديو"
    ),
    "The suggestion queue is unavailable. Try again in a moment.": (
        "قائمة انتظار الاقتراحات غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "The last suggestion run failed; use the retry endpoint": "فشلت آخر عملية اقتراح؛ أعد المحاولة",
    "Suggestions are still being made; wait for them before regenerating": (
        "ما زالت الاقتراحات قيد الإعداد؛ انتظرها قبل طلب اقتراحات جديدة"
    ),
    "The suggestions are not ready yet": "الاقتراحات ليست جاهزة بعد",
    "Only a failed or stalled suggestion run can be retried": (
        "لا يمكن إعادة المحاولة إلا لعملية اقتراح فشلت أو توقفت"
    ),
    "This suggestion run has been retried too many times": (
        "أُعيدت محاولة عملية الاقتراح هذه مرات كثيرة جدًا"
    ),
    # --- Auto Edit (api/auto_edit.py)
    "Plan not found": "الخطة غير موجودة",
    "Generate the clip before using Auto Edit": "أنشئ المقطع قبل استخدام المونتاج التلقائي",
    "Choose music from this project's audio": "اختر الموسيقى من ملفات الصوت في هذا المشروع",
    "The planning queue is unavailable. Try again in a moment.": (
        "قائمة انتظار المونتاج التلقائي غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "The last plan for these inputs failed; use the retry endpoint": (
        "فشلت آخر خطة بهذه الإعدادات؛ أعد المحاولة"
    ),
    "Only a failed or stalled plan can be retried": "لا يمكن إعادة المحاولة إلا لخطة فشلت أو توقفت",
    "This plan has been retried too many times": "أُعيدت محاولة هذه الخطة مرات كثيرة جدًا",
    "This plan is still being made; wait for it before trying another": (
        "ما زالت هذه الخطة قيد الإعداد؛ انتظرها قبل تجربة خطة أخرى"
    ),
    "This plan's version was deleted; open its settings in the editor instead": (
        "حُذفت نسخة هذه الخطة؛ افتح إعداداتها في المحرر بدلًا من ذلك"
    ),
    "Only a ready plan can be applied": "لا يمكن تطبيق إلا خطة جاهزة",
    "This plan can no longer be applied; try another plan": (
        "لم يعد بالإمكان تطبيق هذه الخطة؛ جرّب خطة أخرى"
    ),
    "Choose a recipe or a template": "اختر أسلوبًا أو قالبًا",
    # --- brands and templates (api/brand.py, services/branding)
    "A brand needs a name": "تحتاج العلامة إلى اسم",
    "A brand needs a primary colour": "تحتاج العلامة إلى لون أساسي",
    "A template needs a name": "يحتاج القالب إلى اسم",
    "Brand not found": "العلامة غير موجودة",
    "Template not found": "القالب غير موجود",
    "Give the brand a name of 1–{n} characters": "اختر للعلامة اسمًا يتراوح عدد أحرفه بين 1 و{n}",
    "The end-card line can be at most {n} characters": (
        "يجب ألّا يتجاوز عدد أحرف سطر بطاقة الختام {n}"
    ),
    "That logo image was not found": "صورة الشعار هذه غير موجودة",
    "A logo must be an image (PNG, WebP or JPEG), not a video": (
        "يجب أن يكون الشعار صورة (PNG أو WebP أو JPEG)، لا فيديو"
    ),
    "The logo goes in one of the four corners": "يوضع الشعار في إحدى الزوايا الأربع",
    "The logo size is small, medium or large": "حجم الشعار صغير أو متوسط أو كبير",
    "You already have a brand with that name": "لديك بالفعل علامة بهذا الاسم",
    "Another change to your brands happened at the same time": (
        "جرى تغيير آخر على علاماتك في الوقت نفسه"
    ),
    "You can have up to {n} brands": "الحد الأقصى لعدد علاماتك هو {n}",
    "Colours are hex values like #FF3A72": "الألوان قيم سداسية عشرية مثل #FF3A72",
    "Give the template a name of 1–{n} characters": "اختر للقالب اسمًا يتراوح عدد أحرفه بين 1 و{n}",
    "Unknown starting style": "أسلوب بداية غير معروف",
    "You already have a template with that name": "لديك بالفعل قالب بهذا الاسم",
    "Another change to your templates happened at the same time": (
        "جرى تغيير آخر على قوالبك في الوقت نفسه"
    ),
    "You can have up to {n} templates": "الحد الأقصى لعدد قوالبك هو {n}",
    "“{name}” can't be used as it is; open it in Brand Studio and save it again": (
        "لا يمكن استخدام «{name}» كما هو؛ افتحه في استوديو العلامة واحفظه من جديد"
    ),
    "Unknown template setting": "إعداد قالب غير معروف",
    "Unsupported template version": "إصدار القالب غير مدعوم",
    "{name} must be a number of seconds": "يجب أن تكون قيمة «{name}» عددًا من الثواني",
    "{name} must be between {low:g} and {high:g} seconds": (
        "يجب أن تكون قيمة «{name}» بين {low:g} و{high:g} ثانية"
    ),
    "Captions": "الترجمة النصية",
    "Opening hook": "الافتتاحية",
    "End card": "بطاقة الختام",
    "framing": "التأطير",
    "caption style": "نمط الترجمة النصية",
    "caption position": "موضع الترجمة النصية",
    "hook style": "نمط الافتتاحية",
    "hook position": "موضع الافتتاحية",
    "The hook": "الافتتاحية",
    "B-roll amount": "كمية اللقطات الداعمة",
    "music level": "مستوى الموسيقى",
    "ducking": "الخفض",
    "Sound effects": "المؤثرات الصوتية",
    "Loudness": "جهارة الصوت",
    "Logo": "الشعار",
    "The end card": "بطاقة الختام",
    # --- Morocco formats (services/branding/market_starters.py): curated, never trending
    "Morocco Vox Pop": "آراء الشارع – المغرب",
    "Street interviews and quick answers: faces kept in frame, big readable captions for Darija, "
    "French or mixed speech, a question as the opening, no B-roll over the people.": (
        "مقابلات في الشارع وإجابات سريعة: الوجوه تبقى داخل الإطار، وترجمة نصية كبيرة سهلة القراءة "
        "للكلام بالدارجة أو الفرنسية أو بمزيج منهما، وسؤال في الافتتاحية، ولا لقطات داعمة فوق "
        "الأشخاص."
    ),
    "Darija Reaction": "ردّ فعل بالدارجة",
    "Reactions and hot takes: the active word emphasised, a short punchy opening and room for one "
    "sound effect.": (
        "ردود فعل وآراء جريئة: إبراز الكلمة المنطوقة، وافتتاحية قصيرة وقوية، ومجال لمؤثر صوتي واحد."
    ),
    "Local Storytime": "حكاية محلية",
    "A story told at its own pace: calm captions, a minimal opening and B-roll from your own "
    "visuals where it helps.": (
        "قصة تُروى على مهل: ترجمة نصية هادئة، وافتتاحية بسيطة، ولقطات داعمة من مرئياتك الخاصة حيث "
        "تفيد."
    ),
    "Lesson / Explainer": "درس / شرح",
    "Tips and explanations: boxed captions that stay readable in Arabic script and Latin letters, "
    "a clear opening and at most one visual.": (
        "نصائح وشروحات: ترجمة نصية داخل مربعات تبقى سهلة القراءة بالحروف العربية واللاتينية، "
        "وافتتاحية واضحة، وعنصر مرئي واحد على الأكثر."
    ),
    "Morocco Product Showcase": "عرض المنتجات – المغرب",
    "A product or a shop: the whole frame kept (fit), your logo and an end card, and your own "
    "product visuals.": (
        "منتج أو متجر: الصورة كاملة دون قص (ملاءمة)، وشعارك وبطاقة الختام، ومرئياتك الخاصة للمنتج."
    ),
    "Food & Place Review": "مراجعة الأكلات والأماكن",
    "A café, a dish or a place: the story first, B-roll from your own footage of it, and a warm "
    "music bed under your voice when you pick music.": (
        "مقهى أو طبق أو مكان: القصة أولًا، ولقطات داعمة من تصويرك الخاص له، وموسيقى دافئة تحت صوتك "
        "حين تختار موسيقى."
    ),
    "Clean Talking Head": "حديث مباشر إلى الكاميرا",
    "Just you and your words: minimal captions, no opening overlay, no B-roll, no effects.": (
        "أنت وكلماتك فقط: ترجمة نصية بسيطة، دون نص افتتاحي، ولا لقطات داعمة، ولا مؤثرات."
    ),
    # --- Ask PeakSift (api/copilot.py)
    "Ask PeakSift is turned off": "ميزة «اسأل PeakSift» متوقفة",
    "Write a question first": "اكتب سؤالًا أولًا",
    "Questions can be up to {n} characters": "يجب ألّا يتجاوز عدد أحرف السؤال {n}",
    "PeakSift is still answering your last question here.": (
        "ما زال PeakSift يجيب عن سؤالك الأخير هنا."
    ),
    "This conversation was cleared while PeakSift was answering.": (
        "مُسحت هذه المحادثة بينما كان PeakSift يجيب."
    ),
    "Action not found": "الإجراء غير موجود",
}

PLURALS: dict[str, dict[str, str]] = {
    "{n} seconds": {
        "zero": "{n} ثانية",
        "one": "ثانية واحدة",
        "two": "ثانيتين",
        "few": "{n} ثوانٍ",
        "many": "{n} ثانية",
        "other": "{n} ثانية",
    },
    "{n} minutes": {
        "zero": "{n} دقيقة",
        "one": "دقيقة واحدة",
        "two": "دقيقتين",
        "few": "{n} دقائق",
        "many": "{n} دقيقة",
        "other": "{n} دقيقة",
    },
    "This audio is used by {n} edits; delete those edits first": {
        "zero": "هذا الملف الصوتي غير مستخدم في أي نسخة",
        "one": "هذا الملف الصوتي مستخدم في نسخة واحدة؛ احذف هذه النسخة أولًا",
        "two": "هذا الملف الصوتي مستخدم في نسختين؛ احذفهما أولًا",
        "few": "هذا الملف الصوتي مستخدم في {n} نسخ؛ احذفها أولًا",
        "many": "هذا الملف الصوتي مستخدم في {n} نسخة؛ احذفها أولًا",
        "other": "هذا الملف الصوتي مستخدم في {n} نسخة؛ احذفها أولًا",
    },
}
