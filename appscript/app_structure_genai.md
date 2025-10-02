# Структура приложения с Google GenAI SDK

## 🏗️ **Архитектура приложения**

### **Общая схема:**
```
┌─────────────────────────────────────────────────────────────┐
│                    Google Apps Script                      │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   main.gs   │  │genai_client │  │   utils.gs  │        │
│  │             │  │     .gs     │  │             │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │  config.gs  │  │ triggers.gs │  │ auth_test.gs│        │
│  │             │  │             │  │             │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                 Google GenAI SDK                           │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   Gemini    │  │  Function   │  │ Embeddings  │        │
│  │   Models    │  │  Calling    │  │             │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                Google Workspace APIs                       │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │ Drive API   │  │Sheets API   │  │  Apps Script│        │
│  │             │  │             │  │     API     │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────────────────────────────────────────────────┘
```

## 📁 **Структура файлов**

### **Основные модули:**

#### **1. main.gs - Основная логика приложения**
```javascript
/**
 * Главные функции приложения
 * - onDriveChange() - обработка событий Drive
 * - processFile() - обработка отдельного файла
 * - processFolderManually() - ручная обработка папки
 * - getFileMetadata() - получение метаданных файла
 * - hasExistingLabels() - проверка существующих меток
 * - addLabelToFile() - добавление меток
 * - moveFileToOtherFolder() - перемещение файлов
 * - writeToSpreadsheet() - запись в Google Sheets
 */
```

#### **2. genai_client.gs - Интеграция с Google GenAI SDK**
```javascript
/**
 * Модуль для работы с Google GenAI SDK
 * - initializeGenAIClient() - инициализация клиента
 * - classifyFileWithGenAI() - классификация файлов
 * - extractFileContent() - извлечение содержимого
 * - processMultimodalFile() - обработка мультимодальных файлов
 * - generateEmbeddings() - создание embeddings
 * - callFunctionWithGenAI() - function calling
 * - handleGenAIErrors() - обработка ошибок GenAI
 */
```

#### **3. config.gs - Конфигурация и настройки**
```javascript
/**
 * Конфигурация приложения
 * - CONFIG объект с настройками
 * - GenAI SDK конфигурация
 * - API ключи и ID папок
 * - Категории классификации
 * - Safety Settings
 * - Rate limiting настройки
 */
```

#### **4. utils.gs - Вспомогательные функции**
```javascript
/**
 * Утилиты и вспомогательные функции
 * - logError() - логирование ошибок
 * - validateFileType() - валидация типов файлов
 * - formatFileSize() - форматирование размера
 * - sanitizeFileName() - очистка имен файлов
 * - retryOperation() - retry логика
 * - performanceMetrics() - метрики производительности
 */
```

#### **5. triggers.gs - Триггеры и события**
```javascript
/**
 * Триггеры и автоматизация
 * - setupTriggers() - настройка триггеров
 * - onDriveChange() - обработка событий Drive
 * - onTimeTrigger() - периодические задачи
 * - cleanupOldRecords() - очистка старых записей
 * - generateReports() - создание отчетов
 */
```

#### **6. auth_test.gs - Тестирование авторизации**
```javascript
/**
 * Тестирование и отладка
 * - testGenAIConnection() - тест подключения GenAI
 * - testDriveAccess() - тест доступа к Drive
 * - testSheetsAccess() - тест доступа к Sheets
 * - testTriggers() - тест триггеров
 * - runDiagnostics() - полная диагностика
 */
```

## 🔧 **Детальная структура модулей**

### **genai_client.gs - Google GenAI SDK Integration**

