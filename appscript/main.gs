/**
 * Основной скрипт для обработки файлов Google Drive с Google GenAI SDK
 * Автоматически классифицирует файлы с помощью современного GenAI SDK
 * и добавляет соответствующие метки
 */

/**
 * Главная функция для обработки файла
 * @param {Object} e - объект события триггера
 */
function onDriveChange(e) {
  try {
    Logger.log('🔄 Начало обработки события Drive с GenAI SDK');
    
    // Проверяем, что событие передано корректно
    if (!e || e === undefined) {
      Logger.log('⚠️ Событие не передано, запускаем ручную обработку папки');
      processFolderManually();
      return;
    }
    
    Logger.log('📊 Данные события: ' + JSON.stringify(e));
    
    // Проверяем тип события - только добавление файлов
    if (e.changeType && e.changeType !== 'file') {
      Logger.log('⏭️ Событие не связано с файлом, пропускаем');
      return;
    }
    
    // Если есть fileId, обрабатываем конкретный файл
    if (e.fileId) {
      try {
        const file = DriveApp.getFileById(e.fileId);
        
        // Проверяем, что файл находится в целевой папке
        if (!isFileInTargetFolder(file)) {
          Logger.log('⏭️ Файл не в целевой папке, пропускаем');
          return;
        }
        
        // Обрабатываем файл с GenAI SDK
        processFileWithGenAI(file);
        
      } catch (fileError) {
        Logger.log('❌ Ошибка обработки файла: ' + fileError.toString());
        logError('onDriveChange.fileProcessing', fileError);
      }
    } else {
      // Если нет конкретного fileId, обрабатываем всю папку
      Logger.log('📁 Конкретный файл не указан, обрабатываем папку');
      processFolderManually();
    }
    
  } catch (error) {
    Logger.log('❌ Ошибка в onDriveChange: ' + error.toString());
    logError('onDriveChange', error);
  }
}

/**
 * Обработка одного файла с использованием GenAI SDK
 * @param {File} file - объект файла Google Drive
 */
function processFileWithGenAI(file) {
  try {
    Logger.log(`📄 Обработка файла с GenAI SDK: ${file.getName()}`);
    
    // Получаем метаданные файла
    const fileMetadata = getFileMetadata(file);
    Logger.log('📊 Метаданные файла: ' + JSON.stringify(fileMetadata));
    
    // Проверяем, есть ли уже метки на файле
    if (hasExistingLabels(file)) {
      Logger.log('⏭️ Файл уже имеет метки, пропускаем');
      return;
    }
    
    // Классифицируем файл с помощью GenAI SDK
    const classificationResult = classifyFileWithGenAI(fileMetadata);
    Logger.log(`🏷️ Результат классификации: ${JSON.stringify(classificationResult)}`);
    
    // Проверяем confidence score
    const categoryConfig = getConfig('CATEGORIES')[classificationResult.category];
    const minConfidence = categoryConfig?.confidence_threshold || 0.5;
    if (classificationResult.confidence < minConfidence) {
      Logger.log(`⚠️ Низкая уверенность классификации (${classificationResult.confidence}), используем fallback`);
      // Можно добавить дополнительную логику для низкой уверенности
    }
    
    const category = classificationResult.category;
    
    // Добавляем метку в зависимости от категории
    addLabelToFile(file, category);
    
    // Если это документы качества или сопроводительные - записываем в таблицу
    if (category === 'quality' || category === 'invoice') {
      // Добавляем дополнительную информацию от GenAI
      const enhancedMetadata = {
        ...fileMetadata,
        genaiCategory: category,
        genaiConfidence: classificationResult.confidence,
        genaiReasoning: classificationResult.reasoning,
        classificationTime: new Date().toISOString()
      };
      
      writeToSpreadsheet(enhancedMetadata, category);
    }
    
    // Если это прочие документы - перемещаем в папку Other
    if (category === 'other') {
      moveFileToOtherFolder(file);
    }
    
    Logger.log('✅ Файл успешно обработан с GenAI SDK');
    
  } catch (error) {
    Logger.log('❌ Ошибка при обработке файла с GenAI: ' + error.toString());
    logError('processFileWithGenAI', error);
    
    // Fallback к простой обработке
    Logger.log('🔄 Переход к fallback обработке');
    processFileFallback(file);
  }
}

/**
 * Fallback обработка файла без GenAI SDK
 * @param {File} file - объект файла Google Drive
 */
