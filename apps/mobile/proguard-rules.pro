# =============================================================================
# Reel-Smart Android ProGuard / R8 Keep Rules
# Generated for Expo managed workflow — applied via plugins/withAndroidProguard.js
# =============================================================================
# These rules tell R8 / ProGuard which classes, methods, and fields must NOT
# be renamed or stripped in release builds.  Without them, reflection-based
# SDKs (RevenueCat, Sentry, Maps, etc.) crash at runtime with
# ClassNotFoundException or NoSuchMethodException.
# =============================================================================


# ─── 1. React Native Core ────────────────────────────────────────────────────
-keep class com.facebook.react.** { *; }
-keep class com.facebook.react.bridge.** { *; }
-keep class com.facebook.react.modules.** { *; }
-keep class com.facebook.react.uimanager.** { *; }
-keep class com.facebook.react.views.** { *; }
-keep class com.facebook.react.devsupport.** { *; }
-keep class com.facebook.react.common.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }
-keep class com.facebook.react.fabric.** { *; }
-dontwarn com.facebook.react.**

# ─── 2. Hermes JavaScript Engine ─────────────────────────────────────────────
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-dontwarn com.facebook.hermes.**
-dontwarn com.facebook.jni.**

# ─── 3. React Native New Architecture (JSI / TurboModules / Fabric) ──────────
-keep class com.facebook.react.config.ReactFeatureFlags { *; }
-keep interface com.facebook.react.turbomodule.core.interfaces.** { *; }
-keep class com.facebook.react.turbomodule.core.** { *; }
-keep class com.facebook.react.nativemodule.** { *; }

# ─── 4. Expo Modules Core ────────────────────────────────────────────────────
-keep class expo.modules.** { *; }
-keep interface expo.modules.** { *; }
-keep class expo.core.** { *; }
-dontwarn expo.modules.**
-dontwarn expo.core.**

# ─── 5. Individual Expo Packages ─────────────────────────────────────────────

# expo-camera
-keep class expo.modules.camera.** { *; }
# expo-location
-keep class expo.modules.location.** { *; }
# expo-image
-keep class expo.modules.image.** { *; }
# expo-image-picker
-keep class expo.modules.imagepicker.** { *; }
# expo-image-manipulator
-keep class expo.modules.imagemanipulator.** { *; }
# expo-file-system
-keep class expo.modules.filesystem.** { *; }
# expo-secure-store
-keep class expo.modules.securestore.** { *; }
# expo-notifications
-keep class expo.modules.notifications.** { *; }
# expo-haptics
-keep class expo.modules.haptics.** { *; }
# expo-clipboard
-keep class expo.modules.clipboard.** { *; }
# expo-linear-gradient
-keep class expo.modules.lineargradient.** { *; }
# expo-blur
-keep class expo.modules.blur.** { *; }
# expo-font
-keep class expo.modules.font.** { *; }
# expo-linking
-keep class expo.modules.linking.** { *; }
# expo-web-browser
-keep class expo.modules.webbrowser.** { *; }
# expo-document-picker
-keep class expo.modules.documentpicker.** { *; }
# expo-contacts
-keep class expo.modules.contacts.** { *; }
# expo-calendar
-keep class expo.modules.calendar.** { *; }
# expo-speech
-keep class expo.modules.speech.** { *; }
# expo-video / expo-av / expo-audio — REMOVED: packages unused by the app;
# their plugins injected FOREGROUND_SERVICE_MEDIA_PLAYBACK / FOREGROUND_SERVICE
# into the merged manifest, which Google Play flags as excess permissions.
# expo-gl
-keep class expo.modules.gl.** { *; }
# expo-splash-screen
-keep class expo.modules.splashscreen.** { *; }
# expo-updates
-keep class expo.modules.updates.** { *; }
# expo-router
-keep class expo.modules.router.** { *; }
# expo-battery, expo-device, expo-constants
-keep class expo.modules.battery.** { *; }
-keep class expo.modules.device.** { *; }
-keep class expo.modules.constants.** { *; }
# expo-store-review
-keep class expo.modules.storereview.** { *; }
# expo-symbols / expo-system-ui
-keep class expo.modules.symbols.** { *; }
-keep class expo.modules.systemui.** { *; }

