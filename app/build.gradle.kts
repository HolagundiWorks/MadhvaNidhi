plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.paperdesk.launcher"
    compileSdk = 36

    defaultConfig {
        applicationId = "in.hcworks.madhvanidhi"
        testApplicationId = "in.hcworks.madhvanidhi.flowtests"
        minSdk = 25
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
        // Panchanga API base URL. Defaults to the deployed service; set the Gradle property
        // MADHVANIDHI_PANCHANGA_API_URL to override it, or to an empty value to build without API data.
        val panchangaApiUrl = providers.gradleProperty("MADHVANIDHI_PANCHANGA_API_URL")
            .orElse("https://panchanga-api.onrender.com").get()
        require(panchangaApiUrl.isEmpty() || panchangaApiUrl.startsWith("https://")) {
            "MADHVANIDHI_PANCHANGA_API_URL must use https"
        }
        buildConfigField("String", "PANCHANGA_API_URL", "\"${panchangaApiUrl.replace("\"", "")}\"")
    }

    buildFeatures {
        buildConfig = true
    }

    val uploadStoreFile = providers.gradleProperty("MADHVANIDHI_UPLOAD_STORE_FILE")
    val uploadStorePassword = providers.gradleProperty("MADHVANIDHI_UPLOAD_STORE_PASSWORD")
    val uploadKeyAlias = providers.gradleProperty("MADHVANIDHI_UPLOAD_KEY_ALIAS")
    val uploadKeyPassword = providers.gradleProperty("MADHVANIDHI_UPLOAD_KEY_PASSWORD")
    val uploadSigningReady = listOf(
        uploadStoreFile,
        uploadStorePassword,
        uploadKeyAlias,
        uploadKeyPassword
    ).all { it.isPresent }

    signingConfigs {
        create("debugConfig") {
            storeFile = file("${rootDir}/debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
        if (uploadSigningReady) {
            create("upload") {
                storeFile = file(uploadStoreFile.get())
                storePassword = uploadStorePassword.get()
                keyAlias = uploadKeyAlias.get()
                keyPassword = uploadKeyPassword.get()
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            if (uploadSigningReady) signingConfig = signingConfigs.getByName("upload")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debugConfig")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("com.google.android.material:material:1.11.0")
    implementation("androidx.constraintlayout:constraintlayout:2.1.4")
    implementation("androidx.recyclerview:recyclerview:1.3.2")
    implementation("androidx.viewpager2:viewpager2:1.0.0")
    implementation("androidx.fragment:fragment-ktx:1.6.2")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.6.2")
    implementation("androidx.security:security-crypto:1.1.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
    implementation(project(":shared:core"))
    testImplementation("junit:junit:4.13.2")
    // The rule pack is read with org.json; the Android stub is not usable on the JVM test classpath.
    testImplementation("org.json:json:20240303")
}
