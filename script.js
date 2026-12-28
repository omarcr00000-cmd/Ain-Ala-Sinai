
"use strict";

// ======================================
// الاتصال بقاعدة بيانات Supabase
// ======================================

const SUPABASE_URL = "https://gmsjwruqmuscuwrzmlmc.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ISIr1OfkSm119ZAtO5k35w_m5N_6z5N";

if (!window.supabase) {
    throw new Error("تعذر تحميل مكتبة Supabase. تأكد من وجود رابط المكتبة في index.html قبل script.js.");
}

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// ======================================
// إرسال البلاغ إلى قاعدة البيانات
// ======================================

async function sendReportToSupabase(report) {
    const { error } = await supabaseClient
        .from("reports")
        .insert({
            report_number: report.number,
            tracking_token: report.trackingToken,
            report_type: report.type,
            city: report.city,
            area: report.area,
            description: report.description,
            status: report.status
        });

    if (error) {
        console.error("Supabase report submission failed:", {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint
        });

        throw error;
    }
}

// ======================================
// تسجيل دخول المسؤول
// ======================================

const adminLogin = document.getElementById("adminLogin");
const adminContent = document.getElementById("adminContent");
const adminEmail = document.getElementById("adminEmail");
const adminPassword = document.getElementById("adminPassword");
const adminLoginButton = document.getElementById("adminLoginButton");
const adminLoginResult = document.getElementById("adminLoginResult");
const adminLogoutButton = document.getElementById("adminLogoutButton");

let adminIsAuthenticated = false;

function showAdminLoggedOut(message = "") {
    adminIsAuthenticated = false;
    adminLogin.hidden = false;
    adminContent.hidden = true;

    if (adminLoginResult) {
        adminLoginResult.textContent = message;
    }
}

function showAdminLoggedIn() {
    adminIsAuthenticated = true;
    adminLogin.hidden = true;
    adminContent.hidden = false;

    if (adminLoginResult) {
        adminLoginResult.textContent = "";
    }

    renderAdminReports();
    renderMessages();
    renderCampaigns();
    renderRatings();
}

async function verifyAdminUser(user) {
    if (!user || !user.id) return false;

    const { data, error } = await supabaseClient
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Admin verification error:", error);
        throw error;
    }

    return Boolean(data);
}

adminLoginButton.addEventListener("click", async () => {
    const email = adminEmail.value.trim();
    const password = adminPassword.value;

    if (!email || !password) {
        adminLoginResult.textContent =
            "اكتب البريد الإلكتروني وكلمة المرور أولًا.";
        return;
    }

    adminLoginButton.disabled = true;
    adminLoginResult.textContent = "جارٍ التحقق من بيانات الدخول...";

    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        const isAdmin = await verifyAdminUser(data.user);

        if (!isAdmin) {
            await supabaseClient.auth.signOut();
            showAdminLoggedOut("هذا الحساب لا يمتلك صلاحية إدارة المنصة.");
            adminPassword.value = "";
            return;
        }

        adminPassword.value = "";
        showAdminLoggedIn();

    } catch (error) {
        console.error("Admin login error:", error);
        showAdminLoggedOut(
            "تعذر تسجيل الدخول. راجع البريد وكلمة المرور أو اتصال قاعدة البيانات."
        );
        adminPassword.value = "";

    } finally {
        adminLoginButton.disabled = false;
    }
});

adminLogoutButton.addEventListener("click", async () => {
    adminLogoutButton.disabled = true;

    try {
        const { error } = await supabaseClient.auth.signOut();
        if (error) throw error;

        showAdminLoggedOut("تم تسجيل الخروج بنجاح.");

    } catch (error) {
        console.error("Admin logout error:", error);
        alert("تعذر تسجيل الخروج. حاول مرة أخرى.");

    } finally {
        adminLogoutButton.disabled = false;
    }
});