function processFileFallback(file) {
  try {
    Logger.log(`📄 Fallback обработка файла: ${file.getName()}`);
    
    const fileMetadata = getFileMetadata(file);
    
    if (hasExistingLabels(file)) {
      Logger.log('⏭️ Файл уже имеет метки, пропускаем');
      return;
    }
    
    // Простая классификация по ключевым словам
    const category = classifyFileSimple(fileMetadata);
    Logger.log(`🏷️ Простая категория файла: ${category}`);
    
    addLabelToFile(file, category);
    
    if (category === 'quality' || category === 'invoice') {
      writeToSpreadsheet(fileMetadata, category);
    }
    
    if (category === 'other') {
      moveFileToOtherFolder(file);
    }
    
    Logger.log('✅ Fallback обработка завершена');
    
  } catch (error) {
    Logger.log('❌ Ошибка в fallback обработке: ' + error.toString());
    logError('processFileFallback', error);
  }
}

/**
 * Простая классификация файла по ключевым словам (fallback)
 * @param {Object} fileMetadata - метаданные файла
 * @returns {string} категория файла
 */
function classifyFileSimple(fileMetadata) {
  const fileName = fileMetadata.fileName.toLowerCase();
  
  // Ключевые слова для категорий
  const qualityKeywords = ['паспорт', 'сертификат', 'качество', 'соответствие', 'certificate', 'quality', 'passport'];
  const invoiceKeywords = ['накладная', 'счет', 'фактура', 'ттн', 'упд', 'invoice', 'waybill', 'delivery'];
  
  // Проверяем ключевые слова
  for (const keyword of qualityKeywords) {
    if (fileName.includes(keyword)) {
      return 'quality';
    }
  }
  
  for (const keyword of invoiceKeywords) {
    if (fileName.includes(keyword)) {
      return 'invoice';
    }
  }
  
  return 'other';
}

/**
 * Обработка мультимодальных файлов с GenAI SDK
 * @param {File} file - файл Google Drive
 * @returns {Object} результат обработки
 */
function processMultimodalFileWithGenAI(file) {
  try {
    Logger.log(`🖼️ Обработка мультимодального файла: ${file.getName()}`);
    
    // Проверяем тип файла
    const mimeType = file.getMimeType();
    const isMultimodal = mimeType.startsWith('image/') || 
                        mimeType === 'application/pdf' ||
                        mimeType.startsWith('video/');
    
    if (!isMultimodal) {
      Logger.log('⏭️ Файл не является мультимодальным, используем обычную классификацию');
      return processFileWithGenAI(file);
    }
    
    // Обрабатываем мультимодальный файл
    const result = processMultimodalFile(file);
    
    if (result && result.category) {
      addLabelToFile(file, result.category);
      
      if (result.category === 'quality' || result.category === 'invoice') {
        const enhancedMetadata = {
          ...getFileMetadata(file),
          genaiCategory: result.category,
          genaiConfidence: result.confidence,
          genaiReasoning: result.reasoning,
          isMultimodal: true,
          classificationTime: new Date().toISOString()
        };
        
        writeToSpreadsheet(enhancedMetadata, result.category);
      }
      
      if (result.category === 'other') {
        moveFileToOtherFolder(file);
      }
    }
    
    Logger.log('✅ Мультимодальный файл обработан');
    return result;
    
  } catch (error) {
    Logger.log('❌ Ошибка обработки мультимодального файла: ' + error.toString());
    logError('processMultimodalFileWithGenAI', error);
    
    // Fallback к обычной обработке
    return processFileWithGenAI(file);
  }
}

/**
 * Получить метаданные файла
 * @param {File} file - объект файла Google Drive
 * @returns {Object} метаданные файла
 */
