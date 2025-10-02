/**
 * Управление триггерами для автоматической обработки файлов
 */

/**
 * Создать триггер для мониторинга изменений в папке
 */
function createDriveTrigger() {
  try {
    // Удаляем существующие триггеры
    deleteExistingTriggers();
    
    // Создаем новый временный триггер (более надежный)
    const trigger = ScriptApp.newTrigger('onDriveChange')
      .timeBased()
      .everyMinutes(5) // Проверяем каждые 5 минут
      .create();
    
    Logger.log('✅ Временный триггер создан с ID: ' + trigger.getUniqueId());
    Logger.log('ℹ️ Триггер будет вызывать onDriveChange() каждые 5 минут');
    Logger.log('ℹ️ Функция автоматически обработает папку при отсутствии конкретного события');
    
    return trigger;
    
  } catch (error) {
    Logger.log('❌ Ошибка создания триггера: ' + error.toString());
    throw error;
  }
}

/**
 * Создать триггер для конкретной папки (альтернативный способ)
 * Внимание: Этот метод может не работать в новых версиях Apps Script
 */
function createFolderTrigger() {
  try {
    const targetFolderId = getConfig('TARGET_FOLDER_ID');
    
    // Попытка создать триггер для конкретной папки
    // Это может не работать в новых версиях Apps Script
    const trigger = ScriptApp.newTrigger('onDriveChange')
      .for(DriveApp.getFolderById(targetFolderId))
      .onChange()
      .create();
    
    Logger.log('✅ Триггер для папки создан с ID: ' + trigger.getUniqueId());
    
    return trigger;
    
  } catch (error) {
    Logger.log('⚠️ Не удалось создать триггер для папки: ' + error.toString());
    Logger.log('🔄 Переключаемся на временные триггеры');
    
    // Создаем временный триггер как запасной вариант
    return createDriveTrigger();
  }
}

/**
 * Удалить все существующие триггеры
 */
function deleteExistingTriggers() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    
    for (const trigger of triggers) {
      if (trigger.getHandlerFunction() === 'onDriveChange') {
        ScriptApp.deleteTrigger(trigger);
        Logger.log('🗑️ Удален триггер с ID: ' + trigger.getUniqueId());
      }
    }
    
    Logger.log('✅ Все существующие триггеры удалены');
    
  } catch (error) {
    Logger.log('❌ Ошибка удаления триггеров: ' + error.toString());
  }
}

/**
 * Получить список всех триггеров
 */
function listTriggers() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    
    Logger.log('📋 Список триггеров:');
    for (const trigger of triggers) {
      Logger.log(`  - ID: ${trigger.getUniqueId()}`);
      Logger.log(`    Функция: ${trigger.getHandlerFunction()}`);
      Logger.log(`    Тип: ${trigger.getEventType()}`);
      
      // Получаем источник триггера безопасным способом
      try {
        let sourceInfo = 'Неизвестно';
        if (trigger.getEventType() === ScriptApp.EventType.CLOCK) {
          sourceInfo = 'По времени';
        } else if (trigger.getEventType() === ScriptApp.EventType.ON_CHANGE) {
          sourceInfo = 'При изменении';
        } else if (trigger.getEventType() === ScriptApp.EventType.ON_EDIT) {
          sourceInfo = 'При редактировании';
        } else if (trigger.getEventType() === ScriptApp.EventType.ON_FORM_SUBMIT) {
          sourceInfo = 'При отправке формы';
        } else if (trigger.getEventType() === ScriptApp.EventType.ON_OPEN) {
          sourceInfo = 'При открытии';
        }
        Logger.log(`    Источник: ${sourceInfo}`);
      } catch (sourceError) {
        Logger.log(`    Источник: Не удалось определить`);
      }
      
      Logger.log('---');
    }
    
    return triggers;
    
  } catch (error) {
    Logger.log('❌ Ошибка получения списка триггеров: ' + error.toString());
    return [];
  }
}

/**
 * Проверить статус триггеров
 */
function checkTriggerStatus() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    const driveTriggers = triggers.filter(t => t.getHandlerFunction() === 'onDriveChange');
    
    if (driveTriggers.length === 0) {
      Logger.log('⚠️ Триггеры не найдены');
      return false;
    }
    
    Logger.log(`✅ Найдено ${driveTriggers.length} активных триггеров`);
    
    for (const trigger of driveTriggers) {
      Logger.log(`  - Триггер ${trigger.getUniqueId()}: ${trigger.getEventType()}`);
    }
    
    return true;
    
  } catch (error) {
    Logger.log('❌ Ошибка проверки статуса триггеров: ' + error.toString());
    return false;
  }
}

