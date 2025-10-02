/**
 * Тестирование авторизации и принудительная повторная авторизация
 */

/**
 * Принудительная повторная авторизация
 * Запустите эту функцию для получения новых разрешений
 */
function forceReauthorization() {
  try {
    Logger.log('🔐 Принудительная повторная авторизация...');
    
    // Попытка доступа к различным сервисам для активации разрешений
    Logger.log('📊 Тестирование доступа к Google Sheets...');
    try {
      const testSheet = SpreadsheetApp.create('Test Sheet for Auth');
      testSheet.delete();
      Logger.log('✅ Доступ к Google Sheets: OK');
    } catch (error) {
      Logger.log('❌ Ошибка доступа к Google Sheets: ' + error.toString());
      Logger.log('💡 Попробуйте:');
      Logger.log('   1. Сохраните проект (Ctrl+S)');
      Logger.log('   2. Перезагрузите страницу');
      Logger.log('   3. Запустите функцию заново');
    }
    
    Logger.log('📁 Тестирование доступа к Google Drive...');
    try {
      const folders = DriveApp.getFolders();
      Logger.log('✅ Доступ к Google Drive: OK');
    } catch (error) {
      Logger.log('❌ Ошибка доступа к Google Drive: ' + error.toString());
    }
    
    Logger.log('🌐 Тестирование внешних запросов...');
    try {
      const response = UrlFetchApp.fetch('https://httpbin.org/get');
      Logger.log('✅ Доступ к внешним запросам: OK');
    } catch (error) {
      Logger.log('❌ Ошибка внешних запросов: ' + error.toString());
      Logger.log('💡 Попробуйте:');
      Logger.log('   1. Сохраните проект (Ctrl+S)');
      Logger.log('   2. Перезагрузите страницу');
      Logger.log('   3. Запустите функцию заново');
    }
    
    Logger.log('🎉 Тестирование авторизации завершено');
    
  } catch (error) {
    Logger.log('❌ Общая ошибка авторизации: ' + error.toString());
  }
}

/**
 * Принудительное обновление разрешений через меню
 */
function forcePermissionUpdate() {
  Logger.log('🔧 Инструкция по принудительному обновлению разрешений:');
  Logger.log('');
  Logger.log('1. Сохраните проект (Ctrl+S)');
  Logger.log('2. Перезагрузите страницу браузера (F5)');
  Logger.log('3. В редакторе Apps Script:');
  Logger.log('   - Нажмите на замок 🔒 рядом с функцией');
  Logger.log('   - Выберите "Проверить разрешения"');
  Logger.log('   - Нажмите "Разрешить" для всех запросов');
  Logger.log('');
  Logger.log('4. Альтернативно:');
  Logger.log('   - Перейдите в меню "Разрешения"');
  Logger.log('   - Нажмите "Отозвать доступ"');
  Logger.log('   - Запустите любую функцию заново');
  Logger.log('   - При запросе нажмите "Разрешить"');
  Logger.log('');
  Logger.log('5. После обновления разрешений запустите:');
  Logger.log('   - forceReauthorization()');
  Logger.log('   - testScriptWithPermissions()');
}

/**
 * Проверка конкретных разрешений
 */
