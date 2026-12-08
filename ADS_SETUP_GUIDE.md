# Google AdSense (Web) & AdMob (Android APK) Setup Guide

Both **Google AdSense** (for `https://employeecorner.veeruapp.in`) and **Google AdMob** (for `Employee-Corner-2.0.apk`) are already wired into the codebase.

---

## 1. Activate Google AdSense (Website)

1. Sign in to [Google AdSense](https://www.google.com/adsense/) and add your site: `https://employeecorner.veeruapp.in`.
2. Copy your **Publisher ID** (format: `ca-pub-XXXXXXXXXXXXXXXX`) and create a **Display Ad Unit** (copy its numeric **Slot ID**).
3. Add these **2 Environment Variables** in **Railway → Variables**:
   - `NEXT_PUBLIC_ADSENSE_CLIENT` = `ca-pub-XXXXXXXXXXXXXXXX`
   - `NEXT_PUBLIC_ADSENSE_SLOT` = `1234567890`
4. Open `public/ads.txt` in this project, uncomment the line, and replace `pub-0000000000000000` with your real `pub-XXXXXXXXXXXXXXXX` ID, then push to GitHub.

---

## 2. Activate Google AdMob (Android APK)

1. Sign in to [Google AdMob](https://admob.google.com/) and create an Android app (`Employee Corner 2.0`).
2. Copy your **AdMob App ID** (format: `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`) and create a **Banner Ad Unit** (format: `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`).
3. Replace the test App ID in `android/app/src/main/res/values/strings.xml`:
   ```xml
   <string name="admob_app_id">ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY</string>
   ```
4. Add this **Environment Variable** in **Railway → Variables**:
   - `NEXT_PUBLIC_ADMOB_BANNER_ID` = `ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ`
5. Push to GitHub — GitHub Actions will automatically build your updated `Employee-Corner-2.0.apk` with live AdMob ads!

> **Note:** Until you set `NEXT_PUBLIC_ADMOB_BANNER_ID`, the APK automatically uses Google's official **Test Ads** so your AdMob account stays safe from test-click policy violations.
