plugins { id("com.android.asset-pack") }
assetPack { packName.set("cards"); dynamicDelivery { deliveryType.set("install-time") } }
// tools: before ":app:bundleRelease" the folder web is copied to cards/src/main/assets/web
