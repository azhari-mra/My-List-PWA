// بيانات التطبيق
let items = JSON.parse(localStorage.getItem('mra-items')) || [];
let currentRatingItem = null;
// متغير جديد لحفظ العنصر المراد حذفه
let currentDeleteItem = null;
// متغير جديد لحفظ العنصر المراد تعديله (مضافة حديثاً)
let currentEditItem = null; 

// عناصر DOM
const pages = document.querySelectorAll('.page');
// تم تحديث هذا السطر ليشمل زر "إضافة متعة جديدة" في الرئيسية (.add-new-btn)
const navButtons = document.querySelectorAll('.nav-btn, .add-new-btn'); 
const filterButtons = document.querySelectorAll('.filter-btn');
const addForm = document.getElementById('add-form');
// عناصر حقل الصورة للإضافة (مضافة حديثاً)
const addItemImageInput = document.getElementById('item-image');
const addItemImagePreview = document.getElementById('item-image-preview');

const libraryItems = document.getElementById('library-items');
const recentItems = document.getElementById('recent-items');
const ratingModal = document.getElementById('rating-modal');
// إضافة عنصر DOM لنافذة الحذف
const deleteModal = document.getElementById('delete-modal');
// إضافة عناصر نافذة التعديل (مضافة حديثاً)
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const editItemImageInput = document.getElementById('edit-item-image');
const editItemImagePreview = document.getElementById('edit-item-image-preview');


const closeModalButtons = document.querySelectorAll('.close-modal');
const saveRatingBtn = document.getElementById('save-rating');
const stars = document.querySelectorAll('.star');
const exportBtn = document.getElementById('export-data');
const importBtn = document.getElementById('import-data');
// إضافة أزرار نافذة الحذف
const confirmDeleteBtn = document.getElementById('confirm-delete');
const cancelDeleteBtn = document.getElementById('cancel-delete');
const itemToDeleteName = document.getElementById('item-to-delete-name');


// ************ الدوال المساعدة للصور (التعامل مع Base64) ************

// تحويل الصورة المحددة (سواء كانت رابط أو ملف) إلى Base64
function toBase64(fileOrURL) {
    return new Promise((resolve) => {
        if (typeof fileOrURL === 'string' && fileOrURL.startsWith('http')) {
            // التعامل مع الروابط القديمة أو البديلة
            resolve(fileOrURL); 
            return;
        }

        if (fileOrURL instanceof File) {
            const reader = new FileReader();
            reader.readAsDataURL(fileOrURL);
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => resolve(null); // في حال وجود خطأ
        } else {
            // إذا كان فارغًا
            resolve(null);
        }
    });
}

// معالجة تغيير حقل الصورة (لإضافة ومعاينة الصورة)
function handleImageChange(event, previewElement, itemImageInput) {
    const file = event.target.files[0];
    if (file) {
        if (file.size > 1024 * 1024 * 5) { // حد أقصى 5 ميجابايت
            alert("حجم الصورة كبير جداً (أكثر من 5 ميجابايت).");
            itemImageInput.value = ''; // مسح الملف المحدد
            previewElement.style.backgroundImage = 'none';
            previewElement.textContent = 'اختر صورة (اختياري)';
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            previewElement.style.backgroundImage = `url(${e.target.result})`;
            previewElement.textContent = ''; // إزالة نص 'اختر صورة'
        };
        reader.readAsDataURL(file);
    } else {
        previewElement.style.backgroundImage = 'none';
        previewElement.textContent = 'اختر صورة (اختياري)';
    }
}

// ************ نهاية الدوال المساعدة للصور ************


// تحديث الإحصائيات
function updateStats() {
    const animeCount = items.filter(item => item.type === 'anime').length;
    const moviesCount = items.filter(item => item.type === 'movie').length;
    const seriesCount = items.filter(item => item.type === 'series').length;
    
    document.getElementById('anime-count').textContent = animeCount;
    document.getElementById('movies-count').textContent = moviesCount;
    document.getElementById('series-count').textContent = seriesCount;
}

