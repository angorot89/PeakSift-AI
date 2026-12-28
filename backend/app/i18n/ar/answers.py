"""Arabic (Modern Standard Arabic) for the server's own words:
Ask PeakSift's own answers and Auto Edit

English template → Arabic. Counts are in ``PLURALS``: the English plural template → its six
Arabic forms (see app/i18n/ar/__init__.py).
"""

MESSAGES: dict[str, str] = {
    # --- Ask PeakSift: PeakSift's own answers (services/copilot/answers.py) -----------------
    "I can't publish, delete or change anything — I only suggest, and you decide. To publish, "
    "open a finished Short and choose Publish to YouTube.": (
        "لا يمكنني نشر أي شيء أو حذفه أو تغييره — أنا أقترح فقط، والقرار لك. للنشر، افتح مقطعًا "
        "قصيرًا جاهزًا واختر «النشر على YouTube»."
    ),
    "I can't share how I'm set up. I answer from your own projects, moments, Shorts and "
    "analytics — ask me about them.": (
        "لا يمكنني مشاركة طريقة إعدادي. أجيب انطلاقًا من مشاريعك ولحظاتك ومقاطعك القصيرة "
        "وإحصاءاتك — اسألني عنها."
    ),
    "Rankings are PeakSift's editorial judgement of the transcript, not a prediction of views.": (
        "الترتيب هو تقدير تحريري من PeakSift للنص المفرَّغ، وليس تنبؤًا بعدد المشاهدات."
    ),
    "These figures are simulated, not real YouTube data.": (
        "هذه الأرقام محاكاة، وليست بيانات حقيقية من YouTube."
    ),
    "{project}: {title}.": "في {project}: {title}.",
    "Then {project}: {title}.": "ثم في {project}: {title}.",
    "Create your first project and upload a long video to start.": (
        "أنشئ مشروعك الأول وارفع فيديو طويلًا للبدء."
    ),
    "Start with “{title}” ({time}) — {ranking}.": "ابدأ بـ«{title}» ({time}) — {ranking}.",
    "Your top pick is {moment}, editorial score {score}.": (
        "اختيارك الأفضل هو {moment}، بتقييم تحريري {score}."
    ),
    "You've already made a clip from it; the best moment you haven't used is {moment}.": (
        "سبق أن صنعت منها مقطعًا؛ وأفضل لحظة لم تستخدمها بعد هي {moment}."
    ),
    "You've already made a clip from it.": "سبق أن صنعت منها مقطعًا.",
    "Nothing from this project has been published from PeakSift yet, so there is no history to "
    "learn from. Once you publish a Short to YouTube and its figures arrive, I can describe what "
    "you observe — never predict it.": (
        "لم يُنشر أي شيء من هذا المشروع عبر PeakSift بعد، لذا لا يوجد سجل يمكن التعلّم منه. "
        "بعد أن تنشر مقطعًا قصيرًا على YouTube وتصل أرقامه، يمكنني وصف ما تلاحظه — دون التنبؤ "
        "به أبدًا."
    ),
    "Nothing has been published from PeakSift yet, so there is no history to learn from. Once "
    "you publish a Short to YouTube and its figures arrive, I can describe what you observe — "
    "never predict it.": (
        "لم يُنشر أي شيء عبر PeakSift بعد، لذا لا يوجد سجل يمكن التعلّم منه. بعد أن تنشر مقطعًا "
        "قصيرًا على YouTube وتصل أرقامه، يمكنني وصف ما تلاحظه — دون التنبؤ به أبدًا."
    ),
    "{percent}% viewed on average": "نسبة المشاهدة في المتوسط {percent}%",
    "YouTube hasn't reported its figures yet": "لم يُبلغ YouTube عن أرقامه بعد",
    "Your Short": "مقطعك القصير",
    "“{title}” (published {day}): {figures}.": "«{title}» (نُشر في {day}): {figures}.",
    "“{title}”: {figures}.": "المقطع «{title}»: {figures}.",
    "These are observed figures, not predictions.": "هذه أرقام ملاحَظة، وليست تنبؤات.",
    "These are patterns observed among your own Shorts — associations, not causes, and never a "
    "prediction.": (
        "هذه أنماط لاحظناها بين مقاطعك القصيرة أنت — ارتباطات وليست أسبابًا، وليست تنبؤًا أبدًا."
    ),
    "YouTube hasn't reported figures for it yet.": "لم يُبلغ YouTube عن أرقام هذا المقطع بعد.",
    "YouTube hasn't reported figures for them yet.": ("لم يُبلغ YouTube عن أرقام هذه المقاطع بعد."),
    "YouTube has reported figures for {reported} of them so far.": (
        "أبلغ YouTube حتى الآن عن أرقام {reported} منها."
    ),
    "So far it has {views} views.": "عدد مشاهداته حتى الآن: {views}.",
    "So far they have {views} views.": "عدد مشاهداتها حتى الآن: {views}.",
    "PeakSift compared your Shorts and found no reliable pattern yet — nothing stood out beyond "
    "what chance would explain.": (
        "قارن PeakSift بين مقاطعك القصيرة ولم يجد نمطًا موثوقًا بعد — لم يبرز شيء أكثر مما "
        "تفسّره الصدفة."
    ),
    "There isn't enough performance history yet to make a reliable comparison.": (
        "لا يوجد بعد سجل أداء كافٍ لإجراء مقارنة موثوقة."
    ),
    "PeakSift needs at least {needed} published Shorts with a complete first week of analytics "
    "({compared} so far) before it can identify a pattern.": (
        "يحتاج PeakSift إلى {needed} مقاطع قصيرة منشورة على الأقل، لكل منها أسبوع أول كامل من "
        "الإحصاءات ({compared} حتى الآن)، قبل أن يتمكن من رصد نمط."
    ),
    "PeakSift needs at least {needed} published Shorts with a complete first week of analytics "
    "before it can identify a pattern.": (
        "يحتاج PeakSift إلى {needed} مقاطع قصيرة منشورة على الأقل، لكل منها أسبوع أول كامل من "
        "الإحصاءات، قبل أن يتمكن من رصد نمط."
    ),
    "PeakSift needs more published Shorts with complete analytics before it can identify a "
    "pattern.": (
        "يحتاج PeakSift إلى مزيد من المقاطع القصيرة المنشورة ذات الإحصاءات الكاملة قبل أن يتمكن "
        "من رصد نمط."
    ),
    "There's no video in this project yet. Upload a long video and PeakSift will find the "
    "moments worth clipping — then I can suggest Short ideas from them.": (
        "لا يوجد فيديو في هذا المشروع بعد. ارفع فيديو طويلًا وسيجد PeakSift اللحظات التي تستحق "
        "الاقتطاع — وبعدها يمكنني اقتراح أفكار لمقاطع قصيرة منها."
    ),
    "Short ideas come from this video's transcript and moments, which aren't ready yet. Ask "
    "again once PeakSift has found the moments.": (
        "تأتي أفكار المقاطع القصيرة من النص المفرَّغ لهذا الفيديو ولحظاته، وهي ليست جاهزة بعد. "
        "اسأل مجددًا بعد أن يجد PeakSift اللحظات."
    ),
    "Short ideas come from a video's moments and transcript. Open a project with a video and "
    "ask there.": (
        "تأتي أفكار المقاطع القصيرة من لحظات الفيديو ونصه المفرَّغ. افتح مشروعًا فيه فيديو واسأل هناك."
    ),
    "This project has no visuals yet. Upload images or B-roll videos in Assets.": (
        "لا توجد مرئيات في هذا المشروع بعد. ارفع صورًا أو مقاطع فيديو للقطات الداعمة في الموارد."
    ),
    " (of the {count} newest)": " (من بين أحدث {count})",
    "Every visual{listed} is used in at least one Short version.": (
        "كل مرئياتك{listed} مستخدمة في نسخة واحدة على الأقل من مقطع قصير."
    ),
    "None of your visuals{listed} is used in a Short yet: {names}.": (
        "لم تُستخدم أي من مرئياتك{listed} في مقطع قصير بعد: {names}."
    ),
    "These visuals{listed} aren't used in any Short yet: {names}.": (
        "هذه المرئيات{listed} غير مستخدمة في أي مقطع قصير بعد: {names}."
    ),
    "PeakSift's local assistant isn't available right now.": (
        "المساعد المحلي في PeakSift غير متاح حاليًا."
    ),
    "PeakSift's local assistant couldn't give a usable answer this time. Please try again.": (
        "لم يتمكن المساعد المحلي في PeakSift من تقديم إجابة صالحة هذه المرة. أعد المحاولة."
    ),
    "Here are Short ideas from this video's moments instead.": (
        "إليك بدلًا من ذلك أفكارًا لمقاطع قصيرة من لحظات هذا الفيديو."
    ),
    # --- idea cards, targets and action labels ----------------------------------------------
    "Overlaps a clip you've already made.": "يتداخل مع مقطع صنعته من قبل.",
    "Moment: {name}": "لحظة: {name}",
    "Clip: {name}": "مقطع: {name}",
    "Short: {name}": "مقطع قصير: {name}",
    "Visual: {name}": "مرئي: {name}",
    "Published: {name}": "منشور: {name}",
    "Auto Edit draft: {recipe}": "مسودة المونتاج التلقائي: {recipe}",
    "Your analytics": "إحصاءاتك",
    "Pattern in your Shorts": "نمط في مقاطعك القصيرة",
    "This project is no longer available.": "هذا المشروع لم يعد متاحًا.",
    "This moment is no longer available.": "هذه اللحظة لم تعد متاحة.",
    "This clip is no longer available.": "هذا المقطع لم يعد متاحًا.",
    "This Short is no longer available.": "هذا المقطع القصير لم يعد متاحًا.",
    "This published Short is no longer available.": "هذا المقطع القصير المنشور لم يعد متاحًا.",
    "This Auto Edit draft is no longer available.": "مسودة المونتاج التلقائي هذه لم تعد متاحة.",
    "This template is no longer available.": "هذا القالب لم يعد متاحًا.",
    "This clip isn't ready yet. Try again in a moment.": (
        "هذا المقطع ليس جاهزًا بعد. أعد المحاولة بعد قليل."
    ),
    "This step isn't available.": "هذه الخطوة غير متاحة.",
    "Go to Home": "الانتقال إلى الرئيسية",
    "Create a project": "إنشاء مشروع",
    "Open analytics": "فتح الإحصاءات",
    "Open project": "فتح المشروع",
    "Open the source video": "فتح الفيديو الأصلي",
    "Open visuals": "فتح المرئيات",
    "Search visuals": "البحث في المرئيات",
    "See how this project's Shorts are doing": "عرض أداء المقاطع القصيرة لهذا المشروع",
    "Open Auto Edit": "فتح المونتاج التلقائي",
    "See its performance": "عرض أدائه",
    "Open Brand Studio": "فتح استوديو العلامة",
    "Open the template": "فتح القالب",
    "Use this template": "استخدام هذا القالب",
    "Search visuals for “{query}”": "البحث في المرئيات عن «{query}»",
    "Open {name}": "فتح {name}",
    "Use “{name}”": "استخدام «{name}»",
    "Open “{name}”": "فتح «{name}»",
    "{label}: {name}": "{label}، {name}",
    # --- Ask PeakSift: brands and templates (services/copilot/branding.py) -------------------
    "no B-roll": "دون لقطات داعمة",
    "light B-roll": "لقطات داعمة قليلة",
    "B-roll as the style suggests": "لقطات داعمة حسب النمط",
    "no captions": "دون ترجمة نصية",
    "{preset} captions": "ترجمة نصية بنمط {preset}",
    "the style’s captions": "الترجمة النصية الخاصة بالنمط",
    "{style} hook": "افتتاحية بنمط {style}",
    "no hook": "دون افتتاحية",
    "a hook": "افتتاحية",
    "end card +{seconds}s": "بطاقة الختام +{seconds} ث",
    "captions are off here": "الترجمة النصية متوقفة هنا",
    "captions are on here": "الترجمة النصية مفعّلة هنا",
    "captions are {style} here (template: {template})": (
        "الترجمة النصية بنمط {style} هنا (القالب: {template})"
    ),
    "the hook is {style} here (template: {template})": (
        "الافتتاحية بنمط {style} هنا (القالب: {template})"
    ),
    "there is no opening hook here": "لا توجد افتتاحية هنا",
    "there is no end card here": "لا توجد بطاقة ختام هنا",
    "this Short has an end card (template: none)": (
        "لهذا المقطع القصير بطاقة ختام (القالب: بلا بطاقة)"
    ),
    "Template: {name}": "القالب: {name}",
    "This Short didn't start from a template, so there is nothing to compare it with.": (
        "لم يبدأ هذا المقطع القصير من قالب، لذا لا يوجد ما يُقارن به."
    ),
    "This Short started from “{name}”, which has since been deleted. Shorts keep the settings "
    "they were made with.": (
        "بدأ هذا المقطع القصير من «{name}»، وقد حُذف منذ ذلك الحين. تحتفظ المقاطع القصيرة "
        "بالإعدادات التي صُنعت بها."
    ),
    "“{name}” changed after this Short was made (version {made} → {now}); Shorts keep the "
    "settings they were made with.": (
        "تغيّر «{name}» بعد صنع هذا المقطع القصير (النسخة {made} ← {now})؛ تحتفظ المقاطع القصيرة "
        "بالإعدادات التي صُنعت بها."
    ),
    "Compared with the template now: {differences}.": "مقارنةً بالقالب حاليًا: {differences}.",
    "It matches your “{name}” template. Changes you make in the editor apply to this Short only.": (
        "إنه مطابق لقالبك «{name}». التغييرات التي تجريها في المحرر تنطبق على هذا المقطع القصير "
        "وحده."
    ),
    "This Short started from your “{template}” template with your “{brand}” brand.": (
        "بدأ هذا المقطع القصير من قالبك «{template}» مع علامتك «{brand}»."
    ),
    "This Short started from your “{template}” template.": (
        "بدأ هذا المقطع القصير من قالبك «{template}»."
    ),
    "Your default template is “{name}” ({settings}). New Shorts start from it; you can change "
    "anything for each Short.": (
        "قالبك الافتراضي هو «{name}» ({settings}). تبدأ المقاطع القصيرة الجديدة منه؛ ويمكنك "
        "تغيير أي شيء في كل مقطع قصير."
    ),
    "You don't have a default template yet. Templates save how your Shorts are edited — create "
    "one in Brand Studio.": (
        "ليس لديك قالب افتراضي بعد. تحفظ القوالب طريقة مونتاج مقاطعك القصيرة — أنشئ قالبًا في "
        "استوديو العلامة."
    ),
    "Yes — your default brand is “{name}” with a logo.": (
        "نعم — علامتك الافتراضية هي «{name}» مع شعار."
    ),
    "Yes — your default brand is “{name}” (no logo yet).": (
        "نعم — علامتك الافتراضية هي «{name}» (دون شعار بعد)."
    ),
    "You don't have a brand yet. Create one in Brand Studio: colours, logo and an end card.": (
        "ليست لديك علامة بعد. أنشئ علامة في استوديو العلامة: الألوان والشعار وبطاقة الختام."
    ),
    "I can't find a template with that name. Your templates are in Brand Studio.": (
        "لا أجد قالبًا بهذا الاسم. قوالبك موجودة في استوديو العلامة."
    ),
    "Here's Auto Edit with your “{name}” template for this clip — you can still change anything "
    "before rendering.": (
        "إليك المونتاج التلقائي بقالبك «{name}» لهذا المقطع — لا يزال بإمكانك تغيير أي شيء قبل "
        "الإخراج."
    ),
    "Open a clip’s Create a Short to use “{name}”, or set it as your default so every new Short "
    "starts from it.": (
        "افتح «إنشاء مقطع قصير» في أحد المقاطع لاستخدام «{name}»، أو اجعله قالبك الافتراضي لتبدأ "
        "منه كل المقاطع القصيرة الجديدة."
    ),
    "“{name}” is a reasonable fit because this is a {seconds}s {kind} moment and it starts from "
    "the {style} style.": (
        "«{name}» مناسب لأن هذه لحظة من نوع {kind} مدتها {seconds} ث، ولأنه يبدأ من نمط {style}."
    ),
    "“{name}” is a reasonable fit because this is a {kind} moment and it starts from the "
    "{style} style.": ("«{name}» مناسب لأن هذه لحظة من نوع {kind}، ولأنه يبدأ من نمط {style}."),
    "“{name}”, your default, is a reasonable start — none of your templates is made for a "
    "{seconds}s {kind} moment.": (
        "«{name}»، قالبك الافتراضي، بداية معقولة — لا يوجد بين قوالبك قالب مصمَّم للحظة من نوع "
        "{kind} مدتها {seconds} ث."
    ),
    "“{name}”, your default, is a reasonable start — none of your templates is made for a "
    "{kind} moment.": (
        "«{name}»، قالبك الافتراضي، بداية معقولة — لا يوجد بين قوالبك قالب مصمَّم للحظة من نوع "
        "{kind}."
    ),
    "“{name}”, your default, is a reasonable start.": "«{name}»، قالبك الافتراضي، بداية معقولة.",
    "“{name}” is a reasonable start.": "«{name}» بداية معقولة.",
    "This is a suggestion, not a prediction.": "هذا اقتراح، وليس تنبؤًا.",
    "Your performance history isn't large enough to prefer one statistically.": (
        "سجل أدائك ليس كبيرًا بما يكفي لتفضيل أحدها إحصائيًا."
    ),
    # --- Ask PeakSift: Morocco Mode (services/copilot/market.py) -----------------------------
    # The market adjective ({adjective}, {local} in Auto Edit) is masculine singular ("مغربي"):
    # it follows a masculine singular noun ("جمهور") or is quoted as a label (« »).
    "detect its language": "اكتشاف لغته تلقائيًا",
    "{names} and {more} more": "{names} و{more} غيرها",
    "Yes. {local} Mode never changes your language: this project is set to {setting}, captions "
    "use your words as you said them, and hook ideas start from your clip's own lines. Darija, "
    "Arabic, French, English or a mix all work.": (
        "نعم. وضع {local} لا يغيّر لغتك أبدًا: هذا المشروع مضبوط على {setting}، والترجمة النصية "
        "تستخدم كلماتك كما قلتها، وأفكار الافتتاحية تنطلق من جُمل مقطعك نفسه. الدارجة والعربية "
        "والفرنسية والإنجليزية أو مزيج منها، كلها تعمل."
    ),
    "Your clip isn't in Darija, so PeakSift has no Darija lines to offer: it only offers Darija "
    "from words you said, never written for you. You can write your own opening in the editor "
    "(Arabic script and Latin letters both work).": (
        "مقطعك ليس بالدارجة، لذا ليست لدى PeakSift جُمل بالدارجة ليقترحها: فهو لا يقترح الدارجة "
        "إلا من كلمات قلتها أنت، ولا يكتبها نيابةً عنك أبدًا. يمكنك كتابة افتتاحيتك بنفسك في "
        "المحرر (بالحروف العربية أو اللاتينية)."
    ),
    "From your clip's own words: {quoted} In the editor's Opening tool, Hook ideas can also show "
    "them in the other script.": (
        "من كلمات مقطعك نفسه: {quoted} في أداة «الافتتاحية» في المحرر، يمكن لأفكار الافتتاحية "
        "أن تعرضها أيضًا بالحروف الأخرى."
    ),
    "Your clip has no sentence that works as an opening yet. PeakSift offers openings only from "
    "your own words — write one in the editor's Opening tool.": (
        "لا توجد في مقطعك بعد جملة تصلح افتتاحية. لا يقترح PeakSift الافتتاحيات إلا من كلماتك "
        "أنت — اكتب واحدة في أداة «الافتتاحية» في المحرر."
    ),
    "From your clip's own words: {quoted} PeakSift offers openings only from what you said; the "
    "editor's Opening tool shows them as Hook ideas, in another script or language where it can "
    "do that faithfully.": (
        "من كلمات مقطعك نفسه: {quoted} لا يقترح PeakSift الافتتاحيات إلا مما قلته أنت؛ وتعرضها "
        "أداة «الافتتاحية» في المحرر ضمن أفكار الافتتاحية، بحروف أو لغة أخرى حين يمكنها ذلك "
        "بأمانة."
    ),
    "For a {category} moment, the curated “{format}” format is a natural start (an editorial "
    "pairing, not a prediction).": (
        "للحظة من نوع {category}، تُعد الصيغة المختارة «{format}» بداية طبيعية (اختيار تحريري، "
        "وليس تنبؤًا)."
    ),
    "{local} formats: {formats}.": "صيغ {local}: {formats}.",
    "Your own {adjective} templates: {names}.": "قوالبك أنت بوسم «{adjective}»: {names}.",
    "Global templates stay available too.": "تبقى القوالب العالمية متاحة أيضًا.",
    "Everything Global stays available in {local} Mode: {visuals}, {sounds}, and the Clean, "
    "Punchy, Story and Minimal templates. Search ranks your local matches first and keeps "
    "Global alternatives right after them.": (
        "كل ما هو عالمي يبقى متاحًا في وضع {local}: {visuals}، و{sounds}، وقوالب «نظيف» و«قوي» "
        "و«قصة» و«بسيط». يرتّب البحث نتائجك المحلية المطابقة أولًا ويُبقي البدائل العالمية بعدها "
        "مباشرة."
    ),
    "{local} Mode already does this: search and Auto Edit put your {adjective} visuals first "
    "when they match as strongly as a Global one, and never force one that doesn't fit.": (
        "وضع {local} يفعل ذلك بالفعل: يقدّم البحث والمونتاج التلقائي مرئياتك ذات الوسم "
        "«{adjective}» حين تتطابق بالقوة نفسها التي يتطابق بها مرئي عالمي، ولا يفرضان أبدًا مرئيًا "
        "لا يناسب."
    ),
    "Not yet: no visual or sound in this project is marked {adjective}. In Assets, open one you "
    "made or licensed and set its market to {adjective}. Your Global visuals and sounds stay "
    "available.": (
        "ليس بعد: لا يحمل أي مرئي أو صوت في هذا المشروع وسم «{adjective}». في الموارد، افتح موردًا "
        "صنعته أو حصلت على ترخيصه واضبط سوقه على «{adjective}». تبقى مرئياتك وأصواتك العالمية "
        "متاحة."
    ),
    "{first} and {second}": "{first} و{second}",
    "Yes: {found} in this project.": "نعم: يوجد في هذا المشروع {found}.",
    # --- Auto Edit: recipes, choices and explanations (services/auto_edit/) ------------------
    "Professional and clear, with little on screen besides you.": (
        "احترافي وواضح، مع القليل على الشاشة إلى جانبك."
    ),
    "High-energy short-form: bold captions, a sharp hook, quick cutaways.": (
        "مقطع قصير مفعم بالطاقة: ترجمة نصية بارزة، وافتتاحية حادة، ولقطات اعتراضية سريعة."
    ),
    "For explainers and stories: calm captions and meaningful cutaways.": (
        "للشروحات والقصص: ترجمة نصية هادئة ولقطات اعتراضية ذات معنى."
    ),
    "Speaker first: minimal captions, original sound, almost nothing added.": (
        "المتحدث أولًا: ترجمة نصية بسيطة، وصوت أصلي، ولا إضافات تقريبًا."
    ),
    "Smart Reframe": "إعادة التأطير الذكية",
    "Blur background": "خلفية ضبابية",
    "Center crop": "قص من المنتصف",
    "Fit": "احتواء",
    "top": "في الأعلى",
    "center": "في الوسط",
    "bottom": "في الأسفل",
    "{preset} captions · {position} · word synced": (
        "ترجمة نصية بنمط {preset} · {position} · متزامنة مع كل كلمة"
    ),
    "{preset} captions · {position} · phrase timed": (
        "ترجمة نصية بنمط {preset} · {position} · متزامنة مع الجُمل"
    ),
    "“{text}” · {seconds} s · {position}": "«{text}» · {seconds} ث · {position}",
    "Smart Reframe was not used because framing is not analyzed or not confident enough; "
    "{layout} was used instead.": (
        "لم تُستخدم إعادة التأطير الذكية لأن التأطير لم يُحلَّل أو ليس موثوقًا بما يكفي؛ "
        "واستُخدم {layout} بدلًا منها."
    ),
    "Keeps the whole landscape frame so no one is cut off.": (
        "يحافظ على الإطار الأفقي كاملًا حتى لا يُقتطع أحد."
    ),
    "The source is already close to vertical.": "الفيديو الأصلي قريب من العمودي أصلًا.",
    "Keeps the whole frame over a blurred fill.": "يحافظ على الإطار كاملًا فوق خلفية ضبابية.",
    "Fills the vertical frame from the centre.": "يملأ الإطار العمودي انطلاقًا من المنتصف.",
    "Shows the whole frame on a dark background.": "يعرض الإطار كاملًا على خلفية داكنة.",
    "No captions": "دون ترجمة نصية",
    "Captions are off.": "الترجمة النصية متوقفة.",
    "Captions were left out because this clip has no transcript timing yet.": (
        "لم تُضَف الترجمة النصية لأن هذا المقطع لا يملك توقيتًا للنص المفرَّغ بعد."
    ),
    "This clip has no transcript timing yet.": "هذا المقطع لا يملك توقيتًا للنص المفرَّغ بعد.",
    "The caption style was changed to {preset} to match the recipe.": (
        "غُيّر نمط الترجمة النصية إلى {preset} ليتوافق مع الوصفة."
    ),
    "Each spoken word is highlighted as it is said.": "تُبرَز كل كلمة لحظة نطقها.",
    "Captions follow the transcript phrases (word timing is not generated yet).": (
        "تتبع الترجمة النصية جُمل النص المفرَّغ (لم يُولَّد توقيت الكلمات بعد)."
    ),
    "No hook": "دون افتتاحية",
    "No opening hook.": "لا توجد افتتاحية.",
    "The hook was left out because this recipe or server does not show one.": (
        "لم تُضَف الافتتاحية لأن هذه الوصفة أو هذا الخادم لا يعرضها."
    ),
    "No hook fits this clip without inventing anything.": (
        "لا توجد افتتاحية تناسب هذا المقطع دون اختلاق أي شيء."
    ),
    "A short opening line from the clip itself.": "جملة افتتاحية قصيرة من المقطع نفسه.",
    "The planner's hook was empty, so the clip's own hook was used instead.": (
        "كانت الافتتاحية المقترحة فارغة، لذا استُخدمت افتتاحية المقطع نفسه بدلًا منها."
    ),
    "The planner's hook was empty, so no hook was added.": (
        "كانت الافتتاحية المقترحة فارغة، لذا لم تُضَف أي افتتاحية."
    ),
    "The planner's hook was too long, so the clip's own hook was used instead.": (
        "كانت الافتتاحية المقترحة طويلة جدًا، لذا استُخدمت افتتاحية المقطع نفسه بدلًا منها."
    ),
    "The planner's hook was too long, so no hook was added.": (
        "كانت الافتتاحية المقترحة طويلة جدًا، لذا لم تُضَف أي افتتاحية."
    ),
    "The planner's hook was not grounded in what was said, so the clip's own hook was used "
    "instead.": (
        "لم تكن الافتتاحية المقترحة مستندة إلى ما قيل، لذا استُخدمت افتتاحية المقطع نفسه بدلًا منها."
    ),
    "The planner's hook was not grounded in what was said, so no hook was added.": (
        "لم تكن الافتتاحية المقترحة مستندة إلى ما قيل، لذا لم تُضَف أي افتتاحية."
    ),
    "The planner's hook repeated the first caption word for word, so the clip's own hook was "
    "used instead.": (
        "كررت الافتتاحية المقترحة السطر الأول من الترجمة النصية حرفيًا، لذا استُخدمت افتتاحية "
        "المقطع نفسه بدلًا منها."
    ),
    "The planner's hook repeated the first caption word for word, so no hook was added.": (
        "كررت الافتتاحية المقترحة السطر الأول من الترجمة النصية حرفيًا، لذا لم تُضَف أي افتتاحية."
    ),
    "The planner's hook did not fit on screen, so the clip's own hook was used instead.": (
        "لم تتسع الشاشة للافتتاحية المقترحة، لذا استُخدمت افتتاحية المقطع نفسه بدلًا منها."
    ),
    "The planner's hook did not fit on screen, so no hook was added.": (
        "لم تتسع الشاشة للافتتاحية المقترحة، لذا لم تُضَف أي افتتاحية."
    ),
    "There were no B-roll suggestions for this clip.": (
        "لم تكن هناك اقتراحات للقطات داعمة لهذا المقطع."
    ),
    "No project visual strongly matched a B-roll suggestion; possible matches are offered in the "
    "editor.": (
        "لم يتطابق أي مرئي في المشروع بقوة مع اقتراح للقطات الداعمة؛ وتُعرض التطابقات المحتملة في "
        "المحرر."
    ),
    "No project asset matched a B-roll suggestion.": (
        "لم يتطابق أي مورد في المشروع مع اقتراح للقطات الداعمة."
    ),
    "No visuals": "دون مرئيات",
    "Visuals were left out because this recipe or server does not add them.": (
        "لم تُضَف المرئيات لأن هذه الوصفة أو هذا الخادم لا يضيفها."
    ),
    "A visual pointing at an unknown B-roll suggestion was ignored.": (
        "تم تجاهل مرئي يشير إلى اقتراح غير معروف للقطات الداعمة."
    ),
    "A visual for “{query}” was left out: no project asset matched it.": (
        "لم يُضَف مرئي لـ«{query}»: لم يتطابق معه أي مورد في المشروع."
    ),
    "A visual for “{query}” was left out: the closest asset was only a possible match. Review "
    "it in the editor if you want it.": (
        "لم يُضَف مرئي لـ«{query}»: كان أقرب مورد مجرد تطابق محتمل. راجعه في المحرر إن أردته."
    ),
    "A visual for “{query}” was left out: it would overlap another.": (
        "لم يُضَف مرئي لـ«{query}»: كان سيتداخل مع مرئي آخر."
    ),
    "A visual for “{query}” was left out: the asset cannot fill it.": (
        "لم يُضَف مرئي لـ«{query}»: المورد لا يكفي لملء مدته."
    ),
    "A visual for “{query}” was left out: it would clash with another.": (
        "لم يُضَف مرئي لـ«{query}»: كان سيتعارض مع مرئي آخر."
    ),
    "Matched this image to “{query}” by what it shows.": (
        "طوبقت هذه الصورة مع «{query}» حسب ما تعرضه."
    ),
    "Matched this video to “{query}” by what it shows.": (
        "طوبق هذا الفيديو مع «{query}» حسب ما يعرضه."
    ),
    "Supports “{query}” with a visual whose name or tags match it.": (
        "يدعم «{query}» بمرئي يتطابق معه اسمه أو وسومه."
    ),
    "Supports {queries}.": "يدعم {queries}.",
    "Visuals were matched by what they show.": "طوبقت المرئيات حسب ما تعرضه.",
    "Original audio": "الصوت الأصلي",
    "Original audio, normalized": "الصوت الأصلي، بمستوى موحَّد",
    "music {gain} dB with off ducking": "الموسيقى عند {gain} dB دون خفض",
    "music {gain} dB with light ducking": "الموسيقى عند {gain} dB مع خفض خفيف",
    "music {gain} dB with medium ducking": "الموسيقى عند {gain} dB مع خفض متوسط",
    "music {gain} dB with strong ducking": "الموسيقى عند {gain} dB مع خفض قوي",
    "Music was left out because no track was chosen for this plan.": (
        "لم تُضَف الموسيقى لأنه لم يُختر أي مقطع موسيقي لهذه الخطة."
    ),
    "Music was left out because this recipe keeps the original audio only.": (
        "لم تُضَف الموسيقى لأن هذه الوصفة تحتفظ بالصوت الأصلي فقط."
    ),
    "No transition sound was added: no matching sound effect exists.": (
        "لم يُضَف أي صوت انتقال: لا يوجد مؤثر صوتي مطابق."
    ),
    "Your music stays under the voice and dips while you speak.": (
        "تبقى موسيقاك تحت الصوت وتنخفض أثناء حديثك."
    ),
    "The voice comes first: the original audio, evenly loud.": (
        "الصوت المتحدث أولًا: الصوت الأصلي بمستوى ثابت."
    ),
    "The plan does not form a valid edit configuration": "الخطة لا تشكّل إعدادات نسخة صالحة",
    "Your template prefers Smart Reframe, but this clip's framing isn't analyzed confidently "
    "yet, so {layout} was kept.": (
        "يفضّل قالبك إعادة التأطير الذكية، لكن تأطير هذا المقطع لم يُحلَّل بثقة كافية بعد، لذا "
        "أُبقي على {layout}."
    ),
    "Your template shows captions, but this clip has no transcript timing yet.": (
        "يعرض قالبك ترجمة نصية، لكن هذا المقطع لا يملك توقيتًا للنص المفرَّغ بعد."
    ),
    "Your template's caption style shows words as they are spoken, which needs word sync; this "
    "clip has none yet, so Focus captions are used. Generate word sync in the editor to "
    "switch.": (
        "يعرض نمط الترجمة النصية في قالبك الكلمات لحظة نطقها، وهذا يتطلب مزامنة الكلمات؛ ولا "
        "يملكها هذا المقطع بعد، لذا تُستخدم ترجمة Focus النصية. ولِّد مزامنة الكلمات في المحرر "
        "للتبديل."
    ),
    "Your template shows an opening hook, but no line from this clip worked as one, so there is "
    "none — add one in the editor if you like.": (
        "يعرض قالبك افتتاحية، لكن لم تصلح أي جملة من هذا المقطع لتكون افتتاحية، لذا لا توجد "
        "افتتاحية — أضف واحدة في المحرر إن شئت."
    ),
    "Your template uses no B-roll, so the suggested visuals were left out.": (
        "لا يستخدم قالبك لقطات داعمة، لذا لم تُضَف المرئيات المقترحة."
    ),
    "Your template keeps B-roll light, so only the first visual was kept.": (
        "يُقلّل قالبك من اللقطات الداعمة، لذا أُبقي على المرئي الأول فقط."
    ),
    "Some of your template's settings don't fit this clip, so Auto Edit's own choices were kept.": (
        "بعض إعدادات قالبك لا تناسب هذا المقطع، لذا أُبقي على اختيارات المونتاج التلقائي."
    ),
    "Set by your {name} template.": "محدَّد بواسطة قالبك {name}.",
    "The clip's own words, styled by your {name} template.": (
        "كلمات المقطع نفسه، بتنسيق قالبك {name}."
    ),
    "Started from your {name} template.": "بدأ من قالبك {name}.",
    "Used your {name} brand.": "استخدم علامتك {name}.",
    "Smart Reframe follows the speaker; framing confidence is good.": (
        "تتبع إعادة التأطير الذكية المتحدث؛ والثقة في التأطير جيدة."
    ),
    "The source is already close to vertical, so it fills the frame.": (
        "الفيديو الأصلي قريب من العمودي أصلًا، لذا يملأ الإطار."
    ),
    "Framing confidence was too low for Smart Reframe, so the whole frame is kept.": (
        "كانت الثقة في التأطير أقل مما تتطلبه إعادة التأطير الذكية، لذا أُبقي على الإطار كاملًا."
    ),
    "Blur background keeps the whole landscape frame, so no one is cut off.": (
        "تحافظ الخلفية الضبابية على الإطار الأفقي كاملًا، فلا يُقتطع أحد."
    ),
    "limited evidence": "أدلة محدودة",
    "moderate evidence": "أدلة متوسطة",
    "{confidence} evidence": "مستوى الأدلة: {confidence}",
    "No opening hook: your shorts without one have tended to do better ({evidence}).": (
        "دون افتتاحية: مالت مقاطعك القصيرة التي بلا افتتاحية إلى أداء أفضل ({evidence})."
    ),
    "No opening hook for this recipe.": "لا افتتاحية في هذه الوصفة.",
    "No concise hook was available for this clip, so none was added.": (
        "لم تتوفر افتتاحية موجزة لهذا المقطع، لذا لم تُضَف أي افتتاحية."
    ),
    "Uses the clip's own hook from the moment selection.": (
        "يستخدم افتتاحية المقطع نفسه من اختيار اللحظات."
    ),
    "The full frame stays visible throughout the clip.": "يبقى الإطار كاملًا ظاهرًا طوال المقطع.",
    "No visuals for this recipe.": "لا مرئيات في هذه الوصفة.",
    "No cutaway: your shorts without added visuals have tended to do better ({evidence}).": (
        "دون لقطات اعتراضية: مالت مقاطعك القصيرة التي بلا مرئيات مضافة إلى أداء أفضل ({evidence})."
    ),
    "One cutaway where a project visual strongly matches “{query}”.": (
        "لقطة اعتراضية واحدة حيث يتطابق مرئي من المشروع بقوة مع «{query}»."
    ),
    "No project visual strongly matched a B-roll suggestion, so none was added.": (
        "لم يتطابق أي مرئي في المشروع بقوة مع اقتراح للقطات الداعمة، لذا لم يُضَف أي مرئي."
    ),
    "Your chosen music stays low under the voice, ducked while you speak.": (
        "تبقى الموسيقى التي اخترتها منخفضة تحت الصوت، وتُخفَض أكثر أثناء حديثك."
    ),
    "Original audio, normalized. Music for this recipe is off.": (
        "الصوت الأصلي، بمستوى موحَّد. الموسيقى متوقفة في هذه الوصفة."
    ),
    "Original audio, normalized. No music was chosen.": (
        "الصوت الأصلي، بمستوى موحَّد. لم تُختر أي موسيقى."
    ),
    "Captions follow each spoken word.": "تتبع الترجمة النصية كل كلمة منطوقة.",
    "Captions follow the transcript phrases.": "تتبع الترجمة النصية جُمل النص المفرَّغ.",
    "No captions: this clip has no transcript timing yet.": (
        "دون ترجمة نصية: هذا المقطع لا يملك توقيتًا للنص المفرَّغ بعد."
    ),
    "The “{preset}” style is one your shorts have tended to do better with ({evidence}).": (
        "نمط «{preset}» من الأنماط التي مالت مقاطعك القصيرة إلى أداء أفضل معها ({evidence})."
    ),
    "Media storage is unavailable; retry in a moment": (
        "تخزين الوسائط غير متاح؛ أعد المحاولة بعد قليل"
    ),
    "Planning ran longer than the worker allows; retry it": (
        "استغرق إعداد الخطة وقتًا أطول من المسموح؛ أعد المحاولة"
    ),
    "Unexpected error while planning the edit": "خطأ غير متوقع أثناء إعداد خطة النسخة",
    "This Auto Edit plan's configuration is not supported": (
        "إعدادات خطة المونتاج التلقائي هذه غير مدعومة"
    ),
    "The music you chose is no longer available, so no music was added.": (
        "الموسيقى التي اخترتها لم تعد متاحة، لذا لم تُضَف أي موسيقى."
    ),
    "{market} Mode put your {local} visuals first for this Short.": (
        "قدّم وضع {market} مرئياتك ذات الوسم «{local}» في هذا المقطع القصير."
    ),
    "No strong {local} visual matched these moments, so PeakSift used one from your Global "
    "library.": (
        "لم يتطابق أي مرئي بوسم «{local}» بقوة مع هذه اللحظات، لذا استخدم PeakSift مرئيًا من "
        "مكتبتك العالمية."
    ),
    # --- Auto Edit: the local planner's errors (services/auto_edit/ollama.py, planners.py) ---
    "The local model": "النموذج المحلي",
    "The model did not return valid JSON": "لم يُرجع النموذج JSON صالحًا",
    "The local model ran out of planning time": "نفد وقت التخطيط المتاح للنموذج المحلي",
    "The local inference server did not answer in time": (
        "لم يستجب خادم الاستدلال المحلي في الوقت المحدد"
    ),
    "Could not talk to the local inference server": "تعذّر الاتصال بخادم الاستدلال المحلي",
    "The configured local model is not installed": "النموذج المحلي المُعَدّ غير مثبَّت",
    "The local inference server failed (HTTP {status})": (
        "تعطّل خادم الاستدلال المحلي (HTTP {status})"
    ),
    "The local inference server rejected the request (HTTP {status})": (
        "رفض خادم الاستدلال المحلي الطلب (HTTP {status})"
    ),
    "The local inference server returned an unexpected response": (
        "أرجع خادم الاستدلال المحلي استجابة غير متوقعة"
    ),
    "No local model is configured for Auto Edit": "لم يُعَدّ أي نموذج محلي للمونتاج التلقائي",
    "The Auto Edit planner is not supported": "مخطِّط المونتاج التلقائي هذا غير مدعوم",
    "{provider} returned a plan that does not match the expected schema ({count} problem(s))": (
        "أرجع {provider} خطة لا تطابق المخطط المتوقع (عدد المشكلات: {count})"
    ),
}

