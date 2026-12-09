"""Arabic (Modern Standard Arabic) for the server's own words:
Errors: uploads, visuals, library, projects, publishing, analytics, transcription; next steps,
strategy, insights, markets, languages and emails

English template → Arabic. Counts are in ``PLURALS``: the English plural template → its six
Arabic forms (see app/i18n/ar/__init__.py).
"""

MESSAGES: dict[str, str] = {
    # === Errors: uploads, visuals, library, projects, publishing, analytics, transcription ===
    # --- not found / generic -------------------------------------------------------------
    "File not found": "الملف غير موجود",
    "Video not found": "الفيديو غير موجود",
    "Video file not found": "ملف الفيديو غير موجود",
    "Edit not found": "النسخة غير موجودة",
    "Short not found": "المقطع القصير غير موجود",
    "Insight not found": "الملاحظة غير موجودة",
    "Archive not found": "الأرشيف غير موجود",
    "Publish job not found": "عملية النشر غير موجودة",
    "Visual not found": "العنصر المرئي غير موجود",
    "Visual file is missing": "ملف العنصر المرئي مفقود",
    "Thumbnail is missing": "الصورة المصغّرة مفقودة",
    "Try again": "أعد المحاولة",
    "Unknown market": "سوق غير معروفة",
    "Unknown content language": "لغة محتوى غير معروفة",
    "Unknown hook language": "لغة افتتاحية غير معروفة",
    "Unknown platform": "منصة غير معروفة",
    "Unknown category": "فئة غير معروفة",
    "Type the project's exact name to confirm deletion": "اكتب اسم المشروع كما هو لتأكيد الحذف",
    "The job queue was unavailable; retry in a moment": (
        "قائمة انتظار المهام لم تكن متاحة؛ أعد المحاولة بعد لحظات"
    ),
    # --- uploads -------------------------------------------------------------------------
    "Unsupported file type. Use one of: {allowed}": (
        "نوع الملف غير مدعوم. استخدم أحد الأنواع التالية: {allowed}"
    ),
    "File is too large. The maximum is {mb} MB": ("الملف كبير جدًا. الحد الأقصى هو {mb} ميغابايت"),
    "{size} GB": "{size} غيغابايت",
    "{size} MB": "{size} ميغابايت",
    "{size} KB": "{size} كيلوبايت",
    "Your storage is full ({used} of {total}). Delete Shorts, files or projects you no longer "
    "need to make room.": (
        "مساحة التخزين ممتلئة ({used} من {total}). احذف المقاطع القصيرة أو الملفات أو المشاريع "
        "التي لم تعد تحتاج إليها لتوفير مساحة."
    ),
    "This file is larger than the {free} you have left. Delete Shorts, files or projects you no "
    "longer need to make room.": (
        "هذا الملف أكبر من المساحة المتبقية لديك ({free}). احذف المقاطع القصيرة أو الملفات أو "
        "المشاريع التي لم تعد تحتاج إليها لتوفير مساحة."
    ),
    # --- visuals -------------------------------------------------------------------------
    "The image is too small (at least {n} pixels)": "الصورة صغيرة جدًا (على الأقل {n} بكسل)",
    "The image is too narrow to place in a short": ("الصورة ضيقة جدًا لوضعها في مقطع قصير"),
    "The image is too large (at most {megapixels} megapixels)": (
        "الصورة كبيرة جدًا (بحد أقصى {megapixels} ميغابكسل)"
    ),
    "The video is too small (at least {n} pixels)": "الفيديو صغير جدًا (على الأقل {n} بكسل)",
    "The video is too narrow to place in a short": ("الفيديو ضيق جدًا لوضعه في مقطع قصير"),
    "The video is too large (at most {megapixels} megapixels)": (
        "الفيديو كبير جدًا (بحد أقصى {megapixels} ميغابكسل)"
    ),
    "The video resolution is too high (at most {megapixels} megapixels)": (
        "دقة الفيديو عالية جدًا (بحد أقصى {megapixels} ميغابكسل)"
    ),
    "Animated images are not supported": "الصور المتحركة غير مدعومة",
    "The image is too large to process": "الصورة كبيرة جدًا بحيث تتعذر معالجتها",
    "The file is not a readable image of its type": "الملف ليس صورة قابلة للقراءة من نوعها",
    "The file does not contain a video stream": "لا يحتوي الملف على مسار فيديو",
    "This video codec is not supported": "ترميز هذا الفيديو غير مدعوم",
    "The video has no usable picture size": "ليس للفيديو أبعاد صورة قابلة للاستخدام",
    "The video has no duration": "ليست للفيديو مدة",
    "The video could not be decoded": "تعذر فك ترميز الفيديو",
    "The video file could not be read": "تعذرت قراءة ملف الفيديو",
    "Videos can be at most {limit} seconds long": ("الحد الأقصى لمدة الفيديو هو {limit} ثانية"),
    "The name cannot be empty": "لا يمكن أن يكون الاسم فارغًا",
    "The description can be at most {n} characters": ("الحد الأقصى لعدد أحرف الوصف هو {n}"),
    "A tag can be at most {n} characters": "الحد الأقصى لعدد أحرف الوسم هو {n}",
    "An asset can have at most {n} tags": "الحد الأقصى لعدد وسوم المورد هو {n}",
    "Type what you are looking for": "اكتب ما تبحث عنه",
    "Visual search is turned off on this server": "البحث في المرئيات متوقف على هذا الخادم",
    "Visual analysis failed too many times for this file": (
        "فشل التحليل المرئي لهذا الملف مرات كثيرة جدًا"
    ),
    "Visual analysis could not start; try again": "تعذر بدء التحليل المرئي؛ أعد المحاولة",
    "This image is the logo of your brand “{brand}”; choose another logo in Brand Studio first": (
        "هذه الصورة هي شعار علامتك «{brand}»؛ اختر شعارًا آخر في استوديو العلامة أولًا"
    ),
    # --- asset labels (origins and categories) -----------------------------------------
    "Made by you": "من صنعك",
    "Owned by your company": "مملوك لشركتك",
    "Licensed": "مرخَّص",
    "Public domain": "ملك عام",
    "CC0 (no rights reserved)": "CC0 (دون حقوق محفوظة)",
    "MIT licence": "رخصة MIT",
    "City": "مدينة",
    "Street": "شارع",
    "Café": "مقهى",
    "Food": "طعام",
    "Travel": "سفر",
    "Coast": "ساحل",
    "Mountains": "جبال",
    "Architecture": "عمارة",
    "Beauty": "جمال",
    "Fashion": "أزياء",
    "Business": "أعمال",
    "Campus": "حرم جامعي",
    "Sports atmosphere": "أجواء رياضية",
    "Family & lifestyle": "العائلة ونمط الحياة",
    "Café ambience": "أجواء مقهى",
    "Street ambience": "أجواء شارع",
    "Market ambience": "أجواء سوق",
    "Crowd ambience": "أجواء حشد",
    "Celebration ambience": "أجواء احتفال",
    "Transition effect": "مؤثر انتقال",
    "Percussion effect": "مؤثر إيقاعي",
    "Voice reaction": "تفاعل صوتي",
    "Choose where this asset comes from": "حدد مصدر هذا المورد",
    "Keep the licence note under {n} characters": ("اجعل عدد أحرف ملاحظة الترخيص أقل من {n}"),
    "Write down the licence or where you licensed it from": (
        "اكتب الترخيص أو الجهة التي حصلت منها على الترخيص"
    ),
    "Choose a location from the list": "اختر مكانًا من القائمة",
    # --- library -------------------------------------------------------------------------
    "The library is not installed here": "المكتبة غير مثبتة هنا",
    "The PeakSift library is not installed on this server": (
        "مكتبة PeakSift غير مثبتة على هذا الخادم"
    ),
    # --- find clips ----------------------------------------------------------------------
    "That span does not match the transcript. Search again.": (
        "هذا المقطع لا يطابق النص المفرَّغ. ابحث مرة أخرى."
    ),
    "That span is not a valid clip length.": "مدة هذا المقطع غير صالحة.",
    "Could not keep that moment. Try again.": "تعذر حفظ هذه اللحظة. أعد المحاولة.",
    # --- transcription and framing -------------------------------------------------------
    "The transcription queue is unavailable. Try again in a moment.": (
        "قائمة انتظار التفريغ النصي غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "The last transcription failed; use the retry endpoint": ("فشل آخر تفريغ نصي؛ أعد تشغيله"),
    "The video must be ready before it can be transcribed": (
        "يجب أن يكون الفيديو جاهزًا قبل تفريغه نصيًا"
    ),
    "No transcription yet": "لا يوجد تفريغ نصي بعد",
    "Only a failed or stalled transcription can be retried": (
        "لا يمكن إعادة تشغيل التفريغ النصي إلا إذا فشل أو توقف"
    ),
    "The transcript is not available until the transcription has finished": (
        "لن يتوفر النص المفرَّغ قبل انتهاء التفريغ النصي"
    ),
    "Generate the clip before framing it": "أنشئ المقطع قبل تأطيره",
    "The clip file is missing; generate the clip again": ("ملف المقطع مفقود؛ أنشئ المقطع مرة أخرى"),
    "Smart framing is not available on this server": (
        "إعادة التأطير الذكية غير متاحة على هذا الخادم"
    ),
    "The analysis queue is unavailable. Try again in a moment.": (
        "قائمة انتظار التحليل غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "The last framing analysis failed; use the retry endpoint": (
        "فشل آخر تحليل للتأطير؛ أعد تشغيله"
    ),
    "No framing analysis yet": "لا يوجد تحليل للتأطير بعد",
    "The framing analysis is not complete": "لم يكتمل تحليل التأطير",
    "Only a failed or stalled analysis can be retried": (
        "لا يمكن إعادة تشغيل التحليل إلا إذا فشل أو توقف"
    ),
    "This analysis has been retried too many times": ("أُعيد تشغيل هذا التحليل مرات كثيرة جدًا"),
    # --- data export ---------------------------------------------------------------------
    "The job queue is unavailable. Try again in a few minutes.": (
        "قائمة انتظار المهام غير متاحة. أعد المحاولة بعد بضع دقائق."
    ),
    "This archive has expired. Make a new one.": "انتهت صلاحية هذا الأرشيف. أنشئ أرشيفًا جديدًا.",
    "This archive took too long and was stopped.": (
        "استغرق إنشاء هذا الأرشيف وقتًا طويلًا جدًا فأُوقف."
    ),
    "PeakSift is busy. Try again in a few minutes.": (
        "PeakSift مشغول حاليًا. أعد المحاولة بعد بضع دقائق."
    ),
    "Storage was unavailable. Try again in a few minutes.": (
        "لم يكن التخزين متاحًا. أعد المحاولة بعد بضع دقائق."
    ),
    "The archive could not be made. Try again.": "تعذر إنشاء الأرشيف. أعد المحاولة.",
    # --- analytics -----------------------------------------------------------------------
    "Analytics is not enabled on this server": "الإحصاءات غير مفعّلة على هذا الخادم",
    "Analytics access is not connected": "الوصول إلى الإحصاءات غير مربوط",
    "Metrics were refreshed moments ago; try again shortly": (
        "حُدّثت الأرقام قبل لحظات؛ أعد المحاولة بعد قليل"
    ),
    "YouTube needs you to reconnect your account": "يطلب منك YouTube إعادة ربط حسابك",
    "Analytics access is not connected for this YouTube account": (
        "الوصول إلى الإحصاءات غير مربوط لحساب YouTube هذا"
    ),
    "YouTube analytics is not available on this server's Google project": (
        "إحصاءات YouTube غير متاحة في مشروع Google الخاص بهذا الخادم"
    ),
    "YouTube's daily quota is used up; metrics will resume": (
        "استُنفدت الحصة اليومية لـ YouTube؛ سيُستأنف جلب الأرقام"
    ),
    "YouTube asked us to slow down; metrics will resume": (
        "طلب منا YouTube الإبطاء؛ سيُستأنف جلب الأرقام"
    ),
    "YouTube could not be reached; metrics will resume": (
        "تعذر الوصول إلى YouTube؛ سيُستأنف جلب الأرقام"
    ),
    "YouTube had a problem; metrics will resume": ("واجه YouTube مشكلة؛ سيُستأنف جلب الأرقام"),
    "YouTube returned metrics PeakSift could not verify": (
        "أعاد YouTube أرقامًا لم يتمكن PeakSift من التحقق منها"
    ),
    "The metrics refresh stopped responding; it will run again": (
        "توقف تحديث الأرقام عن الاستجابة؛ سيُعاد تشغيله"
    ),
    "Connect YouTube to see metrics": "اربط YouTube لعرض الأرقام",
    "The metrics refresh could not start; it will run again": (
        "تعذر بدء تحديث الأرقام؛ سيُعاد تشغيله"
    ),
    "The metrics refresh took too long; it will run again": (
        "استغرق تحديث الأرقام وقتًا طويلًا جدًا؛ سيُعاد تشغيله"
    ),
    "Unexpected error while refreshing metrics; it will run again": (
        "حدث خطأ غير متوقع أثناء تحديث الأرقام؛ سيُعاد تشغيله"
    ),
    # --- publishing: connections ---------------------------------------------------------
    "YouTube publishing is not enabled on this server": (
        "النشر على YouTube غير مفعّل على هذا الخادم"
    ),
    "YouTube analytics is not enabled on this server": ("إحصاءات YouTube غير مفعّلة على هذا الخادم"),
    "TikTok publishing is not enabled on this server": ("النشر على TikTok غير مفعّل على هذا الخادم"),
    "Instagram publishing is not enabled on this server": (
        "النشر على Instagram غير مفعّل على هذا الخادم"
    ),
    "{platform} publishing is not enabled on this server": (
        "النشر على {platform} غير مفعّل على هذا الخادم"
    ),
    "No YouTube connection": "لا يوجد حساب YouTube مربوط",
    "No TikTok connection": "لا يوجد حساب TikTok مربوط",
    "No Instagram connection": "لا يوجد حساب Instagram مربوط",
    "Reconnect your TikTok account": "أعد ربط حسابك على TikTok",
    "Reconnect your TikTok account to publish": "أعد ربط حسابك على TikTok للنشر",
    "Reconnect your {platform} account to publish": "أعد ربط حسابك على {platform} للنشر",
    "Connect a TikTok account first": "اربط حسابًا على TikTok أولًا",
    "Connect a {platform} account first": "اربط حسابًا على {platform} أولًا",
    "Connect an {platform} account first": "اربط حسابًا على {platform} أولًا",
    # --- publishing: jobs ----------------------------------------------------------------
    "The publishing queue is unavailable. Try again in a moment.": (
        "قائمة انتظار النشر غير متاحة. أعد المحاولة بعد لحظات."
    ),
    "This post is no longer waiting for its time": "لم يعد هذا المنشور ينتظر موعده",
    "Render the short before publishing it": "أخرج المقطع القصير قبل نشره",
    "This Short is already scheduled. Change its time, publish it now or cancel it.": (
        "هذا المقطع القصير مجدول بالفعل. غيّر موعده أو انشره الآن أو ألغِه."
    ),
    "Send a valid range with time zones": "أرسل فترة صالحة مع المناطق الزمنية",
    "A calendar range covers at most {n} days": "الحد الأقصى لعدد أيام فترة التقويم هو {n}",
    "This short is already on YouTube; it will not be uploaded again": (
        "هذا المقطع القصير موجود بالفعل على YouTube؛ لن يُرفع مرة أخرى"
    ),
    "This publish has been retried too many times": "أُعيدت محاولة هذا النشر مرات كثيرة جدًا",
    "Only a failed or stalled publish can be retried": (
        "لا يمكن إعادة محاولة النشر إلا إذا فشل أو توقف"
    ),
    "Send the time with its time zone": "أرسل الوقت مع منطقته الزمنية",
    "Pick a time at least a few minutes from now, or publish now": (
        "اختر وقتًا بعد بضع دقائق على الأقل من الآن، أو انشر الآن"
    ),
    "Pick a time within the next year": "اختر وقتًا خلال السنة القادمة",
    "The account was suspended at the scheduled time, so this Short was not published.": (
        "كان الحساب موقوفًا في الموعد المحدد، لذلك لم يُنشر هذا المقطع القصير."
    ),
    "PeakSift was not running at the scheduled time. Publish it now or pick a new time.": (
        "لم يكن PeakSift يعمل في الموعد المحدد. انشره الآن أو اختر موعدًا جديدًا."
    ),
    "The Short was no longer ready at the scheduled time.": (
        "لم يعد المقطع القصير جاهزًا في الموعد المحدد."
    ),
    "Your YouTube account was not connected at the scheduled time. Reconnect it, then publish "
    "this Short.": (
        "لم يكن حسابك على YouTube مربوطًا في الموعد المحدد. أعد ربطه، ثم انشر هذا المقطع القصير."
    ),
    "The short could not be read from storage; retry": (
        "تعذرت قراءة المقطع القصير من التخزين؛ أعد المحاولة"
    ),
    "Publishing ran longer than the worker allows; retry to resume": (
        "استغرق النشر وقتًا أطول من المسموح؛ أعد المحاولة لاستئنافه"
    ),
    "Unexpected error while publishing; retry": "حدث خطأ غير متوقع أثناء النشر؛ أعد المحاولة",
    # --- publishing: posting times -------------------------------------------------------
    "Unknown time zone": "منطقة زمنية غير معروفة",
    "Each posting time needs a weekday and a time": "يحتاج كل موعد نشر إلى يوم ووقت",
    "A weekday is a number from 0 (Monday) to 6 (Sunday)": (
        "اليوم رقم من 0 (الاثنين) إلى 6 (الأحد)"
    ),
    "A time looks like 19:30": "يُكتب الوقت هكذا: 19:30",
    "Keep at most {n} posting times": "احتفظ بما لا يزيد على {n} من مواعيد النشر",
    # --- publishing: what the post says --------------------------------------------------
    "Add a title": "أضف عنوانًا",
    "The title is {n} characters; YouTube allows {limit}": (
        "عدد أحرف العنوان {n}؛ والحد الأقصى في YouTube هو {limit}"
    ),
    "The description is {n} bytes; YouTube allows {limit}": (
        "حجم الوصف {n} بايت؛ والحد الأقصى في YouTube هو {limit}"
    ),
    "Use at most {n} tags": "استخدم ما لا يزيد على {n} من الوسوم",
    "Tags cannot be empty": "لا يمكن أن تكون الوسوم فارغة",
    "A tag cannot contain a comma": "لا يمكن أن يحتوي الوسم على فاصلة",
    "Each tag can appear only once": "يمكن أن يظهر كل وسم مرة واحدة فقط",
    "The tags total {n} characters; YouTube allows {limit}": (
        "مجموع أحرف الوسوم {n}؛ والحد الأقصى في YouTube هو {limit}"
    ),
    "Choose private, unlisted or public": "اختر خاص أو غير مدرج أو عام",
    "YouTube does not accept < or > here": "لا يقبل YouTube الرمزين < أو > هنا",
    "Remove control characters": "احذف أحرف التحكم",
    "Choose yes or no": "اختر نعم أو لا",
    "Choose who can see this post": "اختر من يمكنه رؤية هذا المنشور",
    "That visibility is not available for your TikTok account": (
        "مستوى الظهور هذا غير متاح لحسابك على TikTok"
    ),
    "Comments are turned off in your TikTok settings": "التعليقات متوقفة في إعداداتك على TikTok",
    "Duets are turned off in your TikTok settings": (
        "الثنائيات (Duet) متوقفة في إعداداتك على TikTok"
    ),
    "Stitches are turned off in your TikTok settings": (
        "الدمج (Stitch) متوقف في إعداداتك على TikTok"
    ),
    "Choose your brand, branded content or both": (
        "اختر علامتك التجارية أو محتوى ترويجيًا أو كليهما"
    ),
    "Branded content cannot be visible only to you": (
        "لا يمكن أن يكون المحتوى الترويجي مرئيًا لك وحدك"
    ),
    "Confirm TikTok's music usage terms to post": "وافق على شروط استخدام الموسيقى في TikTok للنشر",
    "This Short is longer than the {limit} seconds TikTok allows you": (
        "هذا المقطع القصير أطول من المدة التي يسمح لك بها TikTok ({limit} ثانية)"
    ),
    "A TikTok caption is at most {n} characters": "الحد الأقصى لعدد أحرف وصف TikTok هو {n}",
    "The caption is too long to store": "الوصف أطول من أن يُحفظ",
    "An Instagram caption is at most {n} characters": (
        "الحد الأقصى لعدد أحرف وصف Instagram هو {n}"
    ),
    "Instagram allows at most {n} hashtags": "يسمح Instagram بما لا يزيد على {n} من الهاشتاغات",
    "Instagram allows at most {n} mentions": "يسمح Instagram بما لا يزيد على {n} من الإشارات",
    "Instagram Reels last between 3 seconds and 15 minutes": (
        "تتراوح مدة مقاطع Instagram Reels بين 3 ثوانٍ و15 دقيقة"
    ),
    "Instagram accepts Reels up to 300 MB": "يقبل Instagram مقاطع Reels حتى 300 ميغابايت",
    "Choose who can see this TikTok post": "اختر من يمكنه رؤية هذا المنشور على TikTok",
    # --- publishing: what the platform said ----------------------------------------------
    "{platform} needs you to reconnect your account": "يطلب منك {platform} إعادة ربط حسابك",
    "This {platform} account cannot publish videos": (
        "لا يمكن لهذا الحساب على {platform} نشر مقاطع الفيديو"
    ),
    "{platform}'s upload quota is used up for today; try tomorrow": (
        "استُنفدت حصة الرفع على {platform} لهذا اليوم؛ أعد المحاولة غدًا"
    ),
    "{platform} asked us to slow down; try again in a few minutes": (
        "طلب منا {platform} الإبطاء؛ أعد المحاولة بعد بضع دقائق"
    ),
    "{platform} rejected the title, description or tags": (
        "رفض {platform} العنوان أو الوصف أو الوسوم"
    ),
    "The upload session expired; retry to start again": (
        "انتهت صلاحية جلسة الرفع؛ أعد المحاولة للبدء من جديد"
    ),
    "{platform} could not be reached; try again": "تعذر الوصول إلى {platform}؛ أعد المحاولة",
    "{platform} had a problem; try again": "واجه {platform} مشكلة؛ أعد المحاولة",
    "{platform} could not process this video": "تعذر على {platform} معالجة هذا الفيديو",
    "This YouTube account cannot upload videos (it may need a channel)": (
        "لا يمكن لحساب YouTube هذا رفع مقاطع الفيديو (ربما يحتاج إلى قناة)"
    ),
    "TikTok only lets this app post to private accounts for now. Set your TikTok account to "
    "private, or wait until the app has passed TikTok's review": (
        "لا يسمح TikTok حاليًا لهذا التطبيق بالنشر إلا على الحسابات الخاصة. اجعل حسابك على "
        "TikTok خاصًا، أو انتظر حتى يجتاز التطبيق مراجعة TikTok"
    ),
    "TikTok limits how many people can post through this app each day until it has passed "
    "TikTok's review. Try again tomorrow": (
        "يحدّ TikTok من عدد الأشخاص الذين يمكنهم النشر عبر هذا التطبيق كل يوم إلى أن يجتاز "
        "مراجعة TikTok. أعد المحاولة غدًا"
    ),
    "TikTok's daily posting limit for this account is reached": (
        "بلغ هذا الحساب الحد اليومي للنشر على TikTok"
    ),
    "That visibility is not available for your TikTok account. Choose another one": (
        "مستوى الظهور هذا غير متاح لحسابك على TikTok. اختر مستوى آخر"
    ),
    # === Next steps, strategy, insights, markets, languages and emails ===
    # --- next steps (services/next_action.py) ---------------------------------------------
    "Add your long video": "أضف الفيديو الطويل",
    "Upload a recording, stream, podcast or interview to start.": (
        "ارفع تسجيلًا أو بثًا مباشرًا أو حلقة بودكاست أو مقابلة للبدء."
    ),
    "Upload a video": "رفع فيديو",
    "This file couldn't be read as a video": "تعذرت قراءة هذا الملف كفيديو",
    "Upload a different export (MP4, MOV or WebM).": "ارفع ملفًا آخر مُصدَّرًا (MP4 أو MOV أو WebM).",
    "Upload a different file": "رفع ملف آخر",
    "Preparing your video": "جارٍ تجهيز الفيديو",
    "Reading the file. This usually takes a moment.": "جارٍ قراءة الملف. يستغرق ذلك عادةً لحظات.",
    "Transcribe your video": "فرّغ نص الفيديو",
    "PeakSift needs the words to find the best moments.": (
        "يحتاج PeakSift إلى الكلمات المنطوقة لإيجاد أفضل اللحظات."
    ),
    "Start transcription": "بدء التفريغ النصي",
    "Transcription needs attention": "التفريغ النصي يحتاج إلى مراجعة",
    "It stopped before finishing. You can try again.": "توقف قبل أن يكتمل. يمكنك إعادة المحاولة.",
    "Review and retry": "المراجعة وإعادة المحاولة",
    "Transcribing your video": "جارٍ التفريغ النصي للفيديو",
    "PeakSift finds your moments as soon as the words are ready. You can leave this page.": (
        "سيجد PeakSift لحظاتك فور جاهزية الكلمات. يمكنك مغادرة هذه الصفحة."
    ),
    "You can leave this page; it keeps going.": "يمكنك مغادرة هذه الصفحة؛ سيستمر العمل.",
    "Your Auto Edit draft is ready": "مسودة المونتاج التلقائي جاهزة",
    "See what PeakSift chose, then use it or adjust it.": (
        "اطّلع على ما اختاره PeakSift، ثم استخدمه أو عدّله."
    ),
    "Review the draft": "مراجعة المسودة",
    "A Short needs attention": "مقطع قصير يحتاج إلى مراجعة",
    "“{title}” didn't finish rendering.": "لم يكتمل إخراج «{title}».",
    "Open the editor": "فتح المحرر",
    "Rendering your Short": "جارٍ إخراج المقطع القصير",
    "“{title}” will be ready soon.": "سيكون «{title}» جاهزًا قريبًا.",
    "A YouTube upload needs attention": "رفع على YouTube يحتاج إلى مراجعة",
    "Open the Short to see what happened and try again.": (
        "افتح المقطع القصير لمعرفة ما حدث وإعادة المحاولة."
    ),
    "Open the Short": "فتح المقطع القصير",
    "Uploading to YouTube": "جارٍ الرفع على YouTube",
    "Your Short is ready": "المقطع القصير جاهز",
    "Publish it to YouTube or download it.": "انشره على YouTube أو نزّله.",
    "Publish or download": "النشر أو التنزيل",
    "See how your Shorts are doing": "اطّلع على أداء مقاطعك القصيرة",
    "Your Short is on YouTube": "مقطعك القصير على YouTube",
    "Views, engagement and what seems to be working.": ("المشاهدات والتفاعل وما يبدو أنه ينجح."),
    "Figures appear once YouTube has processed them (2–3 days).": (
        "تظهر الأرقام بعد أن يعالجها YouTube (من يومين إلى 3 أيام)."
    ),
    "View performance": "عرض الأداء",
    "Make your clip a Short": "حوّل مقطعك إلى مقطع قصير",
    "Auto Edit prepares framing, captions, visuals and sound; you can change everything.": (
        "يجهّز المونتاج التلقائي التأطير والترجمة النصية والمرئيات والصوت؛ ويمكنك تغيير كل شيء."
    ),
    "Create Short": "إنشاء مقطع قصير",
    "Preparing your clip": "جارٍ تجهيز المقطع",
    "Cutting the moment from your video.": "جارٍ قص اللحظة من الفيديو.",
    "Find the best moments": "اعثر على أفضل اللحظات",
    "PeakSift reads the transcript and ranks moments worth clipping.": (
        "يقرأ PeakSift النص المفرَّغ ويرتّب اللحظات التي تستحق أن تصبح مقاطع."
    ),
    "Find moments": "البحث عن اللحظات",
    "Finding moments needs attention": "البحث عن اللحظات يحتاج إلى مراجعة",
    "Finding the best moments": "جارٍ البحث عن أفضل اللحظات",
    "Reading the transcript and ranking moments.": "جارٍ قراءة النص المفرَّغ وترتيب اللحظات.",
    "No moments stood out": "لم تبرز أي لحظة",
    "Try again, or with another model if one is available.": (
        "أعد المحاولة، أو جرّب نموذجًا آخر إن كان متاحًا."
    ),
    "Pick a moment to make into a Short": "اختر لحظة لتحويلها إلى مقطع قصير",
    "Preview the moments PeakSift found and choose one.": (
        "عاين اللحظات التي وجدها PeakSift واختر إحداها."
    ),
    "Review moments": "مراجعة اللحظات",
    # --- content strategy (services/strategy.py) ------------------------------------------
    "insight": "فكرة مفيدة",
    "explanation": "شرح",
    "story": "قصة",
    "emotional": "مشاعر",
    "conflict": "خلاف",
    "reaction": "ردّ فعل",
    "funny": "فكاهة",
    "hot-take": "رأي جريء",
    "other": "أخرى",
    "Similar to a Short you've already published.": "مشابه لمقطع قصير نشرته من قبل.",
    "You've already made a clip from this moment.": "سبق أن أنشأت مقطعًا من هذه اللحظة.",
    "You've already made clips from every ranked moment here.": (
        "سبق أن أنشأت مقاطع من كل اللحظات المرتّبة هنا."
    ),
    "You haven't published from PeakSift yet, so there is no performance history to learn from.": (
        "لم تنشر أي شيء من PeakSift بعد، لذلك لا يوجد سجل أداء يمكن التعلم منه."
    ),
    "You've published {count} {kind} Shorts recently. This video also has a {other} moment: "
    "“{title}”.": (
        "نشرت مؤخرًا مقاطع قصيرة من نوع «{kind}» (العدد: {count}). يتضمن هذا الفيديو أيضًا "
        "لحظة من نوع «{other}»: «{title}»."
    ),
    "Your current sample isn't large enough to recommend a length, style or kind of moment yet "
    "({sample} of {minimum} comparable Shorts).": (
        "عيّنتك الحالية ليست كبيرة بما يكفي بعد للتوصية بمدة أو أسلوب أو نوع لحظة "
        "({sample} من أصل {minimum} من المقاطع القصيرة القابلة للمقارنة)."
    ),
    "{statement} This is an observed pattern, not a prediction.": (
        "{statement} هذا نمط ملاحَظ، وليس توقعًا."
    ),
    "No reliable pattern about length, style or kind of moment yet.": (
        "لا يوجد بعد نمط موثوق بشأن المدة أو الأسلوب أو نوع اللحظة."
    ),
    # --- insights (services/performance/insights.py): observational, never causal ---------
    "made with Auto Edit": "المصنوعة بالمونتاج التلقائي",
    "edited by hand in the editor": "المحرَّرة يدويًا في المحرر",
    "with captions": "التي تتضمن ترجمة نصية",
    "without captions": "التي لا تتضمن ترجمة نصية",
    "with an opening hook": "التي تبدأ بافتتاحية",
    "without an opening hook": "التي لا تبدأ بافتتاحية",
    "with added B-roll or overlays": "التي أُضيفت إليها لقطات داعمة أو طبقات مركّبة",
    "without added visuals": "التي لم تُضَف إليها مرئيات",
    "with background music": "التي تتضمن موسيقى خلفية",
    "without background music": "التي لا تتضمن موسيقى خلفية",
    "under 20 seconds long": "التي تقل مدتها عن 20 ثانية",
    "20–40 seconds long": "التي تتراوح مدتها بين 20 و40 ثانية",
    "over 40 seconds long": "التي تزيد مدتها على 40 ثانية",
    "made with the “{name}” recipe": "المصنوعة بوصفة «{name}»",
    "framed with “{name}”": "المؤطَّرة بنمط «{name}»",
    "with “{name}” captions": "ذات الترجمة النصية بنمط «{name}»",
    "from “{name}” clip candidates": "المأخوذة من لحظات «{name}»",
    "In your recent uploads, shorts {who} have tended to get more engaged views in their first "
    "week: median {group} vs {comparison} for your other shorts ({group_n} vs {comparison_n} "
    "shorts).": (
        "في مقاطعك الأخيرة، مالت المقاطع القصيرة {who} إلى الحصول على مشاهدات فعلية أكثر في "
        "أسبوعها الأول: الوسيط {group} مقابل {comparison} لمقاطعك القصيرة الأخرى "
        "(عدد المقاطع: {group_n} مقابل {comparison_n})."
    ),
    "In your recent uploads, shorts {who} have tended to get fewer engaged views in their first "
    "week: median {group} vs {comparison} for your other shorts ({group_n} vs {comparison_n} "
    "shorts).": (
        "في مقاطعك الأخيرة، مالت المقاطع القصيرة {who} إلى الحصول على مشاهدات فعلية أقل في "
        "أسبوعها الأول: الوسيط {group} مقابل {comparison} لمقاطعك القصيرة الأخرى "
        "(عدد المقاطع: {group_n} مقابل {comparison_n})."
    ),
    "In your recent uploads, shorts {who} have tended to be watched for a larger share of their "
    "length in their first week: median {group} vs {comparison} for your other shorts "
    "({group_n} vs {comparison_n} shorts).": (
        "في مقاطعك الأخيرة، مالت المقاطع القصيرة {who} إلى أن تُشاهَد نسبة أكبر من مدتها في "
        "أسبوعها الأول: الوسيط {group} مقابل {comparison} لمقاطعك القصيرة الأخرى "
        "(عدد المقاطع: {group_n} مقابل {comparison_n})."
    ),
    "In your recent uploads, shorts {who} have tended to be watched for a smaller share of "
    "their length in their first week: median {group} vs {comparison} for your other shorts "
    "({group_n} vs {comparison_n} shorts).": (
        "في مقاطعك الأخيرة، مالت المقاطع القصيرة {who} إلى أن تُشاهَد نسبة أصغر من مدتها في "
        "أسبوعها الأول: الوسيط {group} مقابل {comparison} لمقاطعك القصيرة الأخرى "
        "(عدد المقاطع: {group_n} مقابل {comparison_n})."
    ),
    # --- markets and languages (services/markets.py, services/language.py) ---------------
    "Detect from the video": "الاكتشاف من الفيديو",
    "Darija (Moroccan Arabic)": "الدارجة (العربية المغربية)",
    "Arabic": "العربية",
    "French": "الفرنسية",
    "English": "الإنجليزية",
    "Mixed languages": "لغات متعددة",
    "Global": "عالمي",
    "Morocco": "المغرب",
    "Moroccan": "مغربي",
    "Not enough speech to tell": "لا يوجد كلام كافٍ للتحديد",
    "Likely {language}": "على الأرجح: {language}",
    "Possibly {language}": "ربما: {language}",
    "Likely mixed ({languages})": "على الأرجح لغات متعددة ({languages})",
    "Possibly mixed ({languages})": "ربما لغات متعددة ({languages})",
    # --- accounts and emails (api/auth.py, email_verification, password_reset, invites) --
    "An account with this email already exists": "يوجد حساب بهذا البريد الإلكتروني بالفعل",
    "Invalid email or password": "البريد الإلكتروني أو كلمة المرور غير صحيحة",
    "This account is suspended. Contact PeakSift support to find out why.": (
        "هذا الحساب موقوف. تواصل مع دعم PeakSift لمعرفة السبب."
    ),
    "That password is not right": "كلمة المرور هذه غير صحيحة",
    "If an account uses that email, a link to choose a new password is on its way.": (
        "إذا كان هناك حساب يستخدم هذا البريد الإلكتروني، فسيصله قريبًا رابط لاختيار كلمة مرور جديدة."
    ),
    "Password reset by email is not set up on this server yet": (
        "إعادة تعيين كلمة المرور عبر البريد الإلكتروني غير مهيأة على هذا الخادم بعد"
    ),
    "This reset link is invalid or has expired. Ask for a new one.": (
        "رابط إعادة التعيين هذا غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا."
    ),
    "This confirmation link is invalid or has expired. Send a new one from Settings.": (
        "رابط التأكيد هذا غير صالح أو منتهي الصلاحية. أرسل رابطًا جديدًا من الإعدادات."
    ),
    "Email is not set up on this server yet": "البريد الإلكتروني غير مهيأ على هذا الخادم بعد",
    "Your email is already confirmed": "تم تأكيد بريدك الإلكتروني بالفعل",
    "A new confirmation link is on its way.": "سيصلك رابط تأكيد جديد قريبًا.",
    "PeakSift isn't taking new sign-ups right now.": "لا يقبل PeakSift تسجيلات جديدة حاليًا.",
    "PeakSift is invite-only for now: you need an invite link to create an account.": (
        "التسجيل في PeakSift بالدعوة فقط حاليًا: تحتاج إلى رابط دعوة لإنشاء حساب."
    ),
    "This invite link isn't valid any more. Ask for a new one.": (
        "رابط الدعوة هذا لم يعد صالحًا. اطلب رابطًا جديدًا."
    ),
    "This invite is for a different email address. Use the address it was sent to.": (
        "هذه الدعوة مخصصة لعنوان بريد إلكتروني آخر. استخدم العنوان الذي أُرسلت إليه."
    ),
    "Confirm your email for PeakSift": "أكّد بريدك الإلكتروني في PeakSift",
    "Welcome to PeakSift.": "مرحبًا بك في PeakSift.",
    "Confirm that this is your email address (the link works for {hours} hours):": (
        "يُرجى تأكيد أن هذا هو عنوان بريدك الإلكتروني (يبقى الرابط صالحًا لمدة {hours} ساعة):"
    ),
    "If you didn't create a PeakSift account, ignore this email.": (
        "إذا لم تُنشئ حسابًا في PeakSift، فيُرجى تجاهل هذه الرسالة."
    ),
    "Reset your PeakSift password": "إعادة تعيين كلمة المرور في PeakSift",
    "Someone asked to reset the password of your PeakSift account.": (
        "طلب أحدهم إعادة تعيين كلمة المرور لحسابك في PeakSift."
    ),
    "Choose a new password here (the link works once, for {minutes} minutes):": (
        "اختر كلمة مرور جديدة من هنا (يعمل الرابط مرة واحدة فقط، لمدة {minutes} دقيقة):"
    ),
    "If it wasn't you, ignore this email: your password stays the same.": (
        "إذا لم تكن أنت من طلب ذلك، فيُرجى تجاهل هذه الرسالة: ستبقى كلمة المرور كما هي."
    ),
    "You're invited to PeakSift": "دعوة للانضمام إلى PeakSift",
    "You're invited to PeakSift, which finds the moments worth clipping in your long videos and "
    "turns them into Shorts.": (
        "يسعدنا دعوتك إلى PeakSift، الذي يجد في مقاطع الفيديو الطويلة اللحظات التي تستحق أن تصبح "
        "مقاطع ويحوّلها إلى مقاطع قصيرة."
    ),
    "Create your account here (the link works once, for {days} days, and only with this email "
    "address):": (
        "أنشئ حسابك من هنا (يعمل الرابط مرة واحدة فقط، لمدة {days} يومًا، ومع عنوان البريد "
        "الإلكتروني هذا فقط):"
    ),
}

PLURALS: dict[str, dict[str, str]] = {
    "This visual is used by {n} edits; delete those edits first": {
        "zero": "هذا العنصر المرئي غير مستخدم في أي نسخة",
        "one": "هذا العنصر المرئي مستخدم في نسخة واحدة؛ احذف هذه النسخة أولًا",
        "two": "هذا العنصر المرئي مستخدم في نسختين؛ احذف هاتين النسختين أولًا",
        "few": "هذا العنصر المرئي مستخدم في {n} نسخ؛ احذف هذه النسخ أولًا",
        "many": "هذا العنصر المرئي مستخدم في {n} نسخة؛ احذف هذه النسخ أولًا",
        "other": "هذا العنصر المرئي مستخدم في {n} نسخة؛ احذف هذه النسخ أولًا",
    },
    "{n} moments ready to review": {
        "zero": "لا توجد لحظات جاهزة للمراجعة",
        "one": "لحظة واحدة جاهزة للمراجعة",
        "two": "لحظتان جاهزتان للمراجعة",
        "few": "{n} لحظات جاهزة للمراجعة",
        "many": "{n} لحظة جاهزة للمراجعة",
        "other": "{n} لحظة جاهزة للمراجعة",
    },
    "You have {n} moments in this video you haven't used yet ({kinds}).": {
        "zero": "لا توجد في هذا الفيديو لحظات لم تستخدمها بعد ({kinds}).",
        "one": "لديك في هذا الفيديو لحظة واحدة لم تستخدمها بعد ({kinds}).",
        "two": "لديك في هذا الفيديو لحظتان لم تستخدمهما بعد ({kinds}).",
        "few": "لديك في هذا الفيديو {n} لحظات لم تستخدمها بعد ({kinds}).",
        "many": "لديك في هذا الفيديو {n} لحظة لم تستخدمها بعد ({kinds}).",
        "other": "لديك في هذا الفيديو {n} لحظة لم تستخدمها بعد ({kinds}).",
    },
    "You have {n} moments in this video you haven't used yet.": {
        "zero": "لا توجد في هذا الفيديو لحظات لم تستخدمها بعد.",
        "one": "لديك في هذا الفيديو لحظة واحدة لم تستخدمها بعد.",
        "two": "لديك في هذا الفيديو لحظتان لم تستخدمهما بعد.",
        "few": "لديك في هذا الفيديو {n} لحظات لم تستخدمها بعد.",
        "many": "لديك في هذا الفيديو {n} لحظة لم تستخدمها بعد.",
        "other": "لديك في هذا الفيديو {n} لحظة لم تستخدمها بعد.",
    },
}