// عرض العناصر في المكتبة
function displayLibraryItems(filter = 'all') {
    libraryItems.innerHTML = '';
    
    let filteredItems = items;
    
    if (filter !== 'all') {
        if (filter === 'to-watch') {
            filteredItems = items.filter(item => !item.watched);
        } else if (filter === 'watched') {
            filteredItems = items.filter(item => item.watched);
        } else {
            filteredItems = items.filter(item => item.type === filter);
        }
    }
    
    // الترتيب: الأحدث أولاً في المكتبة
    const sortedItems = [...filteredItems].sort((a, b) => b.id - a.id);

    
    if (sortedItems.length === 0) {
        libraryItems.innerHTML = '<p style="grid-column: 1/-1; text-align: center; font-size: 0.8rem;">لا توجد عناصر لعرضها</p>';
        return;
    }
    
    sortedItems.forEach(item => {
        const itemCard = document.createElement('div');
        itemCard.className = 'item-card';
        // استخدام صورة بديلة إذا لم يكن هناك image
        const itemImageURL = item.image && item.image.length > 10 ? item.image : 'https://via.placeholder.com/200x250/333/aaa?text=No+Image';
        const hasImage = item.image && item.image.length > 10;

        itemCard.innerHTML = `
            <div class="item-poster" style="background-image: url(${itemImageURL});">
                ${!hasImage ? 'صورة ' + getTypeName(item.type) : ''}
            </div>
            <div class="item-info">
                <h3>${item.name}</h3>
                <p>${getTypeName(item.type)} - ${getGenreName(item.genre)}</p>
                ${item.rating ? `<div class="rating">${getStarRating(item.rating)} (${item.rating}/5)</div>` : ''}
            </div>
            <div class="item-actions">
                <div class="action-btn to-watch ${!item.watched ? 'active pressed' : ''}" data-id="${item.id}">أريد مشاهدته</div>
                <div class="action-btn watched ${item.watched ? 'active pressed' : ''}" data-id="${item.id}">تمت مشاهدته</div>
                <div class="action-btn edit-item" data-id="${item.id}">تعديل</div>
                <div class="action-btn delete-item" data-id="${item.id}">حذف</div>
            </div>
        `;
        libraryItems.appendChild(itemCard);
    });
    
    // إضافة مستمعي الأحداث للأزرار
    document.querySelectorAll('.to-watch').forEach(btn => {
        btn.addEventListener('click', function() {
            const itemId = this.getAttribute('data-id');
            markAsToWatch(itemId);
        });
    });
    
    document.querySelectorAll('.watched').forEach(btn => {
        btn.addEventListener('click', function() {
            const itemId = this.getAttribute('data-id');
            openRatingModal(itemId);
        });
    });

    // إضافة مستمع الحدث لزر الحذف
    document.querySelectorAll('.delete-item').forEach(btn => {
        btn.addEventListener('click', function() {
            const itemId = this.getAttribute('data-id');
            openDeleteModal(itemId);
        });
    });

    // إضافة مستمع الحدث لزر التعديل الجديد
    document.querySelectorAll('.edit-item').forEach(btn => {
        btn.addEventListener('click', function() {
            const itemId = this.getAttribute('data-id');
            openEditModal(itemId); 
        });
    });
}

// عرض العناصر الحديثة في الصفحة الرئيسية (لم يتغير)
function displayRecentItems() {
    recentItems.innerHTML = '';
    const recent = items.slice(-4).reverse(); // آخر 4 عناصر
    
    if (recent.length === 0) {
        recentItems.innerHTML = '<p style="grid-column: 1/-1; text-align: center; font-size: 0.8rem;">لا توجد عناصر حديثة</p>';
        return;
    }
    
    recent.forEach(item => {
        const itemCard = document.createElement('div');
        itemCard.className = 'item-card';
        // استخدام صورة بديلة إذا لم يكن هناك image
        const itemImageURL = item.image && item.image.length > 10 ? item.image : 'https://via.placeholder.com/200x250/333/aaa?text=No+Image';
        const hasImage = item.image && item.image.length > 10;
        
        itemCard.innerHTML = `
            <div class="item-poster" style="background-image: url(${itemImageURL});">
                ${!hasImage ? 'صورة ' + getTypeName(item.type) : ''}
            </div>
            <div class="item-info">
                <h3>${item.name}</h3>
                <p>${getTypeName(item.type)} - ${getGenreName(item.genre)}</p>
            </div>
        `;
        recentItems.appendChild(itemCard);
    });
}

// الحصول على اسم النوع بالعربية
function getTypeName(type) {
    switch(type) {
        case 'anime': return 'أنمي';
        case 'movie': return 'فيلم';
        case 'series': return 'مسلسل';
        default: return type;
    }
}

