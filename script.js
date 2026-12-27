
"use strict";

// ======================================
// الاتصال بقاعدة بيانات Supabase
// ======================================

const SUPABASE_URL = "https://gmsjwruqmuscuwrzmlmc.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ISIr1OfkSm119ZAtO5k35w_m5N_6z5N";

async function sendReportToSupabase(report) {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/reports`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_PUBLISHABLE_KEY,
            "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
            "Prefer": "return=minimal"
        },
        body: JSON.stringify({
            report_number: report.number,
            tracking_token: report.trackingToken,
            report_type: report.type,
            city: report.city,
            area: report.area,
            description: report.description,
            status: report.status
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
    }
}

// ======================================
// أدوات التخزين المحلي
// ======================================

function getData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        alert("مساحة التخزين المحلية غير كافية. جرّب استخدام صور أصغر.");
        return false;
    }
}

function createElement(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
}

function addImage(parent, source, caption) {
    if (!source) return;

    const figure = document.createElement("figure");
    const img = document.createElement("img");
    img.src = source;
    img.alt = caption;
    img.loading = "lazy";

    const figcaption = createElement("figcaption", caption);

    figure.appendChild(img);
    figure.appendChild(figcaption);
    parent.appendChild(figure);
}

function readImage(file) {
    return new Promise((resolve, reject) => {
        if (!file) {
            resolve("");
            return;
        }

        if (!file.type.startsWith("image/")) {
            reject(new Error("الملف المختار ليس صورة."));
            return;
        }

        if (file.size > 1024 * 1024) {
            reject(new Error("حجم الصورة أكبر من 1 ميجابايت. اختر صورة أصغر."));
            return;
        }

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("تعذر قراءة الصورة."));

        reader.readAsDataURL(file);
    });
}

// ======================================
// المدن والمناطق
// ======================================

const areas = {
    "العريش": [
        "المساعيد", "ضاحية السلام", "أبي صقل", "الريسة",
        "الفواخرية", "الصفا", "كرم أبو نجيلة", "السلايمة",
        "السمران", "آل أيوب", "عاطف السادات", "وسط المدينة",
        "العبور", "الزهور", "الميدان", "السكاسكة",
        "الطويل", "السبيل"
    ],

    "بئر العبد": [
        "التعمير", "الغزلان", "العرايشية", "المستشفى",
        "الدواغرة", "الزوايدة", "العمارين", "وسط البلد",
        "الروضة", "التلول", "سلمانة", "السادات", "النجاح",
        "الخربة", "النصر", "نجيلة", "السلام", "أم عقبة",
        "أقطية", "قاطية", "الجناين", "المريح", "رابعة",
        "الكرامة", "6 أكتوبر", "رمانة", "الشهداء",
        "الأحرار", "الشوحط", "بالوظة", "الشيخ زايد"
    ],

    "الشيخ زويد": [
        "أبو طويلة", "الجورة", "العكور", "الزوارعة",
        "الظهير", "أبو العراج", "الشلاق", "المقاطعة",
        "الخروبة", "التومة", "القريعة", "قبر عمير",
        "أبو الفيتة", "السكادرة"
    ],

    "رفح": [
        "أبو شنار", "المطلة", "الحسينات", "الخرافين",
        "الوفاق", "الطايرة", "المهدية", "نجع شبانة",
        "جوز أبو رعد", "الكيلو 21", "البرث"
    ],

    "الحسنة": [
        "الجدي", "الحمة", "الجفجافة", "الريسان",
        "الغرقدة", "المغارة", "المفارق", "المنجم",
        "بغداد", "المليز", "وادي العمرو",
        "الكيلو 64 (الوفاء)", "القسيمة", "المغفر",
        "المقضبة", "المنبطح", "أم قطف", "أم شيحان",
        "بئر بدا", "عرب بلي", "تجمع أم فروث",
        "تجمع الكيلو 61", "تجمع الدفيدف",
        "تجمع النوافعة", "تجمع خشم الجاد"
    ],

    "نخل": [
        "مدينة نخل",
        "قرية بئر جريد", "الغرابة", "الأثلة",
        "قرية التمد", "المشتى", "الطيبة", "البدع",
        "حقل", "الحية", "أم غرقدة",
        "قرية الكنتلا", "مفارق رأس النقب", "سلام",
        "خضاضخ", "الخميلة", "البيضا", "الغويل",
        "الدابة", "الهسمة",
        "قرية الخفجة", "الكحيف", "عبيد الله",
        "ضيف الله", "أبو مربعي",
        "قرية السلام", "المطيع", "أبو روشة",
        "جلبانة", "الرواق", "روضة الخدم", "الخصيص",
        "قرية النبيلة", "الشياحة", "أبو جريدة", "بدر",
        "قرية صدر الحيطان", "بئر 3", "بئر 4",
        "بئر 5", "الصفا",
        "قرية وادي الحاج", "أبو صوان", "المرشدة",
        "الفريشات", "ممر مثلا",
        "قرية البروك",
        "قرية الرد (عين طوية سابقًا)",
        "تجمع طويل الحامض", "تجمع الخفجة",
        "تجمع النثيلة 1", "تجمع النثيلة 2",
        "تجمع أبو رصاصة", "تجمع طيبة التمد",
        "منطقة المطيلع", "منطقة أبو روث",
        "تجمع البيضاء", "بئر 7", "بئر 8"
    ]
};

function fillAreas(citySelect, areaSelect) {
    if (!citySelect || !areaSelect) return;

    const city = citySelect.value;
    areaSelect.replaceChildren();

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "اختر المنطقة";
    areaSelect.appendChild(firstOption);

    (areas[city] || []).forEach(area => {
        const option = document.createElement("option");
        option.value = area;
        option.textContent = area;
        areaSelect.appendChild(option);
    });
}

const locationSelect = document.getElementById("location");
const areaSelect = document.getElementById("area");
const ratingCity = document.getElementById("ratingCity");
const ratingArea = document.getElementById("ratingArea");

locationSelect.addEventListener("change", () => {
    fillAreas(locationSelect, areaSelect);
});

ratingCity.addEventListener("change", () => {
    fillAreas(ratingCity, ratingArea);
});

// ======================================
// معاينة صورة البلاغ
// ======================================

const reportImage = document.getElementById("reportImage");
const reportImagePreview = document.getElementById("reportImagePreview");

reportImage.addEventListener("change", () => {
    reportImagePreview.replaceChildren();

    const file = reportImage.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("اختر ملف صورة صحيحًا.");
        reportImage.value = "";
        return;
    }

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.alt = "معاينة صورة البلاغ";
    img.onload = () => URL.revokeObjectURL(img.src);

    reportImagePreview.appendChild(img);
});

// ======================================
// إرسال البلاغات
// ======================================

const reporterName = document.getElementById("reporterName");
const problemType = document.getElementById("problemType");
const problemDescription = document.getElementById("problemDescription");
const sendReport = document.getElementById("sendReport");
const reportFormResult = document.getElementById("reportFormResult");

sendReport.addEventListener("click", async () => {
    const name = reporterName.value.trim();
    const type = problemType.value;
    const description = problemDescription.value.trim();
    const city = locationSelect.value;
    const area = areaSelect.value;
    const file = reportImage.files[0];

    if (!type || !description || !city || !area) {
        reportFormResult.textContent = "من فضلك أكمل بيانات البلاغ المطلوبة.";
        return;
    }

    if (description.length < 5) {
        reportFormResult.textContent = "اكتب وصفًا أوضح للمشكلة.";
        return;
    }

    if (file && file.size > 1024 * 1024) {
        reportFormResult.textContent = "حجم الصورة يجب ألا يتجاوز 1 ميجابايت.";
        return;
    }

    let imageData = "";

    try {
        imageData = await readImage(file);
    } catch (error) {
        reportFormResult.textContent = error.message;
        return;
    }

    const reports = getData("sinaReports");

    const number = "SIN-" + Date.now();
    const trackingToken = crypto.randomUUID();

    const report = {
        trackingToken,
        number,
        name,
        type,
        description,
        city,
        area,
        image: imageData,
        status: "قيد المراجعة",
        date: new Date().toLocaleDateString("ar-EG"),
        history: [{
            status: "قيد المراجعة",
            date: new Date().toLocaleString("ar-EG")
        }]
    };

    reports.push(report);

    if (!saveData("sinaReports", reports)) return;

    sendReport.disabled = true;
    reportFormResult.textContent =
        "تم حفظ البلاغ على هذا الجهاز، جارٍ إرساله إلى قاعدة البيانات...";

    let cloudSaved = false;

    try {
        await sendReportToSupabase(report);
        cloudSaved = true;
    } catch (error) {
        console.error("Supabase report submission failed:", error);
    } finally {
        sendReport.disabled = false;
    }

    if (cloudSaved) {
        reportFormResult.textContent =
            "تم إرسال البلاغ إلى قاعدة البيانات بنجاح.\n" +
            "رقم البلاغ: " + number + "\n" +
            "رمز المتابعة: " + trackingToken + "\n" +
            "احتفظ بالرقم والرمز معًا لاستخدامهما في متابعة البلاغ من أي جهاز.";
    } else {
        reportFormResult.textContent =
            "تم حفظ البلاغ على هذا الجهاز فقط، لكن تعذر إرساله إلى قاعدة البيانات.\n" +
            "رقم البلاغ: " + number + "\n" +
            "رمز المتابعة: " + trackingToken + "\n" +
            "لم يتم تأكيد وصول البلاغ إلى الخادم، لذلك لن تعمل المتابعة المشتركة لهذا البلاغ حاليًا.";
    }

    reporterName.value = "";
    problemType.value = "";
    problemDescription.value = "";
    locationSelect.value = "";
    fillAreas(locationSelect, areaSelect);
    reportImage.value = "";
    reportImagePreview.replaceChildren();

    renderAdminReports();
});

// ======================================
// متابعة البلاغ
// ======================================

const reportNumberInput = document.getElementById("reportNumber");
const trackingTokenInput = document.getElementById("trackingToken");
const trackButton = document.getElementById("trackButton");
const trackResult = document.getElementById("trackResult");
const reportDetailsContent = document.getElementById("reportDetailsContent");

function showReportDetails(report, target) {
    target.replaceChildren();

    const fields = [
        ["رقم البلاغ", report.number],
        ["نوع المشكلة", report.type],
        ["المدينة", report.city],
        ["المنطقة", report.area],
        ["تاريخ التسجيل", report.date],
        ["حالة البلاغ", report.status],
        ["الوصف", report.description]
    ];

    fields.forEach(([label, value]) => {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = label + ": ";
        p.appendChild(strong);
        p.appendChild(document.createTextNode(value || "غير متوفر"));
        target.appendChild(p);
    });

    if (report.image) {
        addImage(target, report.image, "صورة البلاغ");
    }

    if (report.history && report.history.length) {
        target.appendChild(createElement("h3", "سجل تحديثات البلاغ"));

        report.history.forEach(item => {
            const p = document.createElement("p");
            p.textContent = item.status + " - " + item.date;
            target.appendChild(p);
        });
    }
}

// عرض نتيجة المتابعة المشتركة
function showCloudReportDetails(report, target) {
    target.replaceChildren();

    const fields = [
        ["رقم البلاغ", report.report_number],
        ["حالة البلاغ", report.status],
        [
            "تاريخ التسجيل",
            report.created_at
                ? new Date(report.created_at).toLocaleString("ar-EG")
                : "غير متوفر"
        ]
    ];

    fields.forEach(([label, value]) => {
        const p = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        p.appendChild(strong);
        p.appendChild(document.createTextNode(value || "غير متوفر"));

        target.appendChild(p);
    });
}

trackButton.addEventListener("click", async () => {
    const number = reportNumberInput.value.trim().toUpperCase();
    const token = trackingTokenInput.value.trim();

    if (!number || !token) {
        trackResult.textContent =
            "من فضلك اكتب رقم البلاغ ورمز المتابعة معًا.";
        reportDetailsContent.replaceChildren();
        return;
    }

    trackButton.disabled = true;
    trackResult.textContent = "جارٍ البحث عن البلاغ في قاعدة البيانات...";
    reportDetailsContent.replaceChildren();

    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/track_report`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
                },
                body: JSON.stringify({
                    p_number: number,
                    p_token: token
                })
            }
        );

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || `HTTP ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            trackResult.textContent =
                "لم يتم العثور على بلاغ مطابق. تأكد من رقم البلاغ ورمز المتابعة.";
            reportDetailsContent.textContent =
                "لا توجد بيانات مطابقة لعرضها.";
            return;
        }

        trackResult.textContent =
            "تم العثور على البلاغ بنجاح.";

        showCloudReportDetails(data[0], reportDetailsContent);

    } catch (error) {
        console.error("Report tracking failed:", error);

        trackResult.textContent =
            "تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى لاحقًا.";

        reportDetailsContent.textContent =
            "لم نتمكن من تحميل بيانات البلاغ.";
    } finally {
        trackButton.disabled = false;
    }
});

// ======================================
// لوحة مراجعة البلاغات
// ======================================

const adminReports = document.getElementById("adminReports");

const reportStatuses = [
    "قيد المراجعة",
    "مقبول",
    "جارٍ العمل",
    "تم الحل",
    "مرفوض"
];

function statusClass(status) {
    if (status === "تم الحل") return "status done";
    if (status === "جارٍ العمل") return "status progress";
    if (status === "مرفوض") return "status rejected";
    return "status";
}

function renderAdminReports() {
    adminReports.replaceChildren();

    const reports = getData("sinaReports");

    if (!reports.length) {
        adminReports.textContent = "لا توجد بلاغات حتى الآن.";
        return;
    }

    reports.slice().reverse().forEach(report => {
        const card = createElement("article", undefined, "admin-card");

        card.appendChild(createElement("h4", report.number));
        card.appendChild(createElement("p", "المشكلة: " + report.type));
        card.appendChild(createElement("p", "الموقع: " + report.city + " - " + report.area));
        card.appendChild(createElement("p", "التاريخ: " + report.date));

        const status = createElement("span", report.status, statusClass(report.status));
        card.appendChild(status);

        const detailsButton = createElement("button", "عرض التفاصيل");
        detailsButton.type = "button";

        detailsButton.addEventListener("click", () => {
            showReportDetails(report, reportDetailsContent);
            document.getElementById("report-details").scrollIntoView({
                behavior: "smooth"
            });
        });

        card.appendChild(detailsButton);

        const select = document.createElement("select");
        select.setAttribute("aria-label", "تغيير حالة البلاغ");

        reportStatuses.forEach(statusText => {
            const option = document.createElement("option");
            option.value = statusText;
            option.textContent = statusText;
            option.selected = report.status === statusText;
            select.appendChild(option);
        });

        select.addEventListener("change", () => {
            updateReportStatus(report.number, select.value);
        });

        card.appendChild(select);
        adminReports.appendChild(card);
    });
}

function updateReportStatus(number, newStatus) {
    const reports = getData("sinaReports");
    const report = reports.find(item => item.number === number);

    if (!report) return;

    report.status = newStatus;

    if (!Array.isArray(report.history)) {
        report.history = [];
    }

    report.history.push({
        status: newStatus,
        date: new Date().toLocaleString("ar-EG")
    });

    if (saveData("sinaReports", reports)) {
        renderAdminReports();
    }
}

// ======================================
// تقييم المناطق
// ======================================

const submitRating = document.getElementById("submitRating");
const ratingNotes = document.getElementById("ratingNotes");
const ratingResult = document.getElementById("ratingResult");
const ratingsOverview = document.getElementById("ratingsOverview");

submitRating.addEventListener("click", () => {
    const city = ratingCity.value;
    const area = ratingArea.value;

    const selectedRating = document.querySelector(
        'input[name="cleanlinessRating"]:checked'
    );

    const notes = ratingNotes.value.trim();

    if (!city || !area || !selectedRating) {
        ratingResult.textContent = "من فضلك اختر المدينة والمنطقة والتقييم.";
        return;
    }

    const ratings = getData("sinaRatings");

    ratings.push({
        city,
        area,
        stars: Number(selectedRating.value),
        notes,
        date: new Date().toLocaleDateString("ar-EG")
    });

    if (!saveData("sinaRatings", ratings)) return;

    ratingResult.textContent = "تم حفظ تقييمك بنجاح، شكرًا لمشاركتك!";

    ratingCity.value = "";
    fillAreas(ratingCity, ratingArea);
    selectedRating.checked = false;
    ratingNotes.value = "";

    renderRatings();
});

function renderRatings() {
    ratingsOverview.replaceChildren();

    const ratings = getData("sinaRatings");

    if (!ratings.length) {
        ratingsOverview.textContent = "لا توجد تقييمات حتى الآن.";
        return;
    }

    const grouped = {};

    ratings.forEach(rating => {
        const key = rating.city + " - " + rating.area;

        if (!grouped[key]) {
            grouped[key] = { total: 0, count: 0 };
        }

        grouped[key].total += rating.stars;
        grouped[key].count++;
    });

    Object.entries(grouped).forEach(([name, data]) => {
        const average = data.total / data.count;
        const card = createElement("article", undefined, "rating-card");

        card.appendChild(createElement("h3", name));
        card.appendChild(createElement("p", "متوسط التقييم: " + average.toFixed(1) + " من 5"));
        card.appendChild(createElement("p", "عدد التقييمات: " + data.count));

        ratingsOverview.appendChild(card);
    });
}

// ======================================
// أخبار البيئة
// ======================================

const newsContainer = document.getElementById("newsContainer");

const environmentalNews = [
    {
        title: "حملات النظافة والتجميل",
        description: "محتوى تعريفي تجريبي عن حملات النظافة التي تهدف إلى تحسين المظهر الحضاري لشوارع ومناطق شمال سيناء.",
        source: "محتوى تجريبي - ليس خبرًا منشورًا"
    },
    {
        title: "مبادرات التشجير",
        description: "محتوى تعريفي تجريبي عن المبادرات التي تشجع على زراعة الأشجار وزيادة المساحات الخضراء.",
        source: "محتوى تجريبي - ليس خبرًا منشورًا"
    },
    {
        title: "التوعية البيئية",
        description: "محتوى تعريفي تجريبي عن الأنشطة التي تساعد في نشر الوعي البيئي وتشجيع المشاركة المجتمعية.",
        source: "محتوى تجريبي - ليس خبرًا منشورًا"
    }
];

function displayNews() {
    newsContainer.replaceChildren();

    environmentalNews.forEach(news => {
        const article = createElement("article", undefined, "news-card");
        article.appendChild(createElement("h3", news.title));
        article.appendChild(createElement("p", news.description));
        article.appendChild(createElement("small", news.source));
        newsContainer.appendChild(article);
    });
}

// ======================================
// إدارة الحملات وأرشيفها
// ======================================

const campaignsContainer = document.getElementById("campaignsContainer");
const campaignArchive = document.getElementById("campaignArchive");

const addCampaignButton = document.getElementById("addCampaign");
const campaignResult = document.getElementById("campaignResult");

async function addCampaign() {
    const title = document.getElementById("campaignTitle").value.trim();
    const city = document.getElementById("campaignCity").value;
    const area = document.getElementById("campaignArea").value.trim();
    const description = document.getElementById("campaignDescription").value.trim();

    const beforeFile = document.getElementById("beforeImage").files[0];
    const afterFile = document.getElementById("afterImage").files[0];
    const completed = document.getElementById("campaignCompleted").checked;

    if (!title || !city || !area || !description) {
        campaignResult.textContent = "أكمل عنوان الحملة والمدينة والمنطقة والوصف.";
        return;
    }

    try {
        const before = await readImage(beforeFile);
        const after = await readImage(afterFile);

        const campaigns = getData("sinaCampaigns");

        campaigns.push({
            id: "CAM-" + Date.now(),
            title,
            city,
            area,
            description,
            before,
            after,
            completed,
            date: new Date().toLocaleDateString("ar-EG")
        });

        if (!saveData("sinaCampaigns", campaigns)) return;

        campaignResult.textContent = "تم حفظ الحملة بنجاح.";

        document.getElementById("campaignTitle").value = "";
        document.getElementById("campaignCity").value = "";
        document.getElementById("campaignArea").value = "";
        document.getElementById("campaignDescription").value = "";
        document.getElementById("beforeImage").value = "";
        document.getElementById("afterImage").value = "";
        document.getElementById("campaignCompleted").checked = false;

        renderCampaigns();
    } catch (error) {
        campaignResult.textContent = error.message;
    }
}

addCampaignButton.addEventListener("click", addCampaign);

function renderCampaigns() {
    campaignsContainer.replaceChildren();
    campaignArchive.replaceChildren();

    const campaigns = getData("sinaCampaigns");

    if (!campaigns.length) {
        campaignsContainer.textContent = "لا توجد حملات مسجلة حتى الآن.";
        campaignArchive.textContent = "الأرشيف فارغ حاليًا.";
        return;
    }

    const active = campaigns.filter(item => !item.completed);
    const completed = campaigns.filter(item => item.completed);

    if (!active.length) {
        campaignsContainer.textContent = "لا توجد حملات جارية حاليًا.";
    }

    if (!completed.length) {
        campaignArchive.textContent = "لا توجد حملات مكتملة في الأرشيف حتى الآن.";
    }

    active.forEach(campaign => {
        campaignsContainer.appendChild(createCampaignCard(campaign));
    });

    completed.forEach(campaign => {
        campaignArchive.appendChild(createCampaignCard(campaign));
    });
}

function createCampaignCard(campaign) {
    const card = createElement("article", undefined, "campaign-card");

    card.appendChild(createElement("h3", campaign.title));
    card.appendChild(createElement("p", "الموقع: " + campaign.city + " - " + campaign.area));
    card.appendChild(createElement("p", campaign.description));
    card.appendChild(createElement("p", "التاريخ: " + campaign.date));

    const images = createElement("div", undefined, "campaign-images");
    addImage(images, campaign.before, "قبل الحملة");
    addImage(images, campaign.after, "بعد الحملة");

    if (campaign.before || campaign.after) {
        card.appendChild(images);
    }

    card.appendChild(createElement(
        "span",
        campaign.completed ? "حملة مكتملة" : "حملة جارية",
        "status " + (campaign.completed ? "done" : "progress")
    ));

    return card;
}

// ======================================
// رسائل التواصل
// ======================================

const sendContact = document.getElementById("sendContact");
const contactResult = document.getElementById("contactResult");

sendContact.addEventListener("click", () => {
    const name = document.getElementById("contactName").value.trim();
    const email = document.getElementById("contactEmail").value.trim();
    const message = document.getElementById("contactMessage").value.trim();

    if (!name || !message) {
        contactResult.textContent = "اكتب اسمك والرسالة أولًا.";
        return;
    }

    const messages = getData("sinaMessages");

    messages.push({
        name,
        email,
        message,
        date: new Date().toLocaleString("ar-EG")
    });

    if (!saveData("sinaMessages", messages)) return;

    contactResult.textContent = "تم حفظ رسالتك محليًا. شكرًا لتواصلك.";

    document.getElementById("contactName").value = "";
    document.getElementById("contactEmail").value = "";
    document.getElementById("contactMessage").value = "";

    renderMessages();
});

function renderMessages() {
    const container = document.getElementById("adminMessages");
    container.replaceChildren();

    const messages = getData("sinaMessages");

    if (!messages.length) {
        container.textContent = "لا توجد رسائل حتى الآن.";
        return;
    }

    messages.slice().reverse().forEach(message => {
        const card = createElement("article", undefined, "message-card");

        card.appendChild(createElement("h4", message.name));
        card.appendChild(createElement("p", "البريد: " + (message.email || "غير متوفر")));
        card.appendChild(createElement("p", message.message));
        card.appendChild(createElement("small", message.date));

        container.appendChild(card);
    });
}

// ======================================
// تحديث لوحة الإدارة
// ======================================

document.getElementById("refreshAdmin").addEventListener("click", () => {
    renderAdminReports();
    renderMessages();
    renderCampaigns();
    renderRatings();
});

// ======================================
// تصدير نسخة احتياطية من البيانات
// ======================================

document.getElementById("exportData").addEventListener("click", () => {
    const backup = {
        reports: getData("sinaReports"),
        ratings: getData("sinaRatings"),
        campaigns: getData("sinaCampaigns"),
        messages: getData("sinaMessages"),
        exportDate: new Date().toISOString()
    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Ain-Ala-Sinai-Backup.json";
    link.click();

    URL.revokeObjectURL(url);
});

// ======================================
// تشغيل وظائف الموقع عند فتح الصفحة
// ======================================

fillAreas(locationSelect, areaSelect);
fillAreas(ratingCity, ratingArea);

displayNews();
renderAdminReports();
renderRatings();
renderCampaigns();
renderMessages();
