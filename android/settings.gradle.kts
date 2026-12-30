pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "ThiepMoi"
include(":app")
// the store file (.aab) keeps pictures and music in an asset pack, because Google Play limits the size of the base
if (providers.gradleProperty("store").isPresent) include(":cards")