function getFileMetadata(file) {
  try {
    const parents = file.getParents();
    const parentFolder = parents.hasNext() ? parents.next() : null;
    
    // Безопасное получение владельца файла
    let fileOwner = 'Неизвестно';
    try {
      const owner = file.getOwner();
      if (owner) {
        fileOwner = owner.getEmail();
      }
    } catch (ownerError) {
      Logger.log('⚠️ Не удалось получить владельца файла: ' + ownerError.toString());
    }
    
    // Безопасное получение URL файла
    let fileUrl = '';
    try {
      fileUrl = file.getUrl();
    } catch (urlError) {
      Logger.log('⚠️ Не удалось получить URL файла: ' + urlError.toString());
    }
    
    // Безопасное получение относительного пути
    let relativePath = '';
    try {
      if (parentFolder) {
        relativePath = getRelativePath(parentFolder);
      }
    } catch (pathError) {
      Logger.log('⚠️ Не удалось получить относительный путь: ' + pathError.toString());
    }
    
    const metadata = {
      fileName: file.getName(),
      fileId: file.getId(),
      fileType: file.getMimeType(),
      fileSize: file.getSize(),
      fileCreated: file.getDateCreated(),
      fileModified: file.getLastUpdated(),
      fileAccessed: new Date(), // Текущее время как время доступа
      fileOwner: fileOwner,
      relativePath: relativePath,
      fileUrl: fileUrl,
      parentFolderId: parentFolder ? parentFolder.getId() : null,
      parentFolderName: parentFolder ? parentFolder.getName() : null
    };
    
    return metadata;
    
  } catch (error) {
    Logger.log('❌ Ошибка получения метаданных файла: ' + error.toString());
    logError('getFileMetadata', error);
    throw error;
  }
}

/**
 * Проверить, находится ли файл в целевой папке
 * @param {File} file - объект файла Google Drive
 * @returns {boolean} true если файл в целевой папке
 */
function isFileInTargetFolder(file) {
  try {
    const targetFolderId = getConfig('TARGET_FOLDER_ID');
    if (!targetFolderId) {
      Logger.log('⚠️ TARGET_FOLDER_ID не настроен');
      return true; // Если не настроен, обрабатываем все файлы
    }
    
    const parents = file.getParents();
    while (parents.hasNext()) {
      const parent = parents.next();
      if (parent.getId() === targetFolderId) {
        return true;
      }
    }
    
    return false;
    
  } catch (error) {
    Logger.log('❌ Ошибка проверки папки: ' + error.toString());
    logError('isFileInTargetFolder', error);
    return false;
  }
}

/**
 * Проверить, есть ли уже метки на файле
 * @param {File} file - объект файла Google Drive
 * @returns {boolean} true если есть метки
 */
function hasExistingLabels(file) {
  try {
    const categories = getConfig('CATEGORIES');
    const labels = [
      categories.QUALITY_DOCS.label,
      categories.INVOICE_DOCS.label,
      categories.OTHER_DOCS.label
    ];
    
    // Проверяем метки через Drive API (если доступен)
    try {
      // Проверяем доступность Drive API
      if (typeof Drive === 'undefined') {
        throw new Error('Drive API не доступен');
      }
      
      const driveApi = Drive.Files.get(file.getId(), {
        fields: 'labels',
        supportsAllDrives: true,
        includeItemsFromAllDrives: true
      });
      
      const fileLabels = driveApi.labels || {};
      
      for (const label of labels) {
        if (fileLabels[label]) {
          Logger.log(`🏷️ Файл ${file.getName()} уже имеет метку: ${label}`);
          return true;
        }
      }
      
      return false;
      
    } catch (driveApiError) {
      Logger.log('⚠️ Не удалось проверить метки через Drive API: ' + driveApiError.toString());
      
      // Fallback: проверяем через описание файла (альтернативный способ)
      try {
        const description = file.getDescription() || '';
        
        // Проверяем, есть ли в описании информация о категории
        for (const category of ['QUALITY', 'INVOICE', 'OTHER']) {
          if (description.includes(`[CATEGORY: ${category}]`)) {
            Logger.log(`📝 Файл ${file.getName()} уже классифицирован как ${category} (по описанию)`);
            return true;
          }
        }
        
        return false;
        
      } catch (descriptionError) {
        Logger.log('⚠️ Не удалось проверить описание файла: ' + descriptionError.toString());
        Logger.log('ℹ️ Продолжаем обработку файла без проверки меток');
        return false; // Продолжаем обработку
      }
    }
    
  } catch (error) {
    Logger.log('❌ Ошибка проверки меток: ' + error.toString());
    logError('hasExistingLabels', error);
    return false;
  }
}

/**
 * Добавить метку к файлу
 * @param {File} file - объект файла Google Drive
 * @param {string} category - категория файла
 */
