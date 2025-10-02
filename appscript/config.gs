/**
 * Конфигурация для скрипта обработки файлов Google Drive
 */

const CONFIG = {
  // API ключ для Gemini (замените на ваш)
  GEMINI_API_KEY: 'YOUR_GEMINI_API_KEY_HERE',
  
  // ID таблицы Google Sheets "FilesQA" (замените на ваш)
  SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID_HERE',
  
  // ID папки для мониторинга (замените на ваш)
  TARGET_FOLDER_ID: 'YOUR_TARGET_FOLDER_ID_HERE',
  
  // ID папки "Other" для перемещения файлов категории 3
  OTHER_FOLDER_ID: 'YOUR_OTHER_FOLDER_ID_HERE',
  
  // Настройки Gemini API (GenAI SDK)
  GEMINI_MODEL: 'gemini-1.5-flash',
  GEMINI_API_URL: 'https://generativelanguage.googleapis.com/v1beta/models/',
  
  // Настройки классификации для GenAI SDK
  CATEGORIES: {
    QUALITY_DOCS: {
      name: 'Документы качества',
      label: 'Certificates',
      keywords: ['паспорт качества', 'сертификат качества', 'сертификат соответствия', 'certificate', 'quality passport', 'conformity certificate'],
      confidence_threshold: 0.7
    },
    INVOICE_DOCS: {
      name: 'Сопроводительные документы', 
      label: 'Invoices',
      keywords: ['товарная накладная', 'счет-фактура', 'ттн', 'упд', 'invoice', 'waybill', 'delivery note', 'bill of lading'],
      confidence_threshold: 0.7
    },
    OTHER_DOCS: {
      name: 'Прочие документы',
      label: 'Other',
      keywords: [],
      confidence_threshold: 0.5
    }
  },
  
  // Настройки GenAI SDK
  GENAI_SETTINGS: {
    // Максимальная длина текста для анализа
    MAX_CONTENT_LENGTH: 8000,
    
    // Настройки генерации
    GENERATION_CONFIG: {
      temperature: 0.1,
      maxOutputTokens: 50,
      topP: 0.8,
      topK: 40
    },
    
    // Настройки безопасности
    SAFETY_SETTINGS: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE"
      },
      {
        category: "HARM_CATEGORY_HATE_SPEECH", 
        threshold: "BLOCK_MEDIUM_AND_ABOVE"
      },
      {
        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE"
      },
      {
        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE"
      }
    ]
  },
  
  // Настройки логирования
  LOG_LEVEL: 'INFO', // DEBUG, INFO, WARN, ERROR
  
  // Максимальное количество попыток для API запросов
  MAX_RETRIES: 3,
  
  // Таймаут для API запросов (мс)
  API_TIMEOUT: 30000,
  
  // Настройки мультимодальной обработки
  MULTIMODAL_SETTINGS: {
    enabled: true,
    supportedTypes: ['image/', 'application/pdf', 'video/'],
    fallbackToSimple: true
  }
};

/**
 * Получить значение конфигурации
 * @param {string} key - ключ конфигурации (поддерживает вложенные ключи через точку)
 * @returns {*} значение конфигурации
 */
function getConfig(key) {
  // Поддержка вложенных ключей через точку (например, 'GENAI_SETTINGS.GENERATION_CONFIG')
  if (key.includes('.')) {
    const keys = key.split('.');
    let value = CONFIG;
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        Logger.log(`⚠️ Ключ конфигурации не найден: ${key}`);
        return undefined;
      }
    }
    
    return value;
  }
  
  // Обычный ключ
  return CONFIG[key];
}

/**
 * Проверить корректность конфигурации
 * @returns {boolean} true если конфигурация корректна
 */
function validateConfig() {
  const requiredKeys = ['GEMINI_API_KEY', 'SPREADSHEET_ID', 'TARGET_FOLDER_ID'];
  
  for (const key of requiredKeys) {
    if (!CONFIG[key] || CONFIG[key].includes('YOUR_') || CONFIG[key].includes('_HERE')) {
      Logger.log(`❌ Ошибка конфигурации: ${key} не настроен`);
      return false;
    }
  }
  
  Logger.log('✅ Конфигурация корректна');
  return true;
}
