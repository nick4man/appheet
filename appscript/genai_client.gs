/**
 * Google GenAI SDK Client Module
 * Обеспечивает интеграцию с современным Google GenAI SDK
 * для классификации файлов и работы с мультимодальным контентом
 */

/**
 * Конфигурация Google GenAI SDK
 */
const GENAI_CONFIG = {
  // Модели для разных задач
  MODELS: {
    CLASSIFICATION: 'gemini-2.0-flash-001',
    EMBEDDINGS: 'text-embedding-004',
    MULTIMODAL: 'gemini-2.0-flash-001',
    FUNCTION_CALLING: 'gemini-2.0-flash-001'
  },
  
  // Настройки генерации для классификации
  CLASSIFICATION_CONFIG: {
    temperature: 0.1,
    maxOutputTokens: 50,
    topP: 0.8,
    topK: 40
  },
  
  // Настройки генерации для общего использования
  GENERAL_CONFIG: {
    temperature: 0.7,
    maxOutputTokens: 1000,
    topP: 0.9,
    topK: 40
  },
  
  // Safety Settings
  SAFETY_SETTINGS: [
    {
      category: 'HARM_CATEGORY_HARASSMENT',
      threshold: 'BLOCK_MEDIUM_AND_ABOVE'
    },
    {
      category: 'HARM_CATEGORY_HATE_SPEECH',
      threshold: 'BLOCK_MEDIUM_AND_ABOVE'
    },
    {
      category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
      threshold: 'BLOCK_MEDIUM_AND_ABOVE'
    },
    {
      category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
      threshold: 'BLOCK_MEDIUM_AND_ABOVE'
    }
  ],
  
  // Rate limiting
  RATE_LIMITS: {
    requestsPerMinute: 60,
    tokensPerMinute: 32000,
    maxRetries: 3,
    retryDelay: 1000
  }
};

/**
 * Инициализация Google GenAI клиента
 * @returns {Object} GenAI клиент
 */
function initializeGenAIClient() {
  try {
    Logger.log('🔧 Инициализация Google GenAI клиента');
    
    // Проверяем наличие API ключа
    const apiKey = getConfig('GEMINI_API_KEY');
    if (!apiKey || apiKey.includes('YOUR_')) {
      throw new Error('GEMINI_API_KEY не настроен в конфигурации');
    }
    
    // Инициализация с API ключом
    const ai = new GoogleGenAI({
      apiKey: apiKey
    });
    
    Logger.log('✅ Google GenAI клиент успешно инициализирован');
    return ai;
    
  } catch (error) {
    Logger.log('❌ Ошибка инициализации GenAI клиента: ' + error.toString());
    logError('initializeGenAIClient', error);
    throw error;
  }
}

/**
 * Классификация файла с помощью GenAI SDK
 * @param {Object} fileMetadata - метаданные файла
 * @returns {Object} результат классификации с confidence score
 */
function classifyFileWithGenAI(fileMetadata) {
  try {
    Logger.log('🤖 Начало классификации файла с GenAI SDK');
    
    const ai = initializeGenAIClient();
    
    // Создание промпта для классификации
    const prompt = createClassificationPrompt(fileMetadata);
    Logger.log('📝 Промпт для классификации: ' + prompt);
    
    // Вызов GenAI API
    const response = ai.models.generateContent({
      model: GENAI_CONFIG.MODELS.CLASSIFICATION,
      contents: prompt,
      config: {
        generationConfig: GENAI_CONFIG.CLASSIFICATION_CONFIG,
        safetySettings: GENAI_CONFIG.SAFETY_SETTINGS
      }
    });
    
    Logger.log('📊 Ответ GenAI: ' + JSON.stringify(response));
    
    // Парсинг ответа
    const result = parseClassificationResponse(response);
    Logger.log('✅ Классификация завершена: ' + JSON.stringify(result));
    
    return result;
    
  } catch (error) {
    Logger.log('❌ Ошибка классификации с GenAI: ' + error.toString());
    logError('classifyFileWithGenAI', error);
    
    // Fallback к простой классификации
    return fallbackClassification(fileMetadata);
  }
}

/**
 * Создание промпта для классификации файла
 * @param {Object} fileMetadata - метаданные файла
 * @returns {string} промпт для GenAI
 */
