import JSZip from 'jszip';
import { CustomizationOptions } from '../types';
import { buildPackageId, buildSlug } from './geminiService';

export interface GeneratedBundles {
  androidZip: Blob;
  androidFileName: string;
  capacitorZip: Blob;
  capacitorFileName: string;
  manifestJson: string;
  packageId: string;
  slug: string;
}

const escapeXml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const sanitizePackageId = (raw: string, appName: string, url: string): string => {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '')
    .replace(/\.+/g, '.')
    .replace(/^\.|\.$/g, '');
  const segments = cleaned.split('.').filter(Boolean);
  if (segments.length >= 2 && segments.every((s) => /^[a-z][a-z0-9_]*$/.test(s))) {
    return segments.join('.');
  }
  return buildPackageId(appName, url);
};

const safeHex = (color: string, fallback: string): string =>
  /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;

const getInitials = (appName: string): string => {
  const words = appName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'A';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

const canvasToPngBytes = (canvas: HTMLCanvasElement): Promise<Uint8Array> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('Impossible de générer le PNG.'));
        return;
      }
      const buffer = await blob.arrayBuffer();
      resolve(new Uint8Array(buffer));
    }, 'image/png');
  });

const generateIconBytes = async (
  appIcon: string | null,
  appName: string,
  themeColor: string,
  size: number
): Promise<Uint8Array> => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponible.');

  const primary = safeHex(themeColor, '#6366F1');

  if (appIcon) {
    try {
      const img = await loadImage(appIcon);
      const scale = Math.max(size / img.width, size / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (size - w) / 2;
      const y = (size - h) / 2;
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, x, y, w, h);
      return canvasToPngBytes(canvas);
    } catch {
      // Fallback to generated letter icon if custom image fails to load
    }
  }

  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, primary);
  gradient.addColorStop(1, '#111827');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const initials = getInitials(appName);
  const fontSize = Math.round(size * (initials.length > 1 ? 0.4 : 0.48));
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.fillText(initials, size / 2, size / 2 + size * 0.02);

  return canvasToPngBytes(canvas);
};