/**
 * Настроить триггеры (главная функция настройки)
 */
function setupTriggers() {
  try {
    Logger.log('🔧 Настройка триггеров...');
    
    // Проверяем конфигурацию
    if (!validateConfig()) {
      throw new Error('Конфигурация некорректна');
    }
    
    // Удаляем старые триггеры
    deleteExistingTriggers();
    
    // Пытаемся создать триггер для папки
    let trigger;
    try {
      trigger = createFolderTrigger();
    } catch (error) {
      Logger.log('⚠️ Создание триггера для папки не удалось, используем временный триггер');
      trigger = createDriveTrigger();
    }
    
    // Проверяем результат
    if (checkTriggerStatus()) {
      Logger.log('🎉 Триггеры успешно настроены');
    } else {
      throw new Error('Не удалось создать триггеры');
    }
    
    return trigger;
    
  } catch (error) {
    Logger.log('❌ Ошибка настройки триггеров: ' + error.toString());
    throw error;
  }
}

/**
 * Отключить все триггеры
 */
function disableTriggers() {
  try {
    deleteExistingTriggers();
    Logger.log('✅ Все триггеры отключены');
    
  } catch (error) {
    Logger.log('❌ Ошибка отключения триггеров: ' + error.toString());
  }
}

/**
 * Ручная обработка файлов в папке с GenAI SDK
 */
function processFolderManually() {
  try {
    Logger.log('🔄 Ручная обработка файлов в папке с GenAI SDK...');
    
    const targetFolderId = getConfig('TARGET_FOLDER_ID');
    if (!targetFolderId) {
      Logger.log('❌ TARGET_FOLDER_ID не настроен');
      return;
    }
    
    let files = [];
    
    // Проверяем, является ли папка частью Shared Drive
    if (isSharedDriveFolder(targetFolderId)) {
      Logger.log('📁 Обрабатываем папку в Shared Drive');
      files = getAllFilesInFolderShared(targetFolderId);
    } else {
      Logger.log('📁 Обрабатываем обычную папку');
      const folder = DriveApp.getFolderById(targetFolderId);
      const fileIterator = folder.getFiles();
      
      while (fileIterator.hasNext()) {
        files.push(fileIterator.next());
      }
    }
    
    let processedCount = 0;
    let skippedCount = 0;
    
    Logger.log(`📊 Найдено файлов для обработки: ${files.length}`);
    
    for (const file of files) {
      try {
        // Проверяем, есть ли уже метки
        if (hasExistingLabels(file)) {
          Logger.log(`⏭️ Пропускаем файл ${file.getName()} - уже имеет метки`);
          skippedCount++;
          continue;
        }
        
        // Обрабатываем файл с GenAI SDK
        processFileWithGenAI(file);
        processedCount++;
        
        // Небольшая пауза между обработкой файлов
        Utilities.sleep(1000);
        
      } catch (error) {
        Logger.log(`❌ Ошибка обработки файла ${file.getName()}: ${error.toString()}`);
      }
    }
    
    Logger.log(`✅ Обработка завершена:`);
    Logger.log(`   - Обработано файлов: ${processedCount}`);
    Logger.log(`   - Пропущено файлов: ${skippedCount}`);
    Logger.log(`   - Всего файлов: ${files.length}`);
    
  } catch (error) {
    Logger.log('❌ Ошибка ручной обработки: ' + error.toString());
  }
}

/**
 * Мониторинг выполнения скрипта
 */
function monitorScriptExecution() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    const driveTriggers = triggers.filter(t => t.getHandlerFunction() === 'onDriveChange');
    
    Logger.log('📊 Статистика выполнения:');
    Logger.log(`  - Активных триггеров: ${driveTriggers.length}`);
    Logger.log(`  - Время последней проверки: ${new Date()}`);
    
    // Детальная информация о триггерах
    if (driveTriggers.length > 0) {
      Logger.log('📋 Детали триггеров:');
      for (const trigger of driveTriggers) {
        try {
          Logger.log(`    - ID: ${trigger.getUniqueId()}`);
          Logger.log(`      Тип: ${trigger.getEventType()}`);
          Logger.log(`      Функция: ${trigger.getHandlerFunction()}`);
        } catch (triggerError) {
          Logger.log(`    - Ошибка получения деталей триггера: ${triggerError.toString()}`);
        }
      }
    } else {
      Logger.log('⚠️ Активных триггеров для обработки файлов не найдено');
      Logger.log('💡 Запустите setupTriggers() для создания триггеров');
    }
    
    // Здесь можно добавить дополнительную статистику
    // например, количество обработанных файлов за период
    
  } catch (error) {
    Logger.log('❌ Ошибка мониторинга: ' + error.toString());
  }
}