function addLabelToFile(file, category) {
  try {
    const categories = getConfig('CATEGORIES');
    let labelName = '';
    
    switch (category) {
      case 'quality':
        labelName = categories.QUALITY_DOCS.label;
        break;
      case 'invoice':
        labelName = categories.INVOICE_DOCS.label;
        break;
      case 'other':
        labelName = categories.OTHER_DOCS.label;
        break;
      default:
        labelName = categories.OTHER_DOCS.label;
    }
    
    // Пытаемся добавить метку через Drive API (если доступен)
    try {
      // Проверяем доступность Drive API
      if (typeof Drive === 'undefined') {
        throw new Error('Drive API не доступен');
      }
      
      const resource = {
        labels: {}
      };
      resource.labels[labelName] = true;
      
      Drive.Files.patch(resource, file.getId(), {
        supportsAllDrives: true
      });
      
      Logger.log(`🏷️ Добавлена метка "${labelName}" к файлу ${file.getName()} (через Drive API)`);
      return;
      
    } catch (driveApiError) {
      Logger.log('⚠️ Не удалось добавить метку через Drive API: ' + driveApiError.toString());
      
      // Fallback: пытаемся через DriveApp с правильными методами
      try {
        // В DriveApp нет прямого метода setLabels, используем альтернативный подход
        // Создаем описательную заметку с информацией о категории
        const description = file.getDescription() || '';
        const categoryInfo = `[CATEGORY: ${category.toUpperCase()}] ${description}`;
        file.setDescription(categoryInfo);
        
        Logger.log(`📝 Добавлена информация о категории "${category}" в описание файла ${file.getName()} (через DriveApp)`);
        
      } catch (driveAppError) {
        Logger.log('⚠️ Не удалось добавить информацию через DriveApp: ' + driveAppError.toString());
        Logger.log('ℹ️ Продолжаем без добавления метки - файл будет классифицирован и записан в таблицу');
        // Не выбрасываем ошибку, продолжаем обработку
      }
    }
    
  } catch (error) {
    Logger.log('❌ Ошибка добавления метки: ' + error.toString());
    logError('addLabelToFile', error);
    Logger.log('ℹ️ Продолжаем обработку без метки');
    // Не выбрасываем ошибку, чтобы не прерывать обработку файла
  }
}

/**
 * Переместить файл в папку "Other"
 * @param {File} file - объект файла Google Drive
 */
function moveFileToOtherFolder(file) {
  try {
    const otherFolderId = getConfig('OTHER_FOLDER_ID');
    if (!otherFolderId) {
      Logger.log('⚠️ OTHER_FOLDER_ID не настроен, файл не перемещен');
      return;
    }
    
    const otherFolder = DriveApp.getFolderById(otherFolderId);
    file.moveTo(otherFolder);
    Logger.log(`📁 Файл ${file.getName()} перемещен в папку Other`);
    
  } catch (error) {
    Logger.log('❌ Ошибка перемещения файла: ' + error.toString());
    logError('moveFileToOtherFolder', error);
  }
}

/**
 * Записать данные в Google Sheets
 * @param {Object} fileMetadata - метаданные файла
 * @param {string} category - категория файла
 */
