# Инструкции по получению прав доступа к Google сервисам

## Необходимые права доступа

Для работы скрипта требуются следующие разрешения:
- Google Drive API - для работы с файлами и папками
- Google Sheets API - для записи данных в таблицы
- Google Apps Script API - для создания и управления скриптами
- Gemini API - для классификации файлов с помощью ИИ

## Пошаговая инструкция по настройке

### 1. Настройка Google Cloud Console

1. **Перейти в Google Cloud Console**
   - Откройте https://console.cloud.google.com/
   - Войдите в свой Google аккаунт

2. **Создать новый проект**
   - Нажмите на выпадающий список проектов в верхней части экрана
   - Нажмите "Новый проект"
   - Введите название проекта (например, "Drive File Processor")
   - Нажмите "Создать"

3. **Включить необходимые API**
   - В левом меню выберите "API и сервисы" > "Библиотека"
   - Найдите и включите следующие API:
     - Google Drive API
     - Google Sheets API
     - Google Apps Script API
     - Generative Language API (Gemini)

### 2. Настройка учетных данных

1. **Создать API ключ для Gemini**
   - Перейдите в "API и сервисы" > "Учетные данные"
   - Нажмите "Создать учетные данные" > "API ключ"
   - Скопируйте созданный ключ
   - Нажмите "Ограничить ключ" и выберите "Generative Language API"

2. **Настроить OAuth 2.0 для Apps Script**
   - В "API и сервисы" > "Учетные данные"
   - Нажмите "Создать учетные данные" > "OAuth client ID"
   - Выберите "Веб-приложение"
   - Добавьте URI перенаправления: `https://script.google.com/macros/d/{SCRIPT_ID}/usercallback`
   - Скачайте JSON файл с учетными данными

### 3. Настройка Apps Script проекта

1. **Создать новый проект**
   - Откройте https://script.google.com/
   - Нажмите "Новый проект"
   - Дайте название проекту

2. **Настроить манифест**
   - В редакторе нажмите на "appsscript.json" в левой панели
   - Добавьте необходимые разрешения:
   ```json
   {
     "timeZone": "Europe/Moscow",
     "dependencies": {},
     "exceptionLogging": "STACKDRIVER",
     "runtimeVersion": "V8",
     "oauthScopes": [
       "https://www.googleapis.com/auth/drive",
       "https://www.googleapis.com/auth/spreadsheets",
       "https://www.googleapis.com/auth/script.external_request"
     ]
   }
   ```

3. **Добавить API ключи**
   - Создайте файл `config.gs` с конфигурацией:
   ```javascript
   const CONFIG = {
     GEMINI_API_KEY: 'YOUR_GEMINI_API_KEY_HERE',
     SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID_HERE',
     TARGET_FOLDER_ID: 'YOUR_TARGET_FOLDER_ID_HERE'
   };
   ```

### 4. Создание таблицы Google Sheets

1. **Создать новую таблицу**
   - Откройте https://sheets.google.com/
   - Создайте новую таблицу с именем "FilesQA"
   - Настройте заголовки столбцов:
     - A1: FileName
     - B1: FileId
     - C1: FileType
     - D1: FileSize
     - E1: FileCreated
     - F1: FileModified
     - G1: FileAccessed
     - H1: FileCategory

2. **Получить ID таблицы**
   - Скопируйте ID из URL таблицы
   - Вставьте в конфигурацию скрипта

### 5. Настройка папки для мониторинга

1. **Создать папку в Google Drive**
   - Откройте https://drive.google.com/
   - Создайте папку для мониторинга файлов
   - Получите ID папки из URL
   - Вставьте в конфигурацию скрипта

2. **Создать папку "Other"**
   - Создайте папку с именем "Other" в той же директории
   - Эта папка будет использоваться для перемещения файлов категории 3

### 6. Тестирование доступа

1. **Запустить тестовую функцию**
   - Создайте простую тестовую функцию в Apps Script:
   ```javascript
   function testAccess() {
     try {
       // Тест доступа к Drive
       const folders = DriveApp.getFolders();
       Logger.log('Drive API доступен');
       
       // Тест доступа к Sheets
       const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
       Logger.log('Sheets API доступен');
       
       // Тест доступа к Gemini API
       const response = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models', {
         headers: {
           'X-Goog-Api-Key': CONFIG.GEMINI_API_KEY
         }
       });
       Logger.log('Gemini API доступен');
       
     } catch (error) {
       Logger.log('Ошибка: ' + error.toString());
     }
   }
   ```

2. **Запустить тест**
   - Выберите функцию `testAccess` в выпадающем списке
   - Нажмите "Выполнить"
   - Проверьте логи в "Выполнения"

## Устранение неполадок

### Ошибка "Доступ запрещен"
- Проверьте, что все необходимые API включены в Google Cloud Console
- Убедитесь, что OAuth scope правильно настроены в манифесте

### Ошибка "API ключ недействителен"
- Проверьте правильность API ключа Gemini
- Убедитесь, что ключ ограничен только необходимыми API

### Ошибка "Таблица не найдена"
- Проверьте правильность ID таблицы в конфигурации
- Убедитесь, что у скрипта есть доступ к таблице

### Ошибка "Папка не найдена"
- Проверьте правильность ID папки в конфигурации
- Убедитесь, что папка существует и доступна

## Безопасность

1. **Защита API ключей**
   - Никогда не делитесь API ключами
   - Используйте ограничения для API ключей
   - Регулярно ротируйте ключи

2. **Настройка доступа**
   - Предоставляйте минимально необходимые разрешения
   - Регулярно проверяйте список пользователей с доступом
   - Используйте двухфакторную аутентификацию

## Следующие шаги

После успешного прохождения всех тестов:
1. Сохраните все конфигурационные данные
2. Перейдите к созданию основного скрипта
3. Настройте триггеры для автоматического выполнения