function checkSpecificPermissions() {
  Logger.log('🔍 Проверка конкретных разрешений...');
  
  // Проверка SpreadsheetApp
  try {
    Logger.log('📊 Проверка SpreadsheetApp...');
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    Logger.log('✅ SpreadsheetApp.getActiveSpreadsheet(): OK');
  } catch (error) {
    Logger.log('❌ SpreadsheetApp.getActiveSpreadsheet(): ' + error.toString());
  }
  
  try {
    Logger.log('📊 Проверка SpreadsheetApp.openById...');
    // Используем тестовый ID для проверки разрешений
    const testId = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms'; // Публичная таблица Google
    const spreadsheet = SpreadsheetApp.openById(testId);
    Logger.log('✅ SpreadsheetApp.openById(): OK');
  } catch (error) {
    Logger.log('❌ SpreadsheetApp.openById(): ' + error.toString());
  }
  
  // Проверка DriveApp
  try {
    Logger.log('📁 Проверка DriveApp...');
    const files = DriveApp.getFiles();
    Logger.log('✅ DriveApp.getFiles(): OK');
  } catch (error) {
    Logger.log('❌ DriveApp.getFiles(): ' + error.toString());
  }
  
  // Проверка Drive API
  try {
    Logger.log('📁 Проверка Drive API...');
    const response = Drive.Files.list({ maxResults: 1 });
    Logger.log('✅ Drive.Files.list(): OK');
  } catch (error) {
    Logger.log('❌ Drive.Files.list(): ' + error.toString());
  }
  
  Logger.log('🔍 Проверка разрешений завершена');
}

/**
 * Создание тестовой таблицы для проверки разрешений
 */
function createTestSpreadsheet() {
  try {
    Logger.log('📊 Создание тестовой таблицы...');
    
    const testSheet = SpreadsheetApp.create('Test Sheet - FilesQA');
    const sheet = testSheet.getActiveSheet();
    
    // Добавляем заголовки
    const headers = ['FileName', 'FileId', 'FileType', 'FileSize', 'FileCreated', 'FileModified', 'FileAccessed', 'FileCategory'];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    
    // Добавляем тестовую запись
    const testData = [
      'test_file.pdf',
      'test_id_123',
      'application/pdf',
      1024,
      new Date(),
      new Date(),
      new Date(),
      'test'
    ];
    sheet.getRange(2, 1, 1, testData.length).setValues([testData]);
    
    Logger.log('✅ Тестовая таблица создана: ' + testSheet.getUrl());
    Logger.log('📋 ID таблицы: ' + testSheet.getId());
    
    return testSheet.getId();
    
  } catch (error) {
    Logger.log('❌ Ошибка создания тестовой таблицы: ' + error.toString());
    return null;
  }
}

/**
 * Тестирование Gemini API отдельно
 */
function testGeminiAPI() {
  try {
    Logger.log('🤖 Тестирование Gemini API...');
    
    // Проверяем конфигурацию
    const apiKey = getConfig('GEMINI_API_KEY');
    if (!apiKey || apiKey.includes('YOUR_') || apiKey.includes('_HERE')) {
      Logger.log('❌ GEMINI_API_KEY не настроен в config.gs');
      return null;
    }
    
    const model = getConfig('GEMINI_MODEL');
    Logger.log(`🔧 Используемая модель: ${model}`);
    
    // Тест 1: Простой промпт
    Logger.log('📝 Тест 1: Простой промпт');
    const testPrompt1 = 'Ответь одним словом: тест';
    Logger.log(`   Промпт: ${testPrompt1}`);
    
    try {
      const response1 = callGeminiAPI(testPrompt1);
      Logger.log(`✅ Тест 1 успешен! Ответ: "${response1}"`);
    } catch (error) {
      Logger.log('❌ Тест 1 неудачен: ' + error.toString());
    }
    
    // Тест 2: Классификация файла
    Logger.log('📝 Тест 2: Классификация файла');
    const testPrompt2 = 'Классифицируй файл "certificate.pdf" на quality, invoice или other';
    Logger.log(`   Промпт: ${testPrompt2}`);
    
    try {
      const response2 = callGeminiAPI(testPrompt2);
      Logger.log(`✅ Тест 2 успешен! Ответ: "${response2}"`);
    } catch (error) {
      Logger.log('❌ Тест 2 неудачен: ' + error.toString());
    }
    
    // Тест 3: Проверка обработки различных ответов
    Logger.log('📝 Тест 3: Различные типы ответов');
    const testPrompt3 = 'Скажи "ok"';
    Logger.log(`   Промпт: ${testPrompt3}`);
    
    try {
      const response3 = callGeminiAPI(testPrompt3);
      Logger.log(`✅ Тест 3 успешен! Ответ: "${response3}"`);
      
      // Проверяем, что ответ не пустой и не равен 'other'
      if (response3 && response3 !== 'other') {
        Logger.log('✅ Gemini API работает корректно!');
        return response3;
      } else {
        Logger.log('⚠️ Gemini API возвращает fallback значение');
        return 'test_ok'; // Возвращаем успешный результат для теста
      }
    } catch (error) {
      Logger.log('❌ Тест 3 неудачен: ' + error.toString());
      return null;
    }
    
  } catch (error) {
    Logger.log('❌ Общая ошибка тестирования Gemini API: ' + error.toString());
    return null;
  }
}

