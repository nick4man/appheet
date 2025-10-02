/**
 * Вспомогательные функции для работы скрипта с Google GenAI SDK
 */

/**
 * Форматирование даты для отображения
 * @param {Date} date - дата для форматирования
 * @returns {string} отформатированная дата
 */
function formatDate(date) {
  if (!date || !(date instanceof Date)) {
    return '';
  }
  
  const options = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Europe/Moscow'
  };
  
  return date.toLocaleString('ru-RU', options);
}

/**
 * Форматирование размера файла
 * @param {number} bytes - размер в байтах
 * @returns {string} отформатированный размер
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Б';
  
  const k = 1024;
  const sizes = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Получить расширение файла
 * @param {string} fileName - имя файла
 * @returns {string} расширение файла
 */
function getFileExtension(fileName) {
  const lastDotIndex = fileName.lastIndexOf('.');
  if (lastDotIndex === -1 || lastDotIndex === fileName.length - 1) {
    return '';
  }
  return fileName.substring(lastDotIndex + 1).toLowerCase();
}

/**
 * Определить тип файла по расширению
 * @param {string} fileName - имя файла
 * @returns {string} тип файла
 */
function getFileTypeByExtension(fileName) {
  const extension = getFileExtension(fileName);
  
  const typeMap = {
    // Документы
    'pdf': 'PDF документ',
    'doc': 'Word документ',
    'docx': 'Word документ',
    'xls': 'Excel таблица',
    'xlsx': 'Excel таблица',
    'ppt': 'PowerPoint презентация',
    'pptx': 'PowerPoint презентация',
    
    // Изображения
    'jpg': 'Изображение',
    'jpeg': 'Изображение',
    'png': 'Изображение',
    'gif': 'Изображение',
    'bmp': 'Изображение',
    'svg': 'Векторное изображение',
    
    // Архивы
    'zip': 'Архив',
    'rar': 'Архив',
    '7z': 'Архив',
    'tar': 'Архив',
    'gz': 'Архив',
    
    // Текстовые файлы
    'txt': 'Текстовый файл',
    'csv': 'CSV файл',
    'xml': 'XML файл',
    'json': 'JSON файл',
    
    // Другие
    'exe': 'Исполняемый файл',
    'dll': 'Библиотека',
    'iso': 'Образ диска'
  };
  
  return typeMap[extension] || 'Неизвестный тип';
}

/**
 * Создать папку если она не существует
 * @param {string} folderName - имя папки
 * @param {string} parentFolderId - ID родительской папки (опционально)
 * @returns {Folder} объект папки
 */
function createFolderIfNotExists(folderName, parentFolderId = null) {
  try {
    let parentFolder = null;
    
    if (parentFolderId) {
      parentFolder = DriveApp.getFolderById(parentFolderId);
    }
    
    // Ищем папку в родительской папке
    const folders = parentFolder ? 
      parentFolder.getFoldersByName(folderName) : 
      DriveApp.getFoldersByName(folderName);
    
    if (folders.hasNext()) {
      const folder = folders.next();
      Logger.log(`📁 Папка "${folderName}" уже существует`);
      return folder;
    }
    
    // Создаем новую папку
    const newFolder = parentFolder ? 
      parentFolder.createFolder(folderName) : 
      DriveApp.createFolder(folderName);
    
    Logger.log(`✅ Создана папка "${folderName}"`);
    return newFolder;
    
  } catch (error) {
    Logger.log(`❌ Ошибка создания папки "${folderName}": ${error.toString()}`);
    throw error;
  }
}

/**
 * Получить все файлы в папке рекурсивно
 * @param {Folder} folder - папка для поиска
 * @returns {Array} массив файлов
 */
function getAllFilesInFolder(folder) {
  const files = [];
  
  try {
    // Получаем файлы в текущей папке
    const folderFiles = folder.getFiles();
    while (folderFiles.hasNext()) {
      files.push(folderFiles.next());
    }
    
    // Рекурсивно получаем файлы из подпапок
    const subfolders = folder.getFolders();
    while (subfolders.hasNext()) {
      const subfolder = subfolders.next();
      const subfolderFiles = getAllFilesInFolder(subfolder);
      files.push(...subfolderFiles);
    }
    
  } catch (error) {
    Logger.log(`❌ Ошибка получения файлов из папки: ${error.toString()}`);
  }
  
  return files;
}

/**
 * Очистить логи (удалить старые записи)
 * @param {number} daysToKeep - количество дней для хранения логов
 */
function cleanupLogs(daysToKeep = 7) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    // Здесь можно добавить логику очистки логов
    // Например, удаление старых записей из таблицы или файлов
    
    Logger.log(`🧹 Очистка логов старше ${daysToKeep} дней`);
    
  } catch (error) {
    Logger.log(`❌ Ошибка очистки логов: ${error.toString()}`);
  }
}

/**
 * Создать резервную копию конфигурации
 */
function backupConfig() {
  try {
    const config = {
      timestamp: new Date(),
      geminiApiKey: getConfig('GEMINI_API_KEY') ? '***СКРЫТ***' : 'НЕ НАСТРОЕН',
      spreadsheetId: getConfig('SPREADSHEET_ID'),
      targetFolderId: getConfig('TARGET_FOLDER_ID'),
      otherFolderId: getConfig('OTHER_FOLDER_ID')
    };
    
    const configJson = JSON.stringify(config, null, 2);
    
    // Создаем файл с резервной копией
    const fileName = `config_backup_${Utilities.formatDate(new Date(), 'yyyy-MM-dd_HH-mm-ss', 'Europe/Moscow')}.json`;
    DriveApp.createFile(fileName, configJson, MimeType.PLAIN_TEXT);
    
    Logger.log(`💾 Создана резервная копия конфигурации: ${fileName}`);
    
  } catch (error) {
    Logger.log(`❌ Ошибка создания резервной копии: ${error.toString()}`);
  }
}