// الحصول على اسم التصنيف بالعربية - تم إضافة التصنيف "إثارة"
function getGenreName(genre) {
    switch(genre) {
        case 'action': return 'أكشن';
        case 'horror': return 'رعب';
        case 'romance': return 'رومانسي';
        case 'comedy': return 'كوميدي';
        case 'drama': return 'دراما';
        case 'sci-fi': return 'خيال علمي';
        case 'thriller': return 'إثارة'; // التصنيف الجديد
        default: return genre;
    }
}

// الحصول على تقييم النجوم
function getStarRating(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += i <= rating ? '★' : '☆';
    }
    return stars;
}

// علامة "أريد مشاهدته"
function markAsToWatch(itemId) {
    const itemIndex = items.findIndex(item => item.id == itemId);
    if (itemIndex !== -1) {
        items[itemIndex].watched = false;
        items[itemIndex].rating = null;
        items[itemIndex].comment = null;
        saveItems();
        // تمرير الفلتر النشط الحالي لإعادة العرض بشكل صحيح
        displayLibraryItems(document.querySelector('.filter-btn.active').getAttribute('data-filter')); 
    }
}

// فتح نافذة التأكيد للحذف الجديدة
function openDeleteModal(itemId) {
    const item = items.find(item => item.id == itemId);
    if (item) {
        currentDeleteItem = item;
        itemToDeleteName.textContent = item.name;
        deleteModal.style.display = 'flex';
    }
}

// دالة حذف العنصر الفعلية
function executeDeleteItem() {
    if (!currentDeleteItem) return;
    
    // فلترة القائمة لإزالة العنصر المطابق للـ ID
    items = items.filter(item => item.id != currentDeleteItem.id);
    saveItems();
    
    // إخفاء نافذة التأكيد وتصفير متغير العنصر
    deleteModal.style.display = 'none';
    currentDeleteItem = null;
    
    // إعادة عرض عناصر المكتبة بعد الحذف
    displayLibraryItems(document.querySelector('.filter-btn.active').getAttribute('data-filter'));
}


// ************ دوال التعديل الجديدة ************

// فتح نافذة التعديل
function openEditModal(itemId) {
    const item = items.find(item => item.id == itemId);
    if (item) {
        currentEditItem = item;
        document.getElementById('edit-item-name').value = item.name;
        document.getElementById('edit-item-type').value = item.type;
        document.getElementById('edit-item-genre').value = item.genre;
        
        // إعداد معاينة الصورة الحالية
        if (item.image) {
            editItemImagePreview.style.backgroundImage = `url(${item.image})`;
            editItemImagePreview.textContent = '';
        } else {
            editItemImagePreview.style.backgroundImage = 'none';
            editItemImagePreview.textContent = 'اختر صورة (اختياري)';
        }
        
        // مسح قيمة حقل الملف عند الفتح لمنع تحميل نفس الملف القديم بالخطأ
        document.getElementById('edit-item-image').value = '';

        editModal.style.display = 'flex';
    }
}

// حفظ التعديلات
async function saveEdit(e) {
    e.preventDefault();
    
    if (!currentEditItem) return;
    
    const name = document.getElementById('edit-item-name').value;
    const type = document.getElementById('edit-item-type').value;
    const genre = document.getElementById('edit-item-genre').value;
    
    // تحقق من تكرار الاسم مع تجاهل الاسم القديم للعنصر الحالي
    const isDuplicate = items.some(item => item.name === name && item.id !== currentEditItem.id);
    if (isDuplicate) {
        alert(`العنصر "${name}" موجود بالفعل في القائمة!`);
        return; 
    }
    
    // معالجة الصورة الجديدة إذا تم اختيار ملف جديد
    let newImage = currentEditItem.image;
    if (editItemImageInput.files.length > 0) {
        // تحويل الملف إلى Base64
        newImage = await toBase64(editItemImageInput.files[0]);
    }

    const itemIndex = items.findIndex(item => item.id === currentEditItem.id);
    if (itemIndex !== -1) {
        items[itemIndex].name = name;
        items[itemIndex].image = newImage;
        items[itemIndex].type = type;
        items[itemIndex].genre = genre;
        
        saveItems();
        // تمرير الفلتر النشط الحالي لإعادة العرض بشكل صحيح
        displayLibraryItems(document.querySelector('.filter-btn.active').getAttribute('data-filter')); 
    }
    
    editModal.style.display = 'none';
    currentEditItem = null;
    editItemImageInput.value = ''; // مسح الملف المحدد بعد الحفظ
}