function createClassificationPrompt(fileMetadata) {
  const prompt = `
Проанализируй файл и определи его категорию на основе имени файла и метаданных.

Метаданные файла:
- Имя файла: ${fileMetadata.fileName}
- Тип файла: ${fileMetadata.fileType}
- Размер: ${fileMetadata.fileSize} байт
- Дата создания: ${fileMetadata.fileCreated}

Категории:
1. "quality" - Документы качества (паспорта качества, сертификаты качества, сертификаты соответствия)
2. "invoice" - Сопроводительные документы (товарные накладные, счета-фактуры, ТТН, УПД)
3. "other" - Прочие документы

Ответь в формате JSON:
{
  "category": "quality|invoice|other",
  "confidence": 0.0-1.0,
  "reasoning": "краткое объяснение решения"
}
`;

  return prompt;
}

/**
 * Парсинг ответа от GenAI API
 * @param {Object} response - ответ от GenAI
 * @returns {Object} структурированный результат
 */
function parseClassificationResponse(response) {
  try {
    // Извлекаем текст ответа
    const responseText = response.text || response.candidates[0].content.parts[0].text;
    Logger.log('📄 Текст ответа GenAI: ' + responseText);
    
    // Пытаемся распарсить JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      
      return {
        category: parsed.category || 'other',
        confidence: parsed.confidence || 0.5,
        reasoning: parsed.reasoning || 'Не удалось определить причину',
        rawResponse: responseText
      };
    }
    
    // Если JSON не найден, пытаемся извлечь категорию из текста
    const categoryMatch = responseText.match(/"(quality|invoice|other)"/);
    const category = categoryMatch ? categoryMatch[1] : 'other';
    
    return {
      category: category,
      confidence: 0.6, // Средняя уверенность для текстового ответа
      reasoning: 'Классификация на основе текстового ответа',
      rawResponse: responseText
    };
    
  } catch (error) {
    Logger.log('❌ Ошибка парсинга ответа GenAI: ' + error.toString());
    
    return {
      category: 'other',
      confidence: 0.0,
      reasoning: 'Ошибка парсинга ответа: ' + error.toString(),
      rawResponse: JSON.stringify(response)
    };
  }
}

/**
 * Fallback классификация при ошибке GenAI
 * @param {Object} fileMetadata - метаданные файла
 * @returns {Object} результат простой классификации
 */
function fallbackClassification(fileMetadata) {
  Logger.log('🔄 Использование fallback классификации');
  
  const fileName = fileMetadata.fileName.toLowerCase();
  const fileType = fileMetadata.fileType.toLowerCase();
  
  // Ключевые слова для категорий
  const qualityKeywords = ['паспорт', 'сертификат', 'качество', 'соответствие', 'certificate', 'quality', 'passport'];
  const invoiceKeywords = ['накладная', 'счет', 'фактура', 'ттн', 'упд', 'invoice', 'waybill', 'delivery'];
  
  // Проверяем ключевые слова
  for (const keyword of qualityKeywords) {
    if (fileName.includes(keyword)) {
      return {
        category: 'quality',
        confidence: 0.7,
        reasoning: 'Найдено ключевое слово: ' + keyword,
        rawResponse: 'Fallback classification'
      };
    }
  }
  
  for (const keyword of invoiceKeywords) {
    if (fileName.includes(keyword)) {
      return {
        category: 'invoice',
        confidence: 0.7,
        reasoning: 'Найдено ключевое слово: ' + keyword,
        rawResponse: 'Fallback classification'
      };
    }
  }
  
  // По умолчанию - прочие документы
  return {
    category: 'other',
    confidence: 0.5,
    reasoning: 'Не найдено ключевых слов, категория по умолчанию',
    rawResponse: 'Fallback classification'
  };
}

/**
 * Обработка мультимодальных файлов (изображения, PDF)
 * @param {File} file - файл Google Drive
 * @returns {Object} извлеченное содержимое
 */
function processMultimodalFile(file) {
  try {
    Logger.log('🖼️ Обработка мультимодального файла: ' + file.getName());
    
    const ai = initializeGenAIClient();
    
    // Загружаем файл в GenAI
    const uploadedFile = ai.files.upload({
      file: file.getBlob()
    });
    
    Logger.log('📤 Файл загружен в GenAI: ' + uploadedFile.name);
    
    // Анализируем содержимое
    const response = ai.models.generateContent({
      model: GENAI_CONFIG.MODELS.MULTIMODAL,
      contents: [
        'Проанализируй этот файл и определи его тип, содержимое и категорию. ' +
        'Категории: quality (документы качества), invoice (сопроводительные документы), other (прочие). ' +
        'Ответь в формате JSON с полями: category, confidence, reasoning, extractedText.',
        uploadedFile
      ],
      config: {
        generationConfig: GENAI_CONFIG.GENERAL_CONFIG,
        safetySettings: GENAI_CONFIG.SAFETY_SETTINGS
      }
    });
    
    Logger.log('📊 Результат анализа мультимодального файла: ' + JSON.stringify(response));
    
    return parseClassificationResponse(response);
    
  } catch (error) {
    Logger.log('❌ Ошибка обработки мультимодального файла: ' + error.toString());
    logError('processMultimodalFile', error);
    
    // Fallback к простой классификации
    return fallbackClassification({
      fileName: file.getName(),
      fileType: file.getMimeType(),
      fileSize: file.getSize()
    });
  }
}