async function initializeAdminAuth() {
    showAdminLoggedOut();

    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) throw error;

        const session = data.session;

        if (!session || !session.user) {
            showAdminLoggedOut();
            return;
        }

        const isAdmin = await verifyAdminUser(session.user);

        if (isAdmin) {
            showAdminLoggedIn();
        } else {
            await supabaseClient.auth.signOut();
            showAdminLoggedOut("هذا الحساب لا يمتلك صلاحية إدارة المنصة.");
        }

    } catch (error) {
        console.error("Admin session check error:", error);
        showAdminLoggedOut("تعذر التحقق من جلسة المسؤول.");
    }
}

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" || !session) {
        showAdminLoggedOut();
    }
});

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

    figure.appendChild(img);
    figure.appendChild(createElement("figcaption", caption));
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
        "مدينة نخل", "قرية بئر جريد", "الغرابة", "الأثلة",
        "قرية التمد", "المشتى", "الطيبة", "البدع",
        "حقل", "الحية", "أم غرقدة", "قرية الكنتلا",
        "مفارق رأس النقب", "سلام", "خضاضخ", "الخميلة",
        "البيضا", "الغويل", "الدابة", "الهسمة",
        "قرية الخفجة", "الكحيف", "عبيد الله", "ضيف الله",
        "أبو مربعي", "قرية السلام", "المطيع", "أبو روشة",
        "جلبانة", "الرواق", "روضة الخدم", "الخصيص",
        "قرية النبيلة", "الشياحة", "أبو جريدة", "بدر",
        "قرية صدر الحيطان", "بئر 3", "بئر 4", "بئر 5",
        "الصفا", "قرية وادي الحاج", "أبو صوان", "المرشدة",
        "الفريشات", "ممر مثلا", "قرية البروك",
        "قرية الرد (عين طوية سابقًا)", "تجمع طويل الحامض",
        "تجمع الخفجة", "تجمع النثيلة 1", "تجمع النثيلة 2",
        "تجمع أبو رصاصة", "تجمع طيبة التمد", "منطقة المطيلع",
        "منطقة أبو روث", "تجمع البيضاء", "بئر 7", "بئر 8"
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
    let cloudErrorMessage = "";

    try {
        await sendReportToSupabase(report);
        cloudSaved = true;

    } catch (error) {
        cloudErrorMessage =
            error.message || "لم يتم تحديد سبب الخطأ.";

        console.error("Supabase report submission failed:", {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint
        });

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
            "سبب الخطأ: " + cloudErrorMessage + "\n" +
            "لم يتم تأكيد وصول البلاغ إلى الخادم.";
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
            throw new Error(await response.text() || `HTTP ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            trackResult.textContent =
                "لم يتم العثور على بلاغ مطابق. تأكد من رقم البلاغ ورمز المتابعة.";
            reportDetailsContent.textContent =
                "لا توجد بيانات مطابقة لعرضها.";
            return;
        }

        trackResult.textContent = "تم العثور على البلاغ بنجاح.";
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
// لوحة مراجعة البلاغات المشتركة والمحلية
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

async function getCloudReports() {
    const { data, error } = await supabaseClient.rpc("admin_list_reports");

    if (error) {
        console.error("Loading cloud reports failed:", error);
        throw error;
    }

    return Array.isArray(data) ? data : [];
}

async function updateCloudReportStatus(number, newStatus) {
    const { data, error } = await supabaseClient.rpc(
        "admin_update_report_status",
        {
            p_number: number,
            p_status: newStatus
        }
    );

    if (error) {
        console.error("Cloud status update failed:", error);
        throw error;
    }

    if (data !== true) {
        throw new Error("لم يتم العثور على البلاغ أو لم يتم تحديث حالته.");
    }

    return true;
}

function createStatusSelect(currentStatus, onChange) {
    const select = document.createElement("select");
    select.setAttribute("aria-label", "تغيير حالة البلاغ");

    reportStatuses.forEach(statusText => {
        const option = document.createElement("option");
        option.value = statusText;
        option.textContent = statusText;
        option.selected = currentStatus === statusText;
        select.appendChild(option);
    });

    select.addEventListener("change", () => {
        onChange(select.value, select);
    });

    return select;
}

function createCloudReportCard(report) {
    const card = createElement("article", undefined, "admin-card");

    card.appendChild(createElement("h4", report.report_number));
    card.appendChild(createElement("p", "نوع المشكلة: " + report.report_type));
    card.appendChild(createElement("p", "المدينة: " + report.city));
    card.appendChild(createElement("p", "المنطقة: " + report.area));
    card.appendChild(createElement(
        "p",
        "التاريخ: " + new Date(report.created_at).toLocaleString("ar-EG")
    ));

    card.appendChild(createElement(
        "span",
        report.status,
        statusClass(report.status)
    ));

    const detailsButton = createElement("button", "عرض التفاصيل");
    detailsButton.type = "button";

    detailsButton.addEventListener("click", () => {
        showCloudReportDetails(report, reportDetailsContent);

        document.getElementById("report-details").scrollIntoView({
            behavior: "smooth"
        });
    });

    card.appendChild(detailsButton);

    const select = createStatusSelect(report.status, async (newStatus, control) => {
        control.disabled = true;

        try {
            await updateCloudReportStatus(report.report_number, newStatus);
            await renderAdminReports();
        } catch (error) {
            console.error(error);
            alert("تعذر تحديث حالة البلاغ: " + error.message);
            control.value = report.status;
        } finally {
            control.disabled = false;
        }
    });

    card.appendChild(select);
    return card;
}

function createLocalReportCard(report) {
    const card = createElement("article", undefined, "admin-card");

    card.appendChild(createElement("h4", report.number));
    card.appendChild(createElement("p", "المشكلة: " + report.type));
    card.appendChild(createElement(
        "p",
        "الموقع: " + report.city + " - " + report.area
    ));
    card.appendChild(createElement("p", "التاريخ: " + report.date));

    card.appendChild(createElement(
        "span",
        report.status,
        statusClass(report.status)
    ));

    const detailsButton = createElement("button", "عرض التفاصيل");
    detailsButton.type = "button";

    detailsButton.addEventListener("click", () => {
        showReportDetails(report, reportDetailsContent);

        document.getElementById("report-details").scrollIntoView({
            behavior: "smooth"
        });
    });

    card.appendChild(detailsButton);

    const select = createStatusSelect(report.status, (newStatus, control) => {
        updateReportStatus(report.number, newStatus);
        control.value = newStatus;
    });

    card.appendChild(select);
    return card;
}

async function renderAdminReports() {
    adminReports.replaceChildren();

    if (!adminIsAuthenticated) {
        adminReports.textContent = "سجل دخول المسؤول لعرض البلاغات.";
        return;
    }

    adminReports.textContent = "جارٍ تحميل البلاغات المشتركة...";

    let cloudReports = [];
    let cloudError = null;

    try {
        cloudReports = await getCloudReports();
    } catch (error) {
        cloudError = error;
    }

    adminReports.replaceChildren();

    if (cloudError) {
        adminReports.appendChild(createElement(
            "p",
            "تعذر تحميل البلاغات المشتركة: " + cloudError.message
        ));
    } else {
        adminReports.appendChild(createElement(
            "h3",
            "البلاغات المشتركة من قاعدة البيانات"
        ));

        if (!cloudReports.length) {
            adminReports.appendChild(createElement(
                "p",
                "لا توجد بلاغات مشتركة حتى الآن."
            ));
        } else {
            cloudReports.forEach(report => {
                adminReports.appendChild(createCloudReportCard(report));
            });
        }
    }

    const cloudNumbers = new Set(
        cloudReports.map(report => report.report_number)
    );

    const localReports = getData("sinaReports").filter(
        report => !cloudNumbers.has(report.number)
    );

    adminReports.appendChild(createElement(
        "h3",
        "البلاغات المحلية على هذا الجهاز فقط"
    ));

    if (!localReports.length) {
        adminReports.appendChild(createElement(
            "p",
            "لا توجد بلاغات محلية إضافية."
        ));
    } else {
        localReports.slice().reverse().forEach(report => {
            adminReports.appendChild(createLocalReportCard(report));
        });
    }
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
// تقييم المناطق - قاعدة بيانات Supabase
// ======================================

const submitRating = document.getElementById("submitRating");
const ratingNotes = document.getElementById("ratingNotes");
const ratingResult = document.getElementById("ratingResult");
const ratingsOverview = document.getElementById("ratingsOverview");

// إرسال تقييم جديد إلى قاعدة البيانات
submitRating.addEventListener("click", async () => {
    const city = ratingCity.value;
    const area = ratingArea.value;

    const selectedRating = document.querySelector(
        'input[name="cleanlinessRating"]:checked'
    );

    const notes = ratingNotes.value.trim();

    if (!city || !area || !selectedRating) {
        ratingResult.textContent =
            "من فضلك اختر المدينة والمنطقة والتقييم.";
        return;
    }

    const stars = Number(selectedRating.value);

    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
        ratingResult.textContent = "التقييم غير صحيح. اختر من نجمة إلى 5 نجوم.";
        return;
    }

    submitRating.disabled = true;
    ratingResult.textContent = "جارٍ إرسال تقييمك إلى قاعدة البيانات...";

    try {
        const { error } = await supabaseClient
            .from("ratings")
            .insert({
                city,
                area,
                stars,
                notes: notes || null
            });

        if (error) {
            throw error;
        }

        ratingResult.textContent =
            "تم إرسال تقييمك إلى قاعدة البيانات بنجاح، شكرًا لمشاركتك!";

        ratingCity.value = "";
        fillAreas(ratingCity, ratingArea);
        selectedRating.checked = false;
        ratingNotes.value = "";

        await renderRatings();

    } catch (error) {
        console.error("Rating submission failed:", error);

        ratingResult.textContent =
            "تعذر إرسال التقييم إلى قاعدة البيانات. حاول مرة أخرى لاحقًا.";

    } finally {
        submitRating.disabled = false;
    }
});

// عرض متوسط التقييمات المشتركة
async function renderRatings() {
    ratingsOverview.replaceChildren();
    ratingsOverview.textContent = "جارٍ تحميل التقييمات المشتركة...";

    try {
        const { data, error } = await supabaseClient.rpc(
            "public_rating_summary"
        );

        if (error) {
            throw error;
        }

        ratingsOverview.replaceChildren();

        if (!Array.isArray(data) || data.length === 0) {
            ratingsOverview.textContent =
                "لا توجد تقييمات حتى الآن.";
            return;
        }

        data.forEach(rating => {
            const average = Number(rating.average_stars);
            const count = Number(rating.total_ratings);

            const card = createElement("article", undefined, "rating-card");

            card.appendChild(createElement(
                "h3",
                rating.city + " - " + rating.area
            ));

            card.appendChild(createElement(
                "p",
                "متوسط التقييم: " + average.toFixed(1) + " من 5"
            ));

            card.appendChild(createElement(
                "p",
                "عدد التقييمات: " + count
            ));

            ratingsOverview.appendChild(card);
        });

    } catch (error) {
        console.error("Loading ratings failed:", error);

        ratingsOverview.replaceChildren();
        ratingsOverview.textContent =
            "تعذر تحميل التقييمات المشتركة. حاول تحديث الصفحة لاحقًا.";
    }
}

// ======================================
// أخبار البيئة - أخبار منشورة من مصادر صحفية
// ======================================

const newsContainer = document.getElementById("newsContainer");

const environmentalNews = [
    {
        title: "توريد 1350 شجرة لشمال سيناء ضمن مبادرة 100 مليون شجرة",
        date: "5 ديسمبر 2026",
        description:
            "جهود لدعم المساحات الخضراء في شمال سيناء، من خلال توريد 1350 شجرة من نوعي التيكوما والجاكرندا، تمهيدًا لزراعتها في الميادين والمدارس والطرق ودور الرعاية.",
        source: "اليوم السابع",
        url: "https://www.youm7.com/story/2026/12/5/جهود-الدولة-فى-الزراعة-بشمال-سيناء-مساحات-خضراء-جديدة-ضمن/7635982"
    },
    {
        title: "حملات نظافة مكثفة في مدينة نخل",
        date: "28 نوفمبر 2026",
        description:
            "تواصل الوحدة المحلية بمدينة نخل تنفيذ حملات ميدانية لرفع المخلفات وتنظيف الشوارع، بهدف تحسين المظهر الحضاري والحفاظ على البيئة.",
        source: "سيناء نيوز",
        url: "https://www.sinai.news/sinai/حملات-نظافة-مكثفة-في-نخل-تحرك-ميداني-لرفع-المخلفات-وتحسين-المظهر-الحضاري/"
    },
    {
        title: "حملة نظافة بمحيط معبر رفح البري",
        date: "12 ديسمبر 2026",
        description:
            "نفذت رئاسة مركز ومدينة رفح حملة نظافة بمحيط المعبر البري، شملت رفع المخلفات والقمامة وكنس وتمهيد الطرق والمداخل وتنظيف الساحات.",
        source: "بوابة الشروق",
        url: "https://www.shorouknews.com/news/view.aspx?cdate=12122026&id=a7803ce2-b5d8-4cf2-8adb-f41dab930469"
    }
];

function displayNews() {
    newsContainer.replaceChildren();

    environmentalNews.forEach(news => {
        const article = createElement("article", undefined, "news-card");

        article.appendChild(createElement("h3", news.title));
        article.appendChild(createElement("p", news.description));

        article.appendChild(createElement(
            "small",
            "تاريخ النشر: " + news.date
        ));

        article.appendChild(createElement(
            "p",
            "المصدر: " + news.source
        ));

        const sourceLink = document.createElement("a");
        sourceLink.textContent = "قراءة الخبر الأصلي";
        sourceLink.href = news.url;
        sourceLink.target = "_blank";
        sourceLink.rel = "noopener noreferrer";
        sourceLink.setAttribute("aria-label", "قراءة الخبر الأصلي من " + news.source);

        article.appendChild(sourceLink);
        newsContainer.appendChild(article);
    });
}

// ======================================
// إدارة الحملات وأرشيفها - تخزين محلي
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
        campaignResult.textContent =
            "أكمل عنوان الحملة والمدينة والمنطقة والوصف.";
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

        campaignResult.textContent = "تم حفظ الحملة محليًا بنجاح.";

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
        campaignArchive.textContent =
            "لا توجد حملات مكتملة في الأرشيف حتى الآن.";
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
    card.appendChild(createElement(
        "p",
        "الموقع: " + campaign.city + " - " + campaign.area
    ));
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
// رسائل التواصل - تخزين محلي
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

    contactResult.textContent =
        "تم حفظ رسالتك محليًا. شكرًا لتواصلك.";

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
        container.textContent =
            "لا توجد رسائل محفوظة محليًا حتى الآن.";
        return;
    }

    messages.slice().reverse().forEach(message => {
        const card = createElement("article", undefined, "message-card");

        card.appendChild(createElement("h4", message.name));
        card.appendChild(createElement(
            "p",
            "البريد: " + (message.email || "غير متوفر")
        ));
        card.appendChild(createElement("p", message.message));
        card.appendChild(createElement("small", message.date));

        container.appendChild(card);
    });
}

// ======================================
// تحديث لوحة الإدارة
// ======================================

document.getElementById("refreshAdmin").addEventListener("click", async () => {
    if (!adminIsAuthenticated) return;

    const refreshButton = document.getElementById("refreshAdmin");
    refreshButton.disabled = true;

    try {
        await renderAdminReports();
        renderMessages();
        renderCampaigns();
        await renderRatings();
    } finally {
        refreshButton.disabled = false;
    }
});

// ======================================
// تصدير نسخة احتياطية من البيانات المحلية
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
renderRatings();
renderCampaigns();
renderMessages();

initializeAdminAuth();
