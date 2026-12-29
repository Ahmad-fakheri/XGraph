# XGraph (نسخه‌ی ۲)

## نصب اکستنشن
افترافکت را ببند، ZIP را کامل Extract کن.
- ویندوز: دوبار کلیک روی install-windows.bat
- مک: در Terminal بنویس `sh ` و install-mac.command را داخلش بکش و Enter بزن.
بعد: Window > Extensions (Legacy) > XGraph

## آپلود روی سی‌پنل (دیتابیس لازم نیست)
1. PHP نسخه‌ی 7.4 یا بالاتر (MultiPHP Manager) و SSL فعال (SSL/TLS Status > Run AutoSSL).
2. File Manager > public_html > Upload فایل ae-server.zip > Extract (پوشه‌ی ae ساخته می‌شود).
3. در ae فایل config.sample.php را به config.php تغییر نام بده و رمز حداقل ۱۰ کاراکتری بگذار.
4. پوشه‌ی ae/data باید قابل نوشتن باشد (معمولاً 755).
5. تست: /ae/library.php و بعد /ae/admin.php
6. خطای 403 هنگام Publish: از پشتیبانی هاست بخواه ModSecurity را برای /ae/admin.php استثنا کند.

آپدیت‌های بعدی config.php و library.json را پاک نمی‌کنند.