/**
 * Function Calling для сложной логики классификации
 * @param {string} prompt - промпт пользователя
 * @param {Array} functions - доступные функции
 * @returns {Object} результат выполнения функции
 */
function callFunctionWithGenAI(prompt, functions) {
  try {
    Logger.log('🔧 Function Calling с GenAI');
    
    const ai = initializeGenAIClient();
    
    const response = ai.models.generateContent({
      model: GENAI_CONFIG.MODELS.FUNCTION_CALLING,
      contents: prompt,
      config: {
        tools: functions,
        toolConfig: {
          functionCallingConfig: {
            mode: FunctionCallingConfigMode.AUTO
          }
        }
      }
    });
    
    Logger.log('📞 Результат Function Calling: ' + JSON.stringify(response));
    
    return response.functionCalls || [];
    
  } catch (error) {
    Logger.log('❌ Ошибка Function Calling: ' + error.toString());
    logError('callFunctionWithGenAI', error);
    return [];
  }
}

/**
 * Создание embeddings для файла
 * @param {string} content - содержимое файла
 * @returns {Array} векторное представление
 */
function generateEmbeddings(content) {
  try {
    Logger.log('🧮 Генерация embeddings для контента');
    
    const ai = initializeGenAIClient();
    
    const response = ai.models.embedContent({
      model: GENAI_CONFIG.MODELS.EMBEDDINGS,
      contents: content
    });
    
    Logger.log('✅ Embeddings сгенерированы, размер: ' + response.embedding.length);
    
    return response.embedding;
    
  } catch (error) {
    Logger.log('❌ Ошибка генерации embeddings: ' + error.toString());
    logError('generateEmbeddings', error);
    return [];
  }
}

/**
 * Обработка ошибок GenAI API
 * @param {Error} error - ошибка
 * @param {string} operation - название операции
 * @returns {Object} обработанная ошибка
 */
function handleGenAIErrors(error, operation) {
  Logger.log('🚨 Обработка ошибки GenAI: ' + error.toString());
  
  const errorInfo = {
    operation: operation,
    error: error.toString(),
    timestamp: new Date().toISOString(),
    retryable: false
  };
  
  // Определяем, можно ли повторить запрос
  if (error.toString().includes('rate limit') || 
      error.toString().includes('quota') ||
      error.toString().includes('timeout')) {
    errorInfo.retryable = true;
  }
  
  // Логируем ошибку
  logError('GenAI_' + operation, error);
  
  return errorInfo;
}

/**
 * Проверка доступности GenAI API
 * @returns {boolean} true если API доступен
 */
function testGenAIConnection() {
  try {
    Logger.log('🔍 Тестирование подключения к GenAI API');
    
    const ai = initializeGenAIClient();
    
    // Простой тестовый запрос
    const response = ai.models.generateContent({
      model: GENAI_CONFIG.MODELS.CLASSIFICATION,
      contents: 'Тест подключения к GenAI API',
      config: {
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 10
        }
      }
    });
    
    Logger.log('✅ GenAI API доступен');
    return true;
    
  } catch (error) {
    Logger.log('❌ GenAI API недоступен: ' + error.toString());
    logError('testGenAIConnection', error);
    return false;
  }
}

/**
 * Получение статистики использования GenAI API
 * @returns {Object} статистика использования
 */
function getGenAIUsageStats() {
  try {
    // Здесь можно добавить логику для отслеживания использования API
    // Например, количество запросов, использованные токены и т.д.
    
    return {
      totalRequests: 0,
      totalTokens: 0,
      averageResponseTime: 0,
      errorRate: 0,
      lastRequest: new Date().toISOString()
    };
    
  } catch (error) {
    Logger.log('❌ Ошибка получения статистики GenAI: ' + error.toString());
    return {};
  }
}