// ************ نهاية دوال التعديل الجديدة ************


// فتح نافذة التقييم
function openRatingModal(itemId) {
    const item = items.find(item => item.id == itemId);
    if (item) {
        currentRatingItem = item;
        document.getElementById('item-to-rate').textContent = item.name;
        document.getElementById('item-comment').value = item.comment || '';
        
        // تعيين النجوم إذا كان هناك تقييم سابق
        if (item.rating) {
            stars.forEach(star => {
                if (star.getAttribute('data-rating') <= item.rating) {
                    star.classList.add('active');
                } else {
                    star.classList.remove('active');
                }
            });
        } else {
            stars.forEach(star => star.classList.remove('active'));
        }
        
        ratingModal.style.display = 'flex';
    }
}

// حفظ التقييم - تم إصلاح هذه الدالة
function saveRating() {
    if (!currentRatingItem) return;
    
    // ********* تم الإصلاح هنا: الحصول على عدد النجوم النشطة *********
    // استخدام querySelectorAll للحصول على كل النجوم التي تحمل الصنف 'active'
    const activeStars = document.querySelectorAll('#rating-modal .star.active'); 
    // التقييم يساوي عدد النجوم النشطة (وهو القيمة الصحيحة)
    const rating = activeStars.length;
    // ***************************************************************

    const comment = document.getElementById('item-comment').value;
    
    const itemIndex = items.findIndex(item => item.id === currentRatingItem.id);
    if (itemIndex !== -1) {
        items[itemIndex].watched = true;
        items[itemIndex].rating = rating;
        items[itemIndex].comment = comment;
        saveItems();
        // تمرير الفلتر النشط الحالي لإعادة العرض بشكل صحيح
        displayLibraryItems(document.querySelector('.filter-btn.active').getAttribute('data-filter'));
    }
    
    ratingModal.style.display = 'none';
    currentRatingItem = null;
}

// حفظ العناصر في localStorage
function saveItems() {
    localStorage.setItem('mra-items', JSON.stringify(items));
    updateStats();
    displayRecentItems();
}

// 1. دالة تصدير البيانات (ExportData) - الكود صحيح وفعّال
function exportData() {
    const dataStr = JSON.stringify(items, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = 'mra-data.json';
    link.click();
}

// 2. دالة استيراد البيانات (ImportData) - الكود صحيح وفعّال ويحتوي على منطق دمج لمنع التكرار
function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = e => {
        const file = e.target.files[0];
        const reader = new FileReader();
        
        reader.onload = event => {
            try {
                const importedItems = JSON.parse(event.target.result);
                
                if (Array.isArray(importedItems)) {
                    
                    // منطق الدمج (Merge Logic)
                    const existingNames = new Set(items.map(item => item.name));
                    
                    const newUniqueItems = importedItems.filter(newItem => {
                        return !existingNames.has(newItem.name);
                    });
                    
                    items = items.concat(newUniqueItems);
                    
                    saveItems();
                    // عرض الكل افتراضياً بعد الاستيراد
                    displayLibraryItems('all');
                    
                    if (newUniqueItems.length > 0) {
                        alert(`تم استيراد ${newUniqueItems.length} عنصر جديد بنجاح!`);
                    } else {
                        alert('تم استيراد البيانات، ولكن لم يتم إضافة أي عناصر جديدة لتجنب التكرار.');
                    }

                } else {
                    alert('ملف غير صالح. يرجى اختيار ملف JSON صحيح.');
                }
            } catch (error) {
                console.error('Import Error:', error);
                alert('خطأ في قراءة الملف. يرجى التأكد من صحة الملف.');
            }
        };
        
        reader.readAsText(file);
    };
    
    input.click();
}

// مستمعي الأحداث
// التنقل بين الصفحات
navButtons.forEach(button => {
    button.addEventListener('click', function(e) {
        e.preventDefault();
        const targetPage = this.getAttribute('data-page');
        
        // إزالة حالة التفعيل من جميع أزرار التنقل الرئيسية فقط
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        
        // تفعيل الزر المناظر للصفحة في شريط التنقل الرئيسي
        const mainNavBtn = document.querySelector(`.nav-btn[data-page="${targetPage}"]`);
        if (mainNavBtn) {
            mainNavBtn.classList.add('active');
        }
        
        pages.forEach(page => page.classList.remove('active'));
        document.getElementById(targetPage).classList.add('active');
    });
});