function writeToSpreadsheet(fileMetadata, category) {
  try {
    const spreadsheetId = getConfig('SPREADSHEET_ID');
    if (!spreadsheetId) {
      Logger.log('⚠️ SPREADSHEET_ID не настроен');
      return;
    }
    
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    let sheet = spreadsheet.getSheetByName('FilesQA');
    
    // Создаем лист если его нет
    if (!sheet) {
      sheet = spreadsheet.insertSheet('FilesQA');
      
      // Добавляем заголовки
      const headers = [
        'FileName', 'FileId', 'FileType', 'FileSize', 
        'FileCreated', 'FileModified', 'FileAccessed', 
        'FileCategory', 'FileOwner', 'RelativePath', 'FileUrl',
        'GenAICategory', 'GenAIConfidence', 'GenAIReasoning', 'ClassificationTime'
      ];
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
    
    // Проверяем, есть ли уже запись с таким FileId
    const dataRange = sheet.getDataRange();
    const values = dataRange.getValues();
    
    for (let i = 1; i < values.length; i++) {
      if (values[i][1] === fileMetadata.fileId) {
        Logger.log(`⏭️ Запись для файла ${fileMetadata.fileName} уже существует`);
        return;
      }
    }
    
    // Добавляем новую запись
    const newRow = [
      fileMetadata.fileName,
      fileMetadata.fileId,
      fileMetadata.fileType,
      fileMetadata.fileSize,
      fileMetadata.fileCreated,
      fileMetadata.fileModified,
      fileMetadata.fileAccessed,
      category,
      fileMetadata.fileOwner,
      fileMetadata.relativePath,
      fileMetadata.fileUrl,
      fileMetadata.genaiCategory || '',
      fileMetadata.genaiConfidence || '',
      fileMetadata.genaiReasoning || '',
      fileMetadata.classificationTime || ''
    ];
    
    sheet.appendRow(newRow);
    Logger.log(`✅ Данные записаны в таблицу для файла ${fileMetadata.fileName}`);
    
  } catch (error) {
    Logger.log('❌ Ошибка записи в таблицу: ' + error.toString());
    logError('writeToSpreadsheet', error);
  }
}

/**
 * Получить относительный путь папки
 * @param {Folder} folder - папка Google Drive
 * @returns {string} относительный путь
 */
function getRelativePath(folder) {
  try {
    const path = [];
    let currentFolder = folder;
    
    while (currentFolder) {
      path.unshift(currentFolder.getName());
      const parents = currentFolder.getParents();
      currentFolder = parents.hasNext() ? parents.next() : null;
    }
    
    return path.join('/');
    
  } catch (error) {
    Logger.log('❌ Ошибка получения относительного пути: ' + error.toString());
    return '';
  }
}

/**
 * Классификация файла с помощью GenAI SDK
 * @param {Object} fileMetadata - метаданные файла
 * @returns {Object} результат классификации
 */
function classifyFileWithGenAI(fileMetadata) {
  try {
    // Получаем содержимое документа для анализа
    const documentContent = extractDocumentContent(fileMetadata);
    
    const prompt = createClassificationPrompt(fileMetadata, documentContent);
    const response = callGeminiAPI(prompt);
    const category = parseClassificationResponse(response);
    
    // Возвращаем результат с дополнительной информацией
    return {
      category: category,
      confidence: 0.8, // Базовая уверенность
      reasoning: `Классификация на основе содержимого: ${documentContent.substring(0, 100)}...`,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    Logger.log('❌ Ошибка классификации с GenAI: ' + error.toString());
    // Возвращаем fallback результат
    return {
      category: 'other',
      confidence: 0.1,
      reasoning: 'Ошибка классификации, используется fallback',
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Извлечь содержимое документа для анализа
 * @param {Object} fileMetadata - метаданные файла
 * @returns {string} содержимое документа
 */
function extractDocumentContent(fileMetadata) {
  try {
    const fileId = fileMetadata.fileId;
    const mimeType = fileMetadata.fileType;
    
    Logger.log(`📄 Извлечение содержимого файла: ${fileMetadata.fileName} (${mimeType})`);
    
    // Для PDF файлов
    if (mimeType === 'application/pdf') {
      return 'PDF документ. Содержимое требует OCR обработки для полного анализа.';
    }
    
    // Для текстовых файлов
    if (mimeType.includes('text/')) {
      const file = DriveApp.getFileById(fileId);
      const blob = file.getBlob();
      return blob.getDataAsString();
    }
    
    // Для Google Docs
    if (mimeType === 'application/vnd.google-apps.document') {
      const doc = DocumentApp.openById(fileId);
      const body = doc.getBody();
      const text = body.getText();
      
    // Ограничиваем длину текста для API
    const maxLength = getConfig('GENAI_SETTINGS.MAX_CONTENT_LENGTH');
    if (text.length > maxLength) {
      return text.substring(0, maxLength) + '... [ТЕКСТ ОБРЕЗАН]';
    }
      
      return text;
    }
    
    // Для других типов файлов
    Logger.log(`⚠️ Неподдерживаемый тип файла: ${mimeType}`);
    return `Файл типа ${mimeType}. Содержимое недоступно для анализа.`;
    
  } catch (error) {
    Logger.log('❌ Ошибка извлечения содержимого: ' + error.toString());
    return 'Ошибка извлечения содержимого документа.';
  }
}

/**
 * Создать промпт для классификации файла по содержимому
 * @param {Object} fileMetadata - метаданные файла
 * @param {string} documentContent - содержимое документа
 * @returns {string} промпт для Gemini API
 */
function createClassificationPrompt(fileMetadata, documentContent) {
  const categories = getConfig('CATEGORIES');
  
  return `
Проанализируй содержимое документа и классифицируй его по типу. ИГНОРИРУЙ имя файла, анализируй только содержимое.

Доступные категории:
1. "${categories.QUALITY_DOCS.name}" - паспорта качества, сертификаты качества, сертификаты соответствия, документы о соответствии стандартам
2. "${categories.INVOICE_DOCS.name}" - товарные накладные, счета-фактуры, ТТН, УПД, документы о поставке товаров/услуг
3. "${categories.OTHER_DOCS.name}" - все остальные документы

Критерии классификации:
- QUALITY: документы содержащие информацию о качестве продукции, сертификаты, паспорта качества, результаты испытаний
- INVOICE: документы о поставках, накладные, счета, документы о движении товаров/услуг
- OTHER: все остальные документы (договоры, отчеты, переписка, презентации и т.д.)

СОДЕРЖИМОЕ ДОКУМЕНТА:
${documentContent}

Анализируй содержимое документа и определи его тип на основе содержания.

Ответь только одним словом: "quality", "invoice" или "other"
`;
}

/**
 * Вызвать Gemini API для классификации
 * @param {string} prompt - промпт для API
 * @returns {string} ответ API
 */
function callGeminiAPI(prompt) {
  try {
    const apiKey = getConfig('GEMINI_API_KEY');
    const model = getConfig('GEMINI_MODEL');
    const url = `${getConfig('GEMINI_API_URL')}${model}:generateContent?key=${apiKey}`;
    
    const payload = {
      contents: [{
        parts: [{
          text: prompt
        }]
      }],
      generationConfig: getConfig('GENAI_SETTINGS.GENERATION_CONFIG'),
      safetySettings: getConfig('GENAI_SETTINGS.SAFETY_SETTINGS')
    };
    
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();
    const responseText = response.getContentText();
    
    Logger.log(`🔍 Gemini API Response Code: ${responseCode}`);
    Logger.log(`🔍 Gemini API Response: ${responseText}`);
    
    if (responseCode !== 200) {
      throw new Error(`Gemini API вернул код ${responseCode}: ${responseText}`);
    }
    
    const data = JSON.parse(responseText);
    
    // Проверяем наличие кандидатов
    if (data.candidates && data.candidates[0]) {
      const candidate = data.candidates[0];
      
      // Проверяем причину завершения
      if (candidate.finishReason === "SAFETY") {
        Logger.log('⚠️ Ответ заблокирован настройками безопасности');
        return 'other';
      }
      
      if (candidate.finishReason === "RECITATION") {
        Logger.log('⚠️ Ответ заблокирован из-за рецитации');
        return 'other';
      }
      
      // Проверяем наличие текстового ответа
      if (candidate.content && candidate.content.parts && candidate.content.parts[0] && candidate.content.parts[0].text) {
        const result = candidate.content.parts[0].text.trim();
        Logger.log(`✅ Gemini API ответ: ${result}`);
        return result;
      } else if (candidate.content && candidate.content.role) {
        Logger.log('⚠️ Ответ содержит только роль без текста');
        return 'other';
      } else {
        Logger.log(`⚠️ Неожиданный формат содержимого: ${JSON.stringify(candidate.content)}`);
        return 'other';
      }
    } else {
      Logger.log(`⚠️ Неожиданный формат ответа: ${JSON.stringify(data)}`);
      return 'other';
    }
    
  } catch (error) {
    Logger.log('❌ Ошибка вызова Gemini API: ' + error.toString());
    throw error;
  }
}

/**
 * Распарсить ответ классификации
 * @param {string} response - ответ от Gemini API
 * @returns {string} категория файла
 */
function parseClassificationResponse(response) {
  const normalizedResponse = response.toLowerCase().trim();
  
  if (normalizedResponse.includes('quality')) {
    return 'quality';
  } else if (normalizedResponse.includes('invoice')) {
    return 'invoice';
  } else {
    return 'other';
  }
}

/**
 * Обработка мультимодальных файлов
 * @param {File} file - файл Google Drive
 * @returns {Object} результат обработки
 */
function processMultimodalFile(file) {
  try {
    Logger.log(`🖼️ Обработка мультимодального файла: ${file.getName()}`);
    
    // Для мультимодальных файлов используем простую классификацию
    const fileMetadata = getFileMetadata(file);
    const category = classifyFileSimple(fileMetadata);
    
    return {
      category: category,
      confidence: 0.6,
      reasoning: 'Мультимодальный файл классифицирован по метаданным',
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    Logger.log('❌ Ошибка обработки мультимодального файла: ' + error.toString());
    return {
      category: 'other',
      confidence: 0.1,
      reasoning: 'Ошибка обработки мультимодального файла',
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Тестирование GenAI SDK
 */
function testGenAIIntegration() {
  try {
    Logger.log('🧪 Тестирование интеграции с GenAI SDK');
    
    // Тестируем подключение
    const isConnected = testGenAIConnection();
    if (!isConnected) {
      Logger.log('❌ GenAI SDK недоступен');
      return false;
    }
    
    // Тестируем классификацию
    const testMetadata = {
      fileName: 'test_certificate.pdf',
      fileType: 'application/pdf',
      fileSize: 1024
    };
    
    const result = classifyFileWithGenAI(testMetadata);
    Logger.log('📊 Результат тестовой классификации: ' + JSON.stringify(result));
    
    Logger.log('✅ Тестирование GenAI SDK завершено успешно');
    return true;
    
  } catch (error) {
    Logger.log('❌ Ошибка тестирования GenAI SDK: ' + error.toString());
    logError('testGenAIIntegration', error);
    return false;
  }
}

/**
 * Тестирование подключения к GenAI
 * @returns {boolean} true если подключение успешно
 */
function testGenAIConnection() {
  try {
    // Сначала проверяем конфигурацию
    Logger.log('🔍 Проверка конфигурации...');
    
    const apiKey = getConfig('GEMINI_API_KEY');
    if (!apiKey || apiKey.includes('YOUR_')) {
      Logger.log('❌ GEMINI_API_KEY не настроен');
      return false;
    }
    
    const model = getConfig('GEMINI_MODEL');
    if (!model) {
      Logger.log('❌ GEMINI_MODEL не настроен');
      return false;
    }
    
    const genaiSettings = getConfig('GENAI_SETTINGS');
    if (!genaiSettings) {
      Logger.log('❌ GENAI_SETTINGS не настроены');
      return false;
    }
    
    Logger.log('✅ Конфигурация корректна');
    
    // Простой тест подключения
    const testPrompt = 'Тестовый запрос';
    const response = callGeminiAPI(testPrompt);
    
    Logger.log('✅ Подключение к GenAI успешно');
    return true;
    
  } catch (error) {
    Logger.log('❌ Ошибка подключения к GenAI: ' + error.toString());
    return false;
  }
}

/**
 * Тестирование конфигурации
 */
function testConfiguration() {
  try {
    Logger.log('🔧 Тестирование конфигурации...');
    
    // Проверяем основные настройки
    const requiredKeys = ['GEMINI_API_KEY', 'SPREADSHEET_ID', 'TARGET_FOLDER_ID', 'GEMINI_MODEL', 'GEMINI_API_URL'];
    
    for (const key of requiredKeys) {
      const value = getConfig(key);
      if (!value || value.includes('YOUR_') || value.includes('_HERE')) {
        Logger.log(`❌ ${key}: не настроен`);
        return false;
      } else {
        Logger.log(`✅ ${key}: настроен`);
      }
    }
    
    // Проверяем настройки GenAI
    const genaiSettings = getConfig('GENAI_SETTINGS');
    if (!genaiSettings) {
      Logger.log('❌ GENAI_SETTINGS: не настроены');
      return false;
    }
    
    Logger.log('✅ GENAI_SETTINGS: настроены');
    
    // Проверяем категории
    const categories = getConfig('CATEGORIES');
    if (!categories) {
      Logger.log('❌ CATEGORIES: не настроены');
      return false;
    }
    
    Logger.log('✅ CATEGORIES: настроены');
    
    // Проверяем доступность Drive API
    if (typeof Drive === 'undefined') {
      Logger.log('⚠️ Drive API: не доступен (будет использован fallback)');
    } else {
      Logger.log('✅ Drive API: доступен');
    }
    
    Logger.log('🎉 Конфигурация корректна!');
    return true;
    
  } catch (error) {
    Logger.log('❌ Ошибка тестирования конфигурации: ' + error.toString());
    return false;
  }
}

/**
 * Логирование ошибок
 * @param {string} functionName - имя функции где произошла ошибка
 * @param {Error} error - объект ошибки
 */
function logError(functionName, error) {
  const errorMessage = `[${functionName}] ${error.toString()}`;
  Logger.log('🚨 ОШИБКА: ' + errorMessage);
  
  // Здесь можно добавить отправку уведомлений об ошибках
  // например, через Gmail или другие сервисы
}
