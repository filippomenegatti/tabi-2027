plugins {
    id("com.android.application") version "8.7.3"
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "app.tabi.suica"
    compileSdk = 34
    defaultConfig {
        applicationId = "app.tabi.suica"
        minSdk = 29
        targetSdk = 34
        versionCode = 1
        versionName = "0.1"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    implementation(project(":core"))
}
