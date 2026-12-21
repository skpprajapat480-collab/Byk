import { ProjectFile } from './types';

export const CONFIG_FILES: ProjectFile[] = [
  {
    path: 'settings.gradle.kts',
    category: 'Gradle',
    language: 'kotlin',
    summary: 'Root Gradle repositories and :app module configuration.',
    content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "Block5H"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    category: 'Gradle',
    language: 'kotlin',
    summary: 'Root plugin versions (AGP 8.4.2, Kotlin 1.9.24).',
    content: `plugins {
    id("com.android.application") version "8.4.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`,
  },
  {
    path: 'gradle.properties',
    category: 'Gradle',
    language: 'properties',
    summary: 'JVM memory and AndroidX flags for reliable builds.',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    category: 'Gradle',
    language: 'properties',
    summary: 'Pins Gradle 8.6 distribution for AGP 8.4.2.',
    content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.6-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
  },
  {
    path: 'app/build.gradle.kts',
    category: 'Gradle',
    language: 'kotlin',
    summary: 'App module config (minSdk 26, targetSdk 34, Compose Material 3).',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.block5h.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.block5h.app"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"

        vectorDrawables {
            useSupportLibrary = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.14"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.2")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.2")
    implementation("androidx.activity:activity-compose:1.9.0")

    implementation(platform("androidx.compose:compose-bom:2024.06.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    implementation("androidx.datastore:datastore-preferences:1.1.1")
    implementation("androidx.work:work-runtime-ktx:2.9.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    debugImplementation("androidx.compose.ui:ui-tooling")
}
`,
  },
  {
    path: 'app/proguard-rules.pro',
    category: 'Gradle',
    language: 'text',
    summary: 'Keeps VPN service, receivers, and WorkManager worker in release builds.',
    content: `-keep class com.block5h.app.vpn.BlockVpnService { *; }
-keep class com.block5h.app.receiver.BootReceiver { *; }
-keep class com.block5h.app.admin.BlockDeviceAdminReceiver { *; }
-keep class com.block5h.app.work.WatchdogWorker { *; }
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    category: 'Manifest',
    language: 'xml',
    summary: 'Permissions, Android 14 specialUse VPN service, BootReceiver, and Device Admin.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Used strictly for forwarding unblocked DNS queries to 1.1.1.3 and optional StevenBlack blocklist refresh -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Foreground VPN service (Android 14 specialUse type) -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />

    <!-- Persistent countdown notification on Android 13+ -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Restart shield automatically after reboot -->
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

    <!-- Keep background VPN alive reliably -->
    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />

    <application
        android:name=".Block5HApp"
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.Block5H">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/Theme.Block5H">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".vpn.BlockVpnService"
            android:exported="false"
            android:foregroundServiceType="specialUse"
            android:permission="android.permission.BIND_VPN_SERVICE">
            <intent-filter>
                <action android:name="android.net.VpnService" />
            </intent-filter>
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Local DNS filtering VPN that enforces a user-initiated 5-hour adult website block completely on-device." />
        </service>

        <receiver
            android:name=".receiver.BootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>

        <receiver
            android:name=".admin.BlockDeviceAdminReceiver"
            android:description="@string/device_admin_description"
            android:exported="true"
            android:label="@string/device_admin_label"
            android:permission="android.permission.BIND_DEVICE_ADMIN">
            <meta-data
                android:name="android.app.device_admin"
                android:resource="@xml/device_admin" />
            <intent-filter>
                <action android:name="android.app.action.DEVICE_ADMIN_ENABLED" />
            </intent-filter>
        </receiver>

    </application>

</manifest>
`,
  },
  {
    path: '.github/workflows/build.yml',
    category: 'CI/CD',
    language: 'yaml',
    summary: 'GitHub Actions workflow that compiles the debug APK and uploads it as an artifact.',
    content: `name: Build Block5H Debug APK

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Set up Android SDK
        uses: android-actions/setup-android@v3

      - name: Ensure Gradle wrapper exists
        uses: gradle/actions/setup-gradle@v3
        with:
          gradle-version: '8.6'

      - name: Generate gradlew if uploaded without wrapper JAR
        run: |
          if [ ! -f ./gradlew ] || [ ! -f ./gradle/wrapper/gradle-wrapper.jar ]; then
            gradle wrapper --gradle-version 8.6
          fi
          chmod +x ./gradlew

      - name: Build Debug APK
        run: ./gradlew assembleDebug --no-daemon --stacktrace

      - name: Upload Debug APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: Block5H-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
          retention-days: 30
`,
  },
  {
    path: 'README.md',
    category: 'Docs',
    language: 'markdown',
    summary: 'Quick steps to build the debug APK with GitHub Actions.',
    content: `# Block5H

Strict on-device Android DNS filter that blocks adult websites for 5 hours with no early stop button.

## Build Debug APK without Android Studio

1. Create a new GitHub repository named \`Block5H\`.
2. Unzip this project and push or upload every file inside it (including \`.github/workflows/build.yml\`) to the \`main\` branch.
3. Open the **Actions** tab on GitHub and wait ~3 minutes for **Build Block5H Debug APK** to turn green.
4. Scroll to **Artifacts** and download **Block5H-debug-apk**.
5. Extract the downloaded zip on your Android phone and install \`app-debug.apk\`.

## Privacy

- No Accessibility Service
- No root required
- No accounts, analytics, or browsing history logs
- Internet permission is used strictly for DNS forwarding to Cloudflare Family (\`1.1.1.3\`) and optional StevenBlack porn-only blocklist updates
`,
  },
];