# ─── 6. RevenueCat (react-native-purchases) ──────────────────────────────────
# RevenueCat uses reflection for entitlement verification and receipt parsing.
-keep class com.revenuecat.purchases.** { *; }
-keep interface com.revenuecat.purchases.** { *; }
-keep class com.revenuecat.purchases.react.** { *; }
-keep enum com.revenuecat.purchases.** { *; }
-dontwarn com.revenuecat.purchases.**

# ─── 6a. Google Play Billing (BillingClient v5+) ─────────────────────────────
# CRITICAL: BillingClient communicates with the Play Store via AIDL and
# reflection.  Without these rules, in-app purchases SILENTLY FAIL in release/
# minified builds — BillingClient.startConnection() never fires onBillingSetupFinished
# and RevenueCat returns STORE_PROBLEM / UNKNOWN for every getOfferings() call.
-keep class com.android.billingclient.** { *; }
-keep interface com.android.billingclient.** { *; }
-keep class com.android.billingclient.api.** { *; }
-keep interface com.android.billingclient.api.** { *; }
-keep class com.android.billingclient.api.BillingClient { *; }
-keep class com.android.billingclient.api.BillingClient$* { *; }
-keep class com.android.billingclient.api.BillingFlowParams { *; }
-keep class com.android.billingclient.api.BillingFlowParams$* { *; }
-keep class com.android.billingclient.api.BillingResult { *; }
-keep class com.android.billingclient.api.ConsumeParams { *; }
-keep class com.android.billingclient.api.Purchase { *; }
-keep class com.android.billingclient.api.Purchase$* { *; }
-keep class com.android.billingclient.api.PurchaseHistoryRecord { *; }
-keep class com.android.billingclient.api.PurchasesResponseListener { *; }
-keep class com.android.billingclient.api.PurchasesUpdatedListener { *; }
-keep class com.android.billingclient.api.ProductDetails { *; }
-keep class com.android.billingclient.api.ProductDetails$* { *; }
-keep class com.android.billingclient.api.QueryProductDetailsParams { *; }
-keep class com.android.billingclient.api.QueryProductDetailsParams$* { *; }
-keep class com.android.billingclient.api.QueryPurchasesParams { *; }
-keep class com.android.billingclient.api.SkuDetails { *; }
-keep class com.android.billingclient.api.SkuDetailsParams { *; }
-keep class com.android.billingclient.api.SkuDetailsResponseListener { *; }
-dontwarn com.android.billingclient.**
# Internal GMS play-billing classes (billing library v5+ uses gms internal)
-keep class com.google.android.gms.internal.play_billing.** { *; }
-dontwarn com.google.android.gms.internal.play_billing.**
# Play Store AIDL stubs (IInAppBillingService)
-keep class com.android.vending.billing.** { *; }
-dontwarn com.android.vending.billing.**

# ─── 7. React Native Maps / Google Maps ──────────────────────────────────────
-keep class com.google.android.gms.maps.** { *; }
-keep class com.google.android.gms.location.** { *; }
-keep interface com.google.android.gms.maps.** { *; }
-keep class com.airbnb.android.react.maps.** { *; }
-dontwarn com.google.android.gms.**
-dontwarn com.airbnb.android.react.maps.**

# ─── 8. Sentry (@sentry/react-native) ───────────────────────────────────────
-keep class io.sentry.** { *; }
-keep interface io.sentry.** { *; }
-keep enum io.sentry.** { *; }
-keep class io.sentry.android.** { *; }
-keep class io.sentry.react.** { *; }
-dontwarn io.sentry.**
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# ─── 9. React Native Reanimated ──────────────────────────────────────────────
-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.reanimated.NativeProxy { *; }
-keep class com.swmansion.reanimated.layoutReanimation.** { *; }
-dontwarn com.swmansion.reanimated.**

# ─── 10. React Native Gesture Handler ────────────────────────────────────────
-keep class com.swmansion.gesturehandler.** { *; }
-dontwarn com.swmansion.gesturehandler.**