```javascript
/**
 * Google GenAI SDK Client Module
 * Обеспечивает интеграцию с современным Google GenAI SDK
 */

// Конфигурация GenAI SDK
const GENAI_CONFIG = {
  // Модели для разных задач
  MODELS: {
    CLASSIFICATION: 'gemini-2.0-flash-001',
    EMBEDDINGS: 'text-embedding-004',
    MULTIMODAL: 'gemini-2.0-flash-001',
    FUNCTION_CALLING: 'gemini-2.0-flash-001'
  },
  
  // Настройки генерации
  GENERATION_CONFIG: {
    temperature: 0.1,
    maxOutputTokens: 100,
    topP: 0.8,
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
    }
  ]
};

/**
 * Инициализация Google GenAI клиента
 * @returns {Object} GenAI клиент
 */
function initializeGenAIClient() {
  // Инициализация с API ключом
  const ai = new GoogleGenAI({
    apiKey: getConfig('GEMINI_API_KEY')
  });
  
  return ai;
}

/**
 * Классификация файла с помощью GenAI SDK
 * @param {Object} fileMetadata - метаданные файла
 * @returns {string} категория файла
 */
function classifyFileWithGenAI(fileMetadata) {
  const ai = initializeGenAIClient();
  
  // Создание промпта для классификации
  const prompt = createClassificationPrompt(fileMetadata);
  
  // Вызов GenAI API
  const response = ai.models.generateContent({
    model: GENAI_CONFIG.MODELS.CLASSIFICATION,
    contents: prompt,
    config: {
      generationConfig: GENAI_CONFIG.GENERATION_CONFIG,
      safetySettings: GENAI_CONFIG.SAFETY_SETTINGS
    }
  });
  
  return parseClassificationResponse(response);
}

/**
 * Обработка мультимодальных файлов
 * @param {File} file - файл Google Drive
 * @returns {Object} извлеченное содержимое
 */
function processMultimodalFile(file) {
  const ai = initializeGenAIClient();
  
  // Загрузка файла в GenAI
  const uploadedFile = ai.files.upload({
    file: file.getBlob()
  });
  
  // Анализ содержимого
  const response = ai.models.generateContent({
    model: GENAI_CONFIG.MODELS.MULTIMODAL,
    contents: [
      'Проанализируй этот файл и определи его тип и содержимое',
      uploadedFile
    ]
  });
  
  return response;
}

/**
 * Function Calling для сложной логики
 * @param {string} prompt - промпт пользователя
 * @param {Array} functions - доступные функции
 * @returns {Object} результат выполнения функции
 */
function callFunctionWithGenAI(prompt, functions) {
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
  
  return response.functionCalls;
}

/**
 * Создание embeddings для файла
 * @param {string} content - содержимое файла
 * @returns {Array} векторное представление
 */
function generateEmbeddings(content) {
  const ai = initializeGenAIClient();
  
  const response = ai.models.embedContent({
    model: GENAI_CONFIG.MODELS.EMBEDDINGS,
    contents: content
  });
  
  return response.embedding;
}
```

### **Обновленная структура config.gs**

```javascript
/**
 * Конфигурация с поддержкой Google GenAI SDK
 */

const CONFIG = {
  // API ключи
  GEMINI_API_KEY: 'YOUR_GEMINI_API_KEY_HERE',
  SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID_HERE',
  TARGET_FOLDER_ID: 'YOUR_TARGET_FOLDER_ID_HERE',
  OTHER_FOLDER_ID: 'YOUR_OTHER_FOLDER_ID_HERE',
  
  // Google GenAI SDK конфигурация
  GENAI: {
    // Модели для разных задач
    MODELS: {
      CLASSIFICATION: 'gemini-2.0-flash-001',
      EMBEDDINGS: 'text-embedding-004',
      MULTIMODAL: 'gemini-2.0-flash-001'
    },
    
    // Настройки генерации
    GENERATION_CONFIG: {
      temperature: 0.1,
      maxOutputTokens: 100,
      topP: 0.8,
      topK: 40
    },
    
    // Safety Settings
    SAFETY_SETTINGS: [
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      }
    ],
    
    // Rate limiting
    RATE_LIMITS: {
      requestsPerMinute: 60,
      tokensPerMinute: 32000
    }
  },
  
  // Категории классификации
  CATEGORIES: {
    QUALITY_DOCS: {
      name: 'Документы качества',
      label: 'Certificates',
      confidence_threshold: 0.8
    },
    INVOICE_DOCS: {
      name: 'Сопроводительные документы',
      label: 'Invoices', 
      confidence_threshold: 0.8
    },
    OTHER_DOCS: {
      name: 'Прочие документы',
      label: 'Other',
      confidence_threshold: 0.5
    }
  }
};
```

## 🔄 **Workflow с Google GenAI SDK**

### **1. Обработка файла:**
```
Файл добавлен → Триггер срабатывает → Получение метаданных → 
GenAI классификация → Добавление метки → Запись в Sheets → 
Перемещение (если нужно)
```

### **2. GenAI классификация:**
```
Метаданные файла → Создание промпта → GenAI API вызов → 
Парсинг ответа → Валидация результата → Возврат категории
```

### **3. Мультимодальная обработка:**
```
Файл → Загрузка в GenAI → Анализ содержимого → 
Извлечение текста/изображений → Классификация → Результат
```

## 📊 **Преимущества новой архитектуры**

### **Современный SDK:**
- Единый интерфейс для всех Google AI сервисов
- Улучшенная обработка ошибок
- Поддержка всех современных возможностей

### **Расширенные возможности:**
- Function Calling для сложной логики
- Мультимодальная обработка файлов
- Embeddings для улучшения классификации
- Streaming API для больших файлов

### **Лучшая производительность:**
- Оптимизированные API запросы
- Встроенное кэширование
- Лучшая обработка rate limits
- Поддержка batch операций

---

*Структура приложения обновлена для использования Google GenAI SDK. Последнее обновление: декабрь 2024*