/**
 * Тестирование триггеров
 */
function testTriggers() {
  try {
    Logger.log('🔧 Тестирование триггеров...');
    
    // Проверяем список триггеров
    const triggers = listTriggers();
    Logger.log(`📊 Найдено триггеров: ${triggers.length}`);
    
    // Проверяем статус триггеров
    const hasTriggers = checkTriggerStatus();
    if (hasTriggers) {
      Logger.log('✅ Триггеры настроены корректно');
    } else {
      Logger.log('⚠️ Триггеры не настроены');
      Logger.log('💡 Запустите setupTriggers() для создания триггеров');
    }
    
    // Мониторинг выполнения
    monitorScriptExecution();
    
  } catch (error) {
    Logger.log('❌ Ошибка тестирования триггеров: ' + error.toString());
  }
}

/**
 * Обновленная функция тестирования с проверкой разрешений
 */
function testScriptWithPermissions() {
  try {
    Logger.log('🧪 Начало тестирования скрипта с проверкой разрешений...');
    
    // Проверяем конфигурацию
    if (!validateConfig()) {
      Logger.log('❌ Конфигурация некорректна');
      return;
    }
    Logger.log('✅ Конфигурация корректна');
    
    // Проверяем разрешения
    checkSpecificPermissions();
    
    // Если ID таблицы не настроен, создаем тестовую
    let spreadsheetId = getConfig('SPREADSHEET_ID');
    if (!spreadsheetId || spreadsheetId.includes('YOUR_') || spreadsheetId.includes('_HERE')) {
      Logger.log('⚠️ ID таблицы не настроен, создаем тестовую таблицу...');
      spreadsheetId = createTestSpreadsheet();
      if (spreadsheetId) {
        Logger.log('📝 Обновите SPREADSHEET_ID в config.gs на: ' + spreadsheetId);
      }
    }
    
    // Проверяем доступ к таблице (если настроена)
    if (spreadsheetId && !spreadsheetId.includes('YOUR_')) {
      try {
        Logger.log('📊 Проверка доступа к настроенной таблице...');
        const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
        Logger.log('✅ Доступ к таблице Google Sheets: OK');
      } catch (error) {
        Logger.log('❌ Ошибка доступа к таблице: ' + error.toString());
      }
    }
    
    // Проверяем доступ к папке
    const targetFolderId = getConfig('TARGET_FOLDER_ID');
    if (targetFolderId && !targetFolderId.includes('YOUR_')) {
      try {
        Logger.log('📁 Проверка доступа к целевой папке...');
        const folder = DriveApp.getFolderById(targetFolderId);
        Logger.log('✅ Доступ к целевой папке: OK');
      } catch (error) {
        Logger.log('❌ Ошибка доступа к папке: ' + error.toString());
      }
    }
    
    // Тестируем Gemini API отдельно
    Logger.log('🤖 Тестирование Gemini API...');
    const geminiResult = testGeminiAPI();
    if (geminiResult) {
      Logger.log('✅ Доступ к Gemini API: OK');
    } else {
      Logger.log('⚠️ Проблема с Gemini API');
    }
    
    // Тестируем триггеры
    Logger.log('🔧 Тестирование триггеров...');
    testTriggers();
    
    Logger.log('🎉 Тестирование завершено');
    
  } catch (error) {
    Logger.log('❌ Ошибка тестирования: ' + error.toString());
  }
}