// تصفية المكتبة
filterButtons.forEach(button => {
    button.addEventListener('click', function() {
        filterButtons.forEach(btn => btn.classList.remove('active'));
        this.classList.add('active');
        
        const filter = this.getAttribute('data-filter');
        displayLibraryItems(filter);
    });
});

// إضافة عنصر جديد
addForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const name = document.getElementById('item-name').value;
    const type = document.getElementById('item-type').value;
    const genre = document.getElementById('item-genre').value;
    
    // تحقق من عدم تكرار الاسم قبل الإضافة
    const isDuplicate = items.some(item => item.name === name);
    if (isDuplicate) {
        alert(`العنصر "${name}" موجود بالفعل في القائمة!`);
        return; 
    }
    
    // معالجة الصورة باستخدام Base64
    let itemImageBase64 = null;
    if (addItemImageInput.files.length > 0) {
        itemImageBase64 = await toBase64(addItemImageInput.files[0]);
    }

    const newItem = {
        id: Date.now(),
        name,
        image: itemImageBase64, // حفظ كـ Base64
        type,
        genre,
        watched: false,
        rating: null,
        comment: null,
        addedDate: new Date().toISOString()
    };
    
    items.push(newItem);
    saveItems();
    
    // إعادة تعيين النموذج (مع مسح الصورة)
    addForm.reset();
    addItemImagePreview.style.backgroundImage = 'none';
    addItemImagePreview.textContent = 'اختر صورة (اختياري)';
    
    // الانتقال إلى المكتبة بعد الإضافة
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    // التأكد من أن زر المكتبة هو الذي يتم تفعيله
    const libraryNavBtn = document.querySelector('[data-page="library"]');
    if (libraryNavBtn) {
        libraryNavBtn.classList.add('active');
    }
    
    pages.forEach(page => page.classList.remove('active'));
    document.getElementById('library').classList.add('active');
    
    // إعادة تعيين أزرار التصفية في المكتبة إلى "الكل" وتفعيلها
    filterButtons.forEach(btn => btn.classList.remove('active'));
    const allFilterBtn = document.querySelector('.filter-btn[data-filter="all"]');
    if (allFilterBtn) {
        allFilterBtn.classList.add('active');
    }

    // عرض العناصر الجديدة
    displayLibraryItems('all');
});

// مستمع حدث حفظ التعديل
editForm.addEventListener('submit', saveEdit);

// مستمعات أحداث تغيير ملف الصورة
addItemImageInput.addEventListener('change', (e) => handleImageChange(e, addItemImagePreview, addItemImageInput));
editItemImageInput.addEventListener('change', (e) => handleImageChange(e, editItemImagePreview, editItemImageInput));

// نافذة التقييم ونافذة التأكيد ونافذة التعديل
closeModalButtons.forEach(closeBtn => {
    closeBtn.addEventListener('click', function() {
        const modalId = this.getAttribute('data-modal');
        if (modalId === 'rating-modal') {
             ratingModal.style.display = 'none';
        } else if (modalId === 'delete-modal') {
             deleteModal.style.display = 'none';
             currentDeleteItem = null; // إلغاء تحديد العنصر
        } else if (modalId === 'edit-modal') {
             editModal.style.display = 'none';
             currentEditItem = null; // إلغاء تحديد العنصر
             editItemImageInput.value = ''; // مسح الملف المحدد
        }
    });
});

saveRatingBtn.addEventListener('click', saveRating);

stars.forEach(star => {
    star.addEventListener('click', function() {
        const rating = this.getAttribute('data-rating');
        
        stars.forEach(s => {
            if (s.getAttribute('data-rating') <= rating) {
                s.classList.add('active');
            } else {
                s.classList.remove('active');
            }
        });
    });
});

// مستمعات الأحداث لنافذة التأكيد
confirmDeleteBtn.addEventListener('click', executeDeleteItem);
cancelDeleteBtn.addEventListener('click', function() {
    deleteModal.style.display = 'none';
    currentDeleteItem = null;
});

// إدارة البيانات
exportBtn.addEventListener('click', exportData);
importBtn.addEventListener('click', importData);

// التهيئة الأولية
updateStats();
displayLibraryItems('all');
displayRecentItems();