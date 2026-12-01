pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "tabi-suica"
include(":core")
// -PcoreOnly lets the pure-Kotlin parser be built and tested without the Android SDK.
if (!providers.gradleProperty("coreOnly").isPresent) include(":app")
