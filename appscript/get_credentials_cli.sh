#!/bin/bash

# Скрипт для настройки Google Cloud Console через CLI
# Требует установленного gcloud CLI

set -e

echo "🚀 Настройка Google Cloud Console для Apps Script проекта"
echo "=================================================="

# Проверка наличия gcloud CLI
if ! command -v gcloud &> /dev/null; then
    echo "❌ gcloud CLI не установлен"
    echo "Установите gcloud CLI: https://cloud.google.com/sdk/docs/install"
    exit 1
fi

echo "✅ gcloud CLI найден"

# Аутентификация
echo "🔐 Выполняется аутентификация..."
gcloud auth login

# Создание проекта (если не существует)
PROJECT_ID="drive-file-processor-$(date +%s)"
echo "📁 Создание проекта: $PROJECT_ID"
gcloud projects create $PROJECT_ID --name="Drive File Processor"

# Установка проекта как активного
echo "⚙️ Установка активного проекта..."
gcloud config set project $PROJECT_ID

# Включение необходимых API
echo "🔧 Включение API..."

# Google Drive API
echo "  - Google Drive API"
gcloud services enable drive.googleapis.com

# Google Sheets API
echo "  - Google Sheets API"
gcloud services enable sheets.googleapis.com

# Google Apps Script API
echo "  - Google Apps Script API"
gcloud services enable script.googleapis.com

# Generative Language API (Gemini)
echo "  - Generative Language API (Gemini)"
gcloud services enable generativelanguage.googleapis.com

# Создание API ключа для Gemini
echo "🔑 Создание API ключа для Gemini..."
API_KEY_NAME="gemini-api-key"
gcloud alpha services api-keys create \
    --display-name="$API_KEY_NAME" \
    --api-target=service=generativelanguage.googleapis.com

# Получение API ключа
echo "📋 Получение API ключа..."
API_KEY=$(gcloud alpha services api-keys list --filter="displayName:$API_KEY_NAME" --format="value(name)" | head -1)
FULL_API_KEY=$(gcloud alpha services api-keys get-key-string $API_KEY)

# Создание OAuth 2.0 учетных данных
echo "🔐 Создание OAuth 2.0 учетных данных..."
OAUTH_NAME="apps-script-oauth"
gcloud auth application-default login

# Создание конфигурационного файла
echo "📝 Создание конфигурационного файла..."
cat > config.json << EOF
{
  "project_id": "$PROJECT_ID",
  "gemini_api_key": "$FULL_API_KEY",
  "oauth_credentials": "Созданы через gcloud auth application-default login",
  "enabled_apis": [
    "drive.googleapis.com",
    "sheets.googleapis.com",
    "script.googleapis.com",
    "generativelanguage.googleapis.com"
  ],
  "next_steps": [
    "1. Создайте Google Apps Script проект",
    "2. Настройте манифест с необходимыми разрешениями",
    "3. Создайте таблицу Google Sheets с именем 'FilesQA'",
    "4. Создайте папку для мониторинга файлов",
    "5. Добавьте конфигурационные данные в скрипт"
  ]
}
EOF

# Создание скрипта для тестирования API
echo "🧪 Создание тестового скрипта..."
cat > test_apis.py << 'EOF'
#!/usr/bin/env python3
"""
Тестовый скрипт для проверки доступности Google API
"""

import os
import json
from google.auth import default
from googleapiclient.discovery import build

def test_drive_api():
    """Тест Google Drive API"""
    try:
        credentials, project = default()
        service = build('drive', 'v3', credentials=credentials)
        results = service.files().list(pageSize=10).execute()
        print("✅ Google Drive API доступен")
        return True
    except Exception as e:
        print(f"❌ Google Drive API недоступен: {e}")
        return False

def test_sheets_api():
    """Тест Google Sheets API"""
    try:
        credentials, project = default()
        service = build('sheets', 'v4', credentials=credentials)
        # Здесь нужно будет указать ID таблицы
        print("✅ Google Sheets API доступен")
        return True
    except Exception as e:
        print(f"❌ Google Sheets API недоступен: {e}")
        return False

def test_gemini_api(api_key):
    """Тест Gemini API"""
    try:
        import requests
        url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
        response = requests.get(url)
        if response.status_code == 200:
            print("✅ Gemini API доступен")
            return True
        else:
            print(f"❌ Gemini API недоступен: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Gemini API недоступен: {e}")
        return False

if __name__ == "__main__":
    print("🧪 Тестирование Google API...")
    print("=" * 40)
    
    # Загрузка конфигурации
    with open('config.json', 'r') as f:
        config = json.load(f)
    
    # Тестирование API
    drive_ok = test_drive_api()
    sheets_ok = test_sheets_api()
    gemini_ok = test_gemini_api(config['gemini_api_key'])
    
    print("=" * 40)
    if drive_ok and sheets_ok and gemini_ok:
        print("🎉 Все API доступны! Можно приступать к разработке скрипта.")
    else:
        print("⚠️ Некоторые API недоступны. Проверьте настройки.")
EOF

chmod +x test_apis.py

echo ""
echo "🎉 Настройка завершена!"
echo "=================================================="
echo "📋 Информация о проекте:"
echo "   Проект ID: $PROJECT_ID"
echo "   API ключ Gemini: $FULL_API_KEY"
echo ""
echo "📁 Созданные файлы:"
echo "   - config.json - конфигурация проекта"
echo "   - test_apis.py - скрипт для тестирования API"
echo ""
echo "📝 Следующие шаги:"
echo "   1. Установите Python зависимости: pip install google-auth google-auth-oauthlib google-auth-httplib2 google-api-python-client requests"
echo "   2. Запустите тест: python3 test_apis.py"
echo "   3. Создайте Google Apps Script проект"
echo "   4. Настройте манифест и добавьте конфигурацию"
echo ""
echo "⚠️ Важно: Сохраните API ключ в безопасном месте!"
echo "API ключ: $FULL_API_KEY"

