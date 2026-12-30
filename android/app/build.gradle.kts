plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
val store = providers.gradleProperty("store").isPresent
val keyFile: String? = System.getenv("THIEPMOI_KEYSTORE")
android {
    namespace = "art.pureeye.thiepmoi"
    compileSdk = 36
    defaultConfig { applicationId = "art.pureeye.thiepmoi"; minSdk = 26; targetSdk = 36; versionCode = 1; versionName = "1.0.0" }
    // assets/web is a copy (or link) of the folder web, see .github/workflows/build.yml
    androidResources { noCompress += listOf("m4a", "webp", "woff2") }
    if (store) assetPacks += listOf(":cards")
    signingConfigs { if (keyFile != null) create("ours") { storeFile = file(keyFile); storePassword = System.getenv("THIEPMOI_PASSWORD"); keyAlias = "thiepmoi"; keyPassword = System.getenv("THIEPMOI_PASSWORD") } }
    buildTypes { release { isMinifyEnabled = false; if (keyFile != null) signingConfig = signingConfigs.getByName("ours") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    lint { abortOnError = true; disable += listOf("SetJavaScriptEnabled", "GradleDependency", "OldTargetApi") }
}
kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
dependencies { implementation("androidx.core:core-ktx:1.17.0"); implementation("androidx.activity:activity-ktx:1.11.0") }