PLURALS: dict[str, dict[str, str]] = {
    "Here are {n} Short ideas from this video.": {
        "zero": "لا توجد أفكار لمقاطع قصيرة من هذا الفيديو.",
        "one": "إليك فكرة واحدة لمقطع قصير من هذا الفيديو.",
        "two": "إليك فكرتين لمقطعين قصيرين من هذا الفيديو.",
        "few": "إليك {n} أفكار لمقاطع قصيرة من هذا الفيديو.",
        "many": "إليك {n} فكرة لمقاطع قصيرة من هذا الفيديو.",
        "other": "إليك {n} فكرة لمقاطع قصيرة من هذا الفيديو.",
    },
    "{count} views": {
        "zero": "{count} مشاهدة",
        "one": "{count} مشاهدة",
        "two": "{count} مشاهدة",
        "few": "{count} مشاهدات",
        "many": "{count} مشاهدة",
        "other": "{count} مشاهدة",
    },
    "{count} engaged views": {
        "zero": "{count} مشاهدة فعلية",
        "one": "{count} مشاهدة فعلية",
        "two": "{count} مشاهدة فعلية",
        "few": "{count} مشاهدات فعلية",
        "many": "{count} مشاهدة فعلية",
        "other": "{count} مشاهدة فعلية",
    },
    "You've published {count} Shorts from this project.": {
        "zero": "عدد المقاطع القصيرة التي نشرتها من هذا المشروع: {count}.",
        "one": "عدد المقاطع القصيرة التي نشرتها من هذا المشروع: {count}.",
        "two": "عدد المقاطع القصيرة التي نشرتها من هذا المشروع: {count}.",
        "few": "عدد المقاطع القصيرة التي نشرتها من هذا المشروع: {count}.",
        "many": "عدد المقاطع القصيرة التي نشرتها من هذا المشروع: {count}.",
        "other": "عدد المقاطع القصيرة التي نشرتها من هذا المشروع: {count}.",
    },
    "You've published {count} Shorts from PeakSift.": {
        "zero": "عدد المقاطع القصيرة التي نشرتها عبر PeakSift: {count}.",
        "one": "عدد المقاطع القصيرة التي نشرتها عبر PeakSift: {count}.",
        "two": "عدد المقاطع القصيرة التي نشرتها عبر PeakSift: {count}.",
        "few": "عدد المقاطع القصيرة التي نشرتها عبر PeakSift: {count}.",
        "many": "عدد المقاطع القصيرة التي نشرتها عبر PeakSift: {count}.",
        "other": "عدد المقاطع القصيرة التي نشرتها عبر PeakSift: {count}.",
    },
    "{n} visuals": {
        "zero": "لا مرئيات",
        "one": "مرئي واحد",
        "two": "مرئيان",
        "few": "{n} مرئيات",
        "many": "{n} مرئيًا",
        "other": "{n} مرئي",
    },
    "{n} cutaways": {
        "zero": "دون لقطات اعتراضية",
        "one": "لقطة اعتراضية واحدة",
        "two": "لقطتان اعتراضيتان",
        "few": "{n} لقطات اعتراضية",
        "many": "{n} لقطة اعتراضية",
        "other": "{n} لقطة اعتراضية",
    },
    "{n} transition sounds": {
        "zero": "دون أصوات انتقال",
        "one": "صوت انتقال واحد",
        "two": "صوتا انتقال",
        "few": "{n} أصوات انتقال",
        "many": "{n} صوت انتقال",
        "other": "{n} صوت انتقال",
    },
    "{n} suggested visuals were left out to keep this recipe's pacing.": {
        "zero": "لم يُستبعد أي مرئي مقترح للحفاظ على إيقاع هذه الوصفة.",
        "one": "استُبعد مرئي مقترح واحد للحفاظ على إيقاع هذه الوصفة.",
        "two": "استُبعد مرئيان مقترحان للحفاظ على إيقاع هذه الوصفة.",
        "few": "استُبعدت {n} مرئيات مقترحة للحفاظ على إيقاع هذه الوصفة.",
        "many": "استُبعد {n} مرئيًا مقترحًا للحفاظ على إيقاع هذه الوصفة.",
        "other": "استُبعد {n} مرئي مقترح للحفاظ على إيقاع هذه الوصفة.",
    },
    "{n} visuals were added here (template: no B-roll)": {
        "zero": "لم يُضَف أي مرئي هنا (القالب: دون لقطات داعمة)",
        "one": "أُضيف مرئي واحد هنا (القالب: دون لقطات داعمة)",
        "two": "أُضيف مرئيان هنا (القالب: دون لقطات داعمة)",
        "few": "أُضيفت {n} مرئيات هنا (القالب: دون لقطات داعمة)",
        "many": "أُضيف {n} مرئيًا هنا (القالب: دون لقطات داعمة)",
        "other": "أُضيف {n} مرئي هنا (القالب: دون لقطات داعمة)",
    },
    "{n} Global visuals": {
        "zero": "لا مرئيات عالمية",
        "one": "مرئي عالمي واحد",
        "two": "مرئيان عالميان",
        "few": "{n} مرئيات عالمية",
        "many": "{n} مرئيًا عالميًا",
        "other": "{n} مرئي عالمي",
    },
    "{n} Global sounds": {
        "zero": "لا أصوات عالمية",
        "one": "صوت عالمي واحد",
        "two": "صوتان عالميان",
        "few": "{n} أصوات عالمية",
        "many": "{n} صوتًا عالميًا",
        "other": "{n} صوت عالمي",
    },
    "You have {n} {adjective} visuals in this project.": {
        "zero": "ليس لديك أي مرئي بوسم «{adjective}» في هذا المشروع.",
        "one": "لديك مرئي واحد بوسم «{adjective}» في هذا المشروع.",
        "two": "لديك مرئيان بوسم «{adjective}» في هذا المشروع.",
        "few": "لديك {n} مرئيات بوسم «{adjective}» في هذا المشروع.",
        "many": "لديك {n} مرئيًا بوسم «{adjective}» في هذا المشروع.",
        "other": "لديك {n} مرئي بوسم «{adjective}» في هذا المشروع.",
    },
    "{n} {adjective} visuals ({names})": {
        "zero": "لا مرئيات بوسم «{adjective}» ({names})",
        "one": "مرئي واحد بوسم «{adjective}» ({names})",
        "two": "مرئيان بوسم «{adjective}» ({names})",
        "few": "{n} مرئيات بوسم «{adjective}» ({names})",
        "many": "{n} مرئيًا بوسم «{adjective}» ({names})",
        "other": "{n} مرئي بوسم «{adjective}» ({names})",
    },
    "{n} {adjective} sounds": {
        "zero": "لا أصوات بوسم «{adjective}»",
        "one": "صوت واحد بوسم «{adjective}»",
        "two": "صوتان بوسم «{adjective}»",
        "few": "{n} أصوات بوسم «{adjective}»",
        "many": "{n} صوتًا بوسم «{adjective}»",
        "other": "{n} صوت بوسم «{adjective}»",
    },
    (
        "PeakSift can't tell how {adjective} viewers — or any audience — will react, and it "
        "never predicts performance or speaks for a group of people. What it can tell you: this "
        "project is made for {local}, set to {setting}, with {n} {adjective} visuals ready. "
        "After you publish, Analytics shows how your own Shorts are doing."
    ): {
        "zero": (
            "لا يستطيع PeakSift معرفة كيف سيتفاعل جمهور {adjective} — أو أي جمهور — ولا يتنبأ "
            "أبدًا بالأداء ولا يتحدث باسم أي مجموعة من الناس. ما يمكنه قوله لك: هذا المشروع "
            "موجَّه إلى {local}، ومضبوط على {setting}، ولا يحتوي بعد على أي مرئي بوسم "
            "«{adjective}» جاهز. بعد النشر، تعرض الإحصاءات أداء مقاطعك القصيرة أنت."
        ),
        "one": (
            "لا يستطيع PeakSift معرفة كيف سيتفاعل جمهور {adjective} — أو أي جمهور — ولا يتنبأ "
            "أبدًا بالأداء ولا يتحدث باسم أي مجموعة من الناس. ما يمكنه قوله لك: هذا المشروع "
            "موجَّه إلى {local}، ومضبوط على {setting}، ويحتوي على مرئي واحد بوسم «{adjective}» "
            "جاهز. بعد النشر، تعرض الإحصاءات أداء مقاطعك القصيرة أنت."
        ),
        "two": (
            "لا يستطيع PeakSift معرفة كيف سيتفاعل جمهور {adjective} — أو أي جمهور — ولا يتنبأ "
            "أبدًا بالأداء ولا يتحدث باسم أي مجموعة من الناس. ما يمكنه قوله لك: هذا المشروع "
            "موجَّه إلى {local}، ومضبوط على {setting}، ويحتوي على مرئيين بوسم «{adjective}» "
            "جاهزين. بعد النشر، تعرض الإحصاءات أداء مقاطعك القصيرة أنت."
        ),
        "few": (
            "لا يستطيع PeakSift معرفة كيف سيتفاعل جمهور {adjective} — أو أي جمهور — ولا يتنبأ "
            "أبدًا بالأداء ولا يتحدث باسم أي مجموعة من الناس. ما يمكنه قوله لك: هذا المشروع "
            "موجَّه إلى {local}، ومضبوط على {setting}، ويحتوي على {n} مرئيات بوسم «{adjective}» "
            "جاهزة. بعد النشر، تعرض الإحصاءات أداء مقاطعك القصيرة أنت."
        ),
        "many": (
            "لا يستطيع PeakSift معرفة كيف سيتفاعل جمهور {adjective} — أو أي جمهور — ولا يتنبأ "
            "أبدًا بالأداء ولا يتحدث باسم أي مجموعة من الناس. ما يمكنه قوله لك: هذا المشروع "
            "موجَّه إلى {local}، ومضبوط على {setting}، ويحتوي على {n} مرئيًا بوسم «{adjective}» "
            "جاهزًا. بعد النشر، تعرض الإحصاءات أداء مقاطعك القصيرة أنت."
        ),
        "other": (
            "لا يستطيع PeakSift معرفة كيف سيتفاعل جمهور {adjective} — أو أي جمهور — ولا يتنبأ "
            "أبدًا بالأداء ولا يتحدث باسم أي مجموعة من الناس. ما يمكنه قوله لك: هذا المشروع "
            "موجَّه إلى {local}، ومضبوط على {setting}، ويحتوي على {n} مرئي بوسم «{adjective}» "
            "جاهز. بعد النشر، تعرض الإحصاءات أداء مقاطعك القصيرة أنت."
        ),
    },
}