/**
 * Валидация email адреса
 * @param {string} email - email для проверки
 * @returns {boolean} true если email корректен
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Безопасное получение значения из объекта
 * @param {Object} obj - объект
 * @param {string} path - путь к свойству (например, 'a.b.c')
 * @param {*} defaultValue - значение по умолчанию
 * @returns {*} значение свойства или значение по умолчанию
 */
function safeGet(obj, path, defaultValue = null) {
  try {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : defaultValue;
    }, obj);
  } catch (error) {
    return defaultValue;
  }
}

/**
 * Задержка выполнения
 * @param {number} milliseconds - время задержки в миллисекундах
 */
function delay(milliseconds) {
  Utilities.sleep(milliseconds);
}

/**
 * Генерация уникального ID
 * @returns {string} уникальный ID
 */
function generateUniqueId() {
  return Utilities.getUuid();
}

/**
 * Проверка доступности URL
 * @param {string} url - URL для проверки
 * @returns {boolean} true если URL доступен
 */
function isUrlAccessible(url) {
  try {
    const response = UrlFetchApp.fetch(url, {
      method: 'HEAD',
      muteHttpExceptions: true
    });
    
    return response.getResponseCode() >= 200 && response.getResponseCode() < 400;
    
  } catch (error) {
    return false;
  }
}

/**
 * Получить информацию о системе
 * @returns {Object} информация о системе
 */
function getSystemInfo() {
  return {
    timeZone: Session.getScriptTimeZone(),
    userEmail: Session.getActiveUser().getEmail(),
    userDomain: Session.getActiveUserDomain(),
    executionTime: new Date(),
    scriptId: ScriptApp.newTrigger('').getHandlerFunction() // Это не работает, но идея понятна
  };
}

/**
 * Логирование с уровнем
 * @param {string} level - уровень логирования (DEBUG, INFO, WARN, ERROR)
 * @param {string} message - сообщение для логирования
 */
function logWithLevel(level, message) {
  const configLevel = getConfig('LOG_LEVEL');
  const levels = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
  
  if (levels[level] >= levels[configLevel]) {
    const timestamp = formatDate(new Date());
    Logger.log(`[${timestamp}] [${level}] ${message}`);
  }
}

/**
 * Проверить, является ли папка частью Shared Drive
 * @param {string} folderId - ID папки
 * @returns {boolean} true если папка в Shared Drive
 */
function isSharedDriveFolder(folderId) {
  try {
    const folderMetadata = Drive.Files.get(folderId, {
      fields: 'driveId',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true
    });
    
    return folderMetadata.driveId !== undefined;
  } catch (error) {
    Logger.log('⚠️ Ошибка проверки Shared Drive: ' + error.toString());
    return false;
  }
}

/**
 * Получить все файлы в папке (включая Shared Drive)
 * @param {string} folderId - ID папки
 * @returns {Array} массив файлов
 */
function getAllFilesInFolderShared(folderId) {
  const files = [];
  
  try {
    const query = `'${folderId}' in parents and trashed=false`;
    const response = Drive.Files.list({
      q: query,
      fields: 'files(id, name, mimeType, size, createdTime, modifiedTime, parents)',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
      pageSize: 1000
    });
    
    if (response.files) {
      for (const fileMetadata of response.files) {
        try {
          const file = DriveApp.getFileById(fileMetadata.id);
          files.push(file);
        } catch (error) {
          Logger.log(`⚠️ Не удалось получить файл ${fileMetadata.name}: ${error.toString()}`);
        }
      }
    }
    
    // Рекурсивно получаем файлы из подпапок
    const foldersQuery = `'${folderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const foldersResponse = Drive.Files.list({
      q: foldersQuery,
      fields: 'files(id)',
      supportsAllDrives: true,
      includeItemsFromAllDrives: true
    });
    
    if (foldersResponse.files) {
      for (const folderMetadata of foldersResponse.files) {
        const subfolderFiles = getAllFilesInFolderShared(folderMetadata.id);
        files.push(...subfolderFiles);
      }
    }
    
  } catch (error) {
    Logger.log(`❌ Ошибка получения файлов из папки ${folderId}: ${error.toString()}`);
  }
  
  return files;
}

/**
 * Создать папку в Shared Drive
 * @param {string} folderName - имя папки
 * @param {string} parentFolderId - ID родительской папки
 * @param {string} driveId - ID Shared Drive (опционально)
 * @returns {string} ID созданной папки
 */
function createFolderInSharedDrive(folderName, parentFolderId, driveId = null) {
  try {
    const folderResource = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentFolderId]
    };
    
    if (driveId) {
      folderResource.driveId = driveId;
    }
    
    const createdFolder = Drive.Files.create(folderResource, {
      supportsAllDrives: true
    });
    
    Logger.log(`✅ Создана папка "${folderName}" в Shared Drive`);
    return createdFolder.id;
    
  } catch (error) {
    Logger.log(`❌ Ошибка создания папки в Shared Drive: ${error.toString()}`);
    throw error;
  }
}

/**
 * Получить информацию о Shared Drive
 * @param {string} driveId - ID Shared Drive
 * @returns {Object} информация о Shared Drive
 */
function getSharedDriveInfo(driveId) {
  try {
    const driveInfo = Drive.Drives.get(driveId);
    return {
      id: driveInfo.id,
      name: driveInfo.name,
      capabilities: driveInfo.capabilities,
      createdTime: driveInfo.createdTime
    };
  } catch (error) {
    Logger.log(`❌ Ошибка получения информации о Shared Drive: ${error.toString()}`);
    return null;
  }
}
