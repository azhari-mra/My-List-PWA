const { app, BrowserWindow } = require('electron');
const path = require('path');

// هذه الدالة هي المسؤولة عن إنشاء نافذة التطبيق الرئيسية
function createWindow () {
  // إنشاء نافذة المتصفح.
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    minWidth: 800, // حد أدنى للعرض
    minHeight: 600, // حد أدنى للارتفاع
    icon: path.join(__dirname, 'img/movie-camera.png'), // إذا كان لديك أيقونة، تأكد من وضعها في مجلد img
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      // يجب تفعيل contextIsolation و nodeIntegration بشكل صحيح 
      // لتجنب مشاكل الأمان، لكن لتشغيل تطبيق بسيط نستخدم الإعدادات الأساسية
      contextIsolation: false,
      nodeIntegration: true,
      enableRemoteModule: true // لتسهيل عملية التطبيق
    }
  });

  // تحميل ملف index.htm الخاص بك
  mainWindow.loadFile('index.htm');

  // إزالة شريط القائمة الافتراضي (إذا لم تكن تحتاجه)
  mainWindow.setMenuBarVisibility(false);

  // لفتح أدوات المطورين (DevTools) عند الحاجة
  // mainWindow.webContents.openDevTools();
}

// عندما يكون Electron جاهزاً، يتم استدعاء الدالة
app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    // إعادة إنشاء النافذة عند النقر على الأيقونة في Dock (ماك)
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// إغلاق التطبيق عند إغلاق جميع النوافذ (باستثناء ماك)
app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});