# ─── 11. React Native Screens ────────────────────────────────────────────────
-keep class com.swmansion.rnscreens.** { *; }
-dontwarn com.swmansion.rnscreens.**

# ─── 12. React Native SVG ────────────────────────────────────────────────────
-keep class com.horcrux.svg.** { *; }
-dontwarn com.horcrux.svg.**

# ─── 13. React Native WebView ────────────────────────────────────────────────
-keep class com.reactnativecommunity.webview.** { *; }
-dontwarn com.reactnativecommunity.webview.**

# ─── 14. React Native Safe Area Context ──────────────────────────────────────
-keep class com.th3rdwave.safeareacontext.** { *; }
-dontwarn com.th3rdwave.safeareacontext.**

# ─── 15. Shopify React Native Skia ───────────────────────────────────────────
-keep class com.shopify.reactnativeskia.** { *; }
-dontwarn com.shopify.reactnativeskia.**

# ─── 16. React Native async-storage ──────────────────────────────────────────
-keep class com.reactnativecommunity.asyncstorage.** { *; }
-dontwarn com.reactnativecommunity.asyncstorage.**

# ─── 17. React Native Community NetInfo ──────────────────────────────────────
-keep class com.reactnativecommunity.netinfo.** { *; }
-dontwarn com.reactnativecommunity.netinfo.**

# ─── 18. Google Mobile Ads (react-native-google-mobile-ads) ──────────────────
-keep class com.google.android.gms.ads.** { *; }
-keep interface com.google.android.gms.ads.** { *; }
-keep class io.invertase.googlemobileads.** { *; }
-dontwarn com.google.android.gms.ads.**
-dontwarn io.invertase.googlemobileads.**

# ─── 19. OkHttp3 / Networking ────────────────────────────────────────────────
-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }
-dontwarn okhttp3.**
-keep class okio.** { *; }
-dontwarn okio.**

# ─── 20. Kotlin Coroutines & stdlib ──────────────────────────────────────────
-keep class kotlin.** { *; }
-keep class kotlin.Metadata { *; }
-keep class kotlinx.coroutines.** { *; }
-dontwarn kotlin.**
-dontwarn kotlinx.coroutines.**

# ─── 21. AndroidX / Jetpack libraries ────────────────────────────────────────
-keep class androidx.core.** { *; }
-keep class androidx.appcompat.** { *; }
-keep class androidx.fragment.app.** { *; }
-keep class androidx.lifecycle.** { *; }
-keep class androidx.work.** { *; }
-dontwarn androidx.**

# ─── 22. Play Core (splits/in-app updates) ───────────────────────────────────
-keep class com.google.android.play.core.** { *; }
-dontwarn com.google.android.play.core.**

# ─── 23. Important class-level metadata ──────────────────────────────────────
-keepattributes *Annotation*
-keepattributes Signature
-keepattributes Exceptions
-keepattributes InnerClasses
-keepattributes EnclosingMethod

# ─── 24. JSON Serialization (Gson / Jackson) ─────────────────────────────────
-keep class com.google.gson.** { *; }
-dontwarn com.google.gson.**
-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
}

# ─── 25. JavaScript Interface bridges ────────────────────────────────────────
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# ─── 26. Native methods (JNI) ────────────────────────────────────────────────
-keepclasseswithmembernames class * {
    native <methods>;
}

# ─── 27. Parcelable (Android IPC) ────────────────────────────────────────────
-keep class * implements android.os.Parcelable {
    public static final android.os.Parcelable$Creator *;
}

# ─── 28. Enum classes ────────────────────────────────────────────────────────
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# ─── 29. Serializable classes ────────────────────────────────────────────────
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private static final java.io.ObjectStreamField[] serialPersistentFields;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# ─── 30. App-specific: Reel-Smart main application class ─────────────────────
-keep class com.createinc.a0d94811d4bed4c27812aa3eee4f367d1.** { *; }
-keep class com.createinc.** { *; }

# =============================================================================
# End of Reel-Smart ProGuard rules
# =============================================================================