export const buildPwaManifest = (options: CustomizationOptions): string => {
  const manifest = {
    name: options.appName || 'Mon App',
    short_name: (options.appName || 'Mon App').slice(0, 12),
    description: `Application mobile pour ${options.appName || options.url}`,
    start_url: options.url,
    display: 'standalone',
    orientation: 'portrait',
    theme_color: safeHex(options.themeColor, '#6366F1'),
    background_color: safeHex(options.splashScreen.backgroundColor, '#111827'),
    icons: [
      { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: './icon.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  };
  return JSON.stringify(manifest, null, 2);
};

const createAndroidWorkflow = (): string => `name: Build Android APK

on:
  push:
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

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Setup Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: app-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`;

const createCapacitorWorkflow = (): string => `name: Build Capacitor Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Install dependencies & sync Capacitor
        run: |
          npm install
          npx cap add android
          npx cap sync android

      - name: Build Android Debug APK
        working-directory: android
        run: ./gradlew assembleDebug --no-daemon

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: capacitor-app-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
`;

const createMainActivityJava = (
  packageId: string,
  appUrl: string,
  showSplash: boolean
): string => {
  const escapedUrl = appUrl.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `package ${packageId};

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {

    private static final String APP_URL = "${escapedUrl}";
    private static final boolean SHOW_SPLASH = ${showSplash ? 'true' : 'false'};

    private WebView webView;
    private ProgressBar progressBar;
    private View splashOverlay;
    private LinearLayout errorLayout;
    private ValueCallback<Uri[]> filePathCallback;
    private boolean splashHidden = false;
    private String appHost = "";

    private final ActivityResultLauncher<Intent> fileChooserLauncher =
        registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                if (result.getData().getData() != null) {
                    results = new Uri[]{result.getData().getData()};
                } else if (result.getData().getClipData() != null) {
                    int count = result.getData().getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) {
                        results[i] = result.getData().getClipData().getItemAt(i).getUri();
                    }
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        try {
            Uri uri = Uri.parse(APP_URL);
            appHost = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
        } catch (Exception ignored) { }

        webView = findViewById(R.id.webView);
        progressBar = findViewById(R.id.progressBar);
        splashOverlay = findViewById(R.id.splashOverlay);
        errorLayout = findViewById(R.id.errorLayout);
        Button retryButton = findViewById(R.id.retryButton);

        if (!SHOW_SPLASH && splashOverlay != null) {
            splashOverlay.setVisibility(View.GONE);
            splashHidden = true;
        }

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setAllowFileAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                errorLayout.setVisibility(View.GONE);
                progressBar.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progressBar.setVisibility(View.GONE);
                hideSplash();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    progressBar.setVisibility(View.GONE);
                    errorLayout.setVisibility(View.VISIBLE);
                    hideSplash();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
                if ("http".equals(scheme) || "https".equals(scheme)) {
                    String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
                    if (appHost.isEmpty() || host.equals(appHost) || host.endsWith("." + appHost)) {
                        return false;
                    }
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                progressBar.setProgress(newProgress);
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    fileChooserLauncher.launch(params.createIntent());
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        retryButton.setOnClickListener(v -> {
            errorLayout.setVisibility(View.GONE);
            webView.loadUrl(APP_URL);
        });

        webView.loadUrl(APP_URL);

        new Handler(Looper.getMainLooper()).postDelayed(this::hideSplash, 2200);
    }

    private void hideSplash() {
        if (splashHidden || splashOverlay == null) return;
        splashHidden = true;
        splashOverlay.animate()
            .alpha(0f)
            .setDuration(300)
            .withEndAction(() -> splashOverlay.setVisibility(View.GONE))
            .start();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
`;
};

const createBuildGuide = (appName: string, packageId: string, url: string): string => `# ${appName} — Guide de compilation APK

Package ID : \`${packageId}\`
URL cible : ${url}

## Méthode 1 : Compiler un vrai APK gratuitement sans Android Studio (GitHub Actions)

Ce projet contient déjà le workflow \`.github/workflows/build-apk.yml\`.

1. Créez un nouveau dépôt sur [GitHub](https://github.com/new) (public ou privé).
2. Envoyez tous les fichiers de ce ZIP à la racine du dépôt :
   \`\`\`bash
   git init
   git add .
   git commit -m "Initial Android app"
   git branch -M main
   git remote add origin https://github.com/VOTRE-COMPTE/VOTRE-DEPOT.git
   git push -u origin main
   \`\`\`
3. Allez dans l'onglet **Actions** de votre dépôt GitHub.
4. Attendez la fin du workflow **Build Android APK** (~2 min).
5. Ouvrez l'exécution terminée et téléchargez l'artifact **app-debug-apk** (votre vrai fichier \`app-debug.apk\`).

## Méthode 2 : Compiler localement

Avec **Android Studio** ou **Gradle + Android SDK** :

1. Ouvrez ce dossier dans Android Studio.
2. Attendez la synchronisation Gradle.
3. Menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. L'APK sera généré dans \`app/build/outputs/apk/debug/app-debug.apk\`.

Ou en ligne de commande (si Gradle & Android SDK sont installés) :
\`\`\`bash
gradle assembleDebug
\`\`\`
`;

const createFallbackHtml = (options: CustomizationOptions): string => {
  const theme = safeHex(options.themeColor, '#6366F1');
  const bg = safeHex(options.splashScreen.backgroundColor, '#111827');
  const title = escapeXml(options.appName || 'Mon App');
  const safeUrl = options.url.replace(/"/g, '&quot;');
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="${theme}" />
  <link rel="manifest" href="./manifest.webmanifest" />
  <link rel="icon" type="image/png" href="./icon-192.png" />
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      background: ${bg};
      color: #ffffff;
      font-family: system-ui, -apple-system, sans-serif;
      text-align: center;
      padding: 24px;
    }
    img { width: 96px; height: 96px; border-radius: 22px; }
    a {
      background: ${theme};
      color: #ffffff;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 10px;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <img src="./icon-192.png" alt="${title}" />
  <h1>${title}</h1>
  <p>Si la redirection ne démarre pas automatiquement, appuyez ci-dessous.</p>
  <a href="${safeUrl}">Ouvrir l'application</a>
</body>
</html>
`;
};

export const generateProjectBundles = async (
  options: CustomizationOptions,
  onProgress?: (progress: number, message: string) => void
): Promise<GeneratedBundles> => {
  const appName = options.appName.trim() || 'Mon App';
  const themeColor = safeHex(options.themeColor, '#6366F1');
  const splashBg = safeHex(options.splashScreen.backgroundColor, '#111827');
  const packageId = sanitizePackageId(options.packageId, appName, options.url);
  const version = options.version.trim() || '1.0.0';
  const slug = buildSlug(appName);
  const packagePath = packageId.replace(/\./g, '/');
  const usesCleartext = options.url.toLowerCase().startsWith('http://');
  const showSplash = options.splashScreen.showIcon || options.splashScreen.showAppName;

  onProgress?.(15, "Génération des icônes PNG multi-résolutions...");
  const [icon48, icon72, icon96, icon144, icon192, icon512] = await Promise.all([
    generateIconBytes(options.appIcon, appName, themeColor, 48),
    generateIconBytes(options.appIcon, appName, themeColor, 72),
    generateIconBytes(options.appIcon, appName, themeColor, 96),
    generateIconBytes(options.appIcon, appName, themeColor, 144),
    generateIconBytes(options.appIcon, appName, themeColor, 192),
    generateIconBytes(options.appIcon, appName, themeColor, 512),
  ]);

  onProgress?.(40, "Création du projet Android natif (WebView + Gradle)...");
  const androidZip = new JSZip();

  androidZip.file('settings.gradle', `rootProject.name = "${escapeXml(appName).replace(/"/g, '')}"\ninclude ':app'\n`);
  androidZip.file(
    'build.gradle',
    `buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:8.5.2'
    }
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}
`
  );
  androidZip.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8\nandroid.useAndroidX=true\nandroid.nonTransitiveRClass=true\n`
  );
  androidZip.file(
    'app/build.gradle',
    `plugins {
    id 'com.android.application'
}

android {
    namespace '${packageId}'
    compileSdk 34

    defaultConfig {
        applicationId '${packageId}'
        minSdk 23
        targetSdk 34
        versionCode 1
        versionName '${version}'
    }

    buildTypes {
        release {
            minifyEnabled false
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation 'androidx.appcompat:appcompat:1.7.0'
    implementation 'androidx.activity:activity:1.9.1'
}
`
  );

  androidZip.file(
    'app/src/main/AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/AppTheme"
        android:usesCleartextTraffic="${usesCleartext ? 'true' : 'false'}">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>

</manifest>
`
  );

  androidZip.file(
    'app/src/main/res/values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(appName)}</string>
    <string name="error_title">Connexion indisponible</string>
    <string name="error_subtitle">Vérifiez votre connexion internet et réessayez.</string>
    <string name="retry">Réessayer</string>
</resources>
`
  );

  androidZip.file(
    'app/src/main/res/values/colors.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">${themeColor}</color>
    <color name="splashBackground">${splashBg}</color>
    <color name="white">#FFFFFF</color>
</resources>
`
  );

  androidZip.file(
    'app/src/main/res/values/styles.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="android:statusBarColor">@color/colorPrimary</item>
        <item name="android:windowBackground">@color/splashBackground</item>
    </style>
</resources>
`
  );

  androidZip.file(
    'app/src/main/res/layout/activity_main.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/splashBackground">

    <WebView
        android:id="@+id/webView"
        android:layout_width="match_parent"
        android:layout_height="match_parent" />

    <ProgressBar
        android:id="@+id/progressBar"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent"
        android:layout_height="3dp"
        android:max="100"
        android:progressTint="@color/colorPrimary"
        android:visibility="gone" />

    <LinearLayout
        android:id="@+id/errorLayout"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:background="@color/splashBackground"
        android:gravity="center"
        android:orientation="vertical"
        android:padding="24dp"
        android:visibility="gone">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="@string/error_title"
            android:textColor="@color/white"
            android:textSize="20sp"
            android:textStyle="bold" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:gravity="center"
            android:text="@string/error_subtitle"
            android:textColor="#D1D5DB"
            android:textSize="14sp" />

        <Button
            android:id="@+id/retryButton"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="20dp"
            android:backgroundTint="@color/colorPrimary"
            android:text="@string/retry"
            android:textColor="@color/white" />
    </LinearLayout>

    <LinearLayout
        android:id="@+id/splashOverlay"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:background="@color/splashBackground"
        android:gravity="center"
        android:orientation="vertical"
        android:padding="32dp">

        <ImageView
            android:layout_width="96dp"
            android:layout_height="96dp"
            android:contentDescription="@string/app_name"
            android:src="@mipmap/ic_launcher"
            android:visibility="${options.splashScreen.showIcon ? 'visible' : 'gone'}" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="16dp"
            android:text="@string/app_name"
            android:textColor="@color/white"
            android:textSize="24sp"
            android:textStyle="bold"
            android:visibility="${options.splashScreen.showAppName ? 'visible' : 'gone'}" />
    </LinearLayout>

</FrameLayout>
`
  );

  androidZip.file(
    `app/src/main/java/${packagePath}/MainActivity.java`,
    createMainActivityJava(packageId, options.url, showSplash)
  );
  androidZip.file('app/src/main/res/mipmap-mdpi/ic_launcher.png', icon48);
  androidZip.file('app/src/main/res/mipmap-hdpi/ic_launcher.png', icon72);
  androidZip.file('app/src/main/res/mipmap-xhdpi/ic_launcher.png', icon96);
  androidZip.file('app/src/main/res/mipmap-xxhdpi/ic_launcher.png', icon144);
  androidZip.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', icon192);
  androidZip.file('playstore-icon.png', icon512);
  androidZip.file('.github/workflows/build-apk.yml', createAndroidWorkflow());
  androidZip.file('BUILD_GUIDE.md', createBuildGuide(appName, packageId, options.url));

  onProgress?.(70, "Création du projet Capacitor (Android + iOS / Xcode)...");
  const manifestJson = buildPwaManifest({ ...options, packageId, version, themeColor });
  const capacitorZip = new JSZip();

  capacitorZip.file(
    'package.json',
    JSON.stringify(
      {
        name: slug,
        version,
        private: true,
        scripts: {
          'cap:add:android': 'npx cap add android',
          'cap:add:ios': 'npx cap add ios',
          'cap:sync': 'npx cap sync',
          'open:android': 'npx cap open android',
          'open:ios': 'npx cap open ios',
        },
        dependencies: {
          '@capacitor/core': '^6.2.0',
          '@capacitor/android': '^6.2.0',
          '@capacitor/ios': '^6.2.0',
          '@capacitor/splash-screen': '^6.0.3',
        },
        devDependencies: {
          '@capacitor/cli': '^6.2.0',
        },
      },
      null,
      2
    )
  );

  capacitorZip.file(
    'capacitor.config.json',
    JSON.stringify(
      {
        appId: packageId,
        appName,
        webDir: 'www',
        server: {
          url: options.url,
          cleartext: usesCleartext,
        },
        android: {
          backgroundColor: splashBg,
        },
        ios: {
          backgroundColor: splashBg,
        },
        plugins: {
          SplashScreen: {
            launchShowDuration: showSplash ? 1800 : 0,
            backgroundColor: splashBg,
            showSpinner: false,
          },
        },
      },
      null,
      2
    )
  );

  capacitorZip.file('www/index.html', createFallbackHtml({ ...options, themeColor }));
  capacitorZip.file('www/manifest.webmanifest', manifestJson);
  capacitorZip.file('www/icon-192.png', icon192);
  capacitorZip.file('www/icon.png', icon512);
  capacitorZip.file('.github/workflows/build-capacitor-apk.yml', createCapacitorWorkflow());
  capacitorZip.file(
    'README.md',
    `# ${appName} (Capacitor Android + iOS)

Package ID : \`${packageId}\`
URL cible : ${options.url}

## Lancer sur Android
\`\`\`bash
npm install
npx cap add android
npx cap sync android
npx cap open android
\`\`\`

## Lancer sur iOS (macOS + Xcode requis)
\`\`\`bash
npm install
npx cap add ios
npx cap sync ios
npx cap open ios
\`\`\`

## Build APK automatique via GitHub Actions
Poussez ce dossier sur GitHub et ouvrez l'onglet **Actions → Build Capacitor Android APK** pour télécharger \`capacitor-app-debug-apk\`.
`
  );

  onProgress?.(90, "Compression des archives ZIP...");
  const [androidZipBlob, capacitorZipBlob] = await Promise.all([
    androidZip.generateAsync({ type: 'blob' }),
    capacitorZip.generateAsync({ type: 'blob' }),
  ]);

  onProgress?.(100, "Paquets prêts au téléchargement !");

  return {
    androidZip: androidZipBlob,
    androidFileName: `${slug}-android-apk-source.zip`,
    capacitorZip: capacitorZipBlob,
    capacitorFileName: `${slug}-capacitor-ios-android.zip`,
    manifestJson,
    packageId,
    slug,
  };
};

export const triggerDownload = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
