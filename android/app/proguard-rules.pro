# Capacitor & Plugin reflection keep rules for R8 release builds
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod <methods>;
}

# Keep AdMob & Capacitor community plugins
-keep class com.getcapacitor.community.admob.** { *; }
-keep class com.google.android.gms.ads.** { *; }

# Keep app classes & WebView JavaScript interfaces
-keep class in.veeruapp.employeecorner.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
