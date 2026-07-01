#!/bin/bash

# Script para ejecutar tests de Maestro con el emulador correctamente configurado

set -e

# Configurar ANDROID_HOME si no está configurado
if [ -z "$ANDROID_HOME" ]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
    export PATH="$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools"
fi

MAESTRO_DIR=".maestro"
TEST_FILE=""
PACKAGE_NAME="com.anonymous.mobile.debug"
SKIP_BUILD=false

# Detectar qué dispositivo usar (preferir dispositivo real sobre emulador)
DEVICE_SERIAL=""
REAL_DEVICE=$(adb devices | grep -v "emulator" | grep "device$" | awk '{print $1}' | head -1)
EMULATOR_DEVICE=$(adb devices | grep "emulator" | awk '{print $1}' | head -1)

if [ -n "$REAL_DEVICE" ]; then
    DEVICE_SERIAL="$REAL_DEVICE"
    echo "📱 Dispositivo real detectado: $DEVICE_SERIAL"
elif [ -n "$EMULATOR_DEVICE" ]; then
    DEVICE_SERIAL="$EMULATOR_DEVICE"
    echo "📱 Emulador detectado: $DEVICE_SERIAL"
fi

# Función para ejecutar comandos adb en el dispositivo seleccionado
adb_exec() {
    if [ -n "$DEVICE_SERIAL" ]; then
        adb -s "$DEVICE_SERIAL" "$@"
    else
        adb "$@"
    fi
}

# Procesar argumentos
while [[ $# -gt 0 ]]; do
    case $1 in
        --test)
            TEST_FILE="$2"
            shift 2
            ;;
        --skip-build)
            SKIP_BUILD=true
            shift
            ;;
        *)
            echo "❌ Argumento desconocido: $1"
            echo "Uso: $0 [--test <archivo-test.yaml>] [--skip-build]"
            exit 1
            ;;
    esac
done

echo "🧪 Script de ejecución de tests automatizados"
echo "=============================================="
echo ""

# Verificar si Maestro está instalado
if ! command -v maestro &> /dev/null; then
    echo "❌ ERROR: Maestro no está instalado"
    echo "Instálalo con: curl -Ls https://get.maestro.mobile.dev | bash"
    exit 1
fi

# Verificar si hay dispositivo conectado
if [ -z "$DEVICE_SERIAL" ]; then
    echo "❌ ERROR: No hay dispositivo conectado"
    echo "Por favor, conecta tu dispositivo Android y habilita la depuración USB"
    exit 1
fi

if [[ "$DEVICE_SERIAL" == emulator-* ]]; then
    echo "✅ Usando emulador: $DEVICE_SERIAL"
else
    echo "✅ Usando dispositivo real: $DEVICE_SERIAL (sin temblor 🎉)"
fi

# Asegurar que las animaciones estén desactivadas y configurar optimizaciones
echo "⚙️  Verificando configuración de animaciones..."
adb_exec shell settings put global window_animation_scale 0
adb_exec shell settings put global transition_animation_scale 0
adb_exec shell settings put global animator_duration_scale 0

echo "⌨️  Configurando optimizaciones..."
adb_exec shell settings put secure show_ime_with_hard_keyboard 1
adb_exec shell settings put secure autofill_service null
adb_exec shell settings put system haptic_feedback_enabled 0
adb_exec shell settings put system vibrate_input_devices 0

echo ""

# Verificar si la app está instalada
APP_INSTALLED=$(adb_exec shell pm list packages | grep -c "$PACKAGE_NAME" || true)

if [ "$APP_INSTALLED" -eq 0 ] || [ "$SKIP_BUILD" = false ]; then
    if [ "$APP_INSTALLED" -eq 0 ]; then
        echo "📦 La aplicación no está instalada en el emulador"
    else
        echo "🔄 Reinstalando aplicación (--skip-build no especificado)"
    fi

    echo "🔨 Construyendo e instalando la aplicación con Expo..."
    echo ""

    # Verificar si Metro bundler está corriendo en el puerto correcto (8082 para debug)
    if ! lsof -i :8082 > /dev/null 2>&1; then
        echo "⚠️  Metro bundler no está corriendo en puerto 8082. Iniciándolo en segundo plano..."
        npx expo start --port 8082 > /tmp/metro-bundler.log 2>&1 &
        METRO_PID=$!
        echo "📦 Metro bundler iniciado en puerto 8082 (PID: $METRO_PID)"
        echo "   Logs disponibles en: /tmp/metro-bundler.log"
        echo ""
        echo "⏳ Esperando 10 segundos para que Metro bundler esté listo..."
        sleep 10
    else
        echo "✅ Metro bundler ya está corriendo en puerto 8082"
    fi

    # Construir e instalar la aplicación usando Expo
    # Usar ANDROID_SERIAL para que expo use el dispositivo correcto
    export ANDROID_SERIAL="$DEVICE_SERIAL"
    APP_VARIANT=debug ANDROID_HOME=$HOME/Android/Sdk npx expo run:android --device --port 8082

    echo ""
    echo "✅ Aplicación instalada correctamente"
else
    echo "✅ Aplicación ya está instalada"

    # Verificar que Metro bundler esté corriendo en el puerto correcto (8082 para debug)
    if ! lsof -i :8082 > /dev/null 2>&1; then
        echo "⚠️  Metro bundler no está corriendo en puerto 8082. Iniciándolo..."
        npx expo start --port 8082 > /tmp/metro-bundler.log 2>&1 &
        METRO_PID=$!
        echo "📦 Metro bundler iniciado en puerto 8082 (PID: $METRO_PID)"
        sleep 10
    fi
fi

echo ""
echo "📱 Esperando 5 segundos para estabilidad..."
sleep 5

# Ejecutar tests en el dispositivo seleccionado
# Maestro usa automáticamente ANDROID_SERIAL que ya configuramos arriba
if [ -n "$TEST_FILE" ]; then
    echo "🧪 Ejecutando test específico: $TEST_FILE"
    maestro test "$MAESTRO_DIR/$TEST_FILE"
else
    echo "🧪 Ejecutando todos los tests en $MAESTRO_DIR/"
    maestro test "$MAESTRO_DIR"
fi

TEST_EXIT_CODE=$?

echo ""
if [ $TEST_EXIT_CODE -eq 0 ]; then
    echo "✅ ¡Todos los tests pasaron exitosamente!"
else
    echo "❌ Algunos tests fallaron (código de salida: $TEST_EXIT_CODE)"
fi

exit $TEST_EXIT_CODE
