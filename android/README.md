# Block5H

Strict on-device Android DNS filter that blocks adult websites for 5 hours with no early stop button.

## Build Debug APK without Android Studio

1. Create a new GitHub repository named `Block5H`.
2. Unzip this project and push or upload every file inside it (including `.github/workflows/build.yml`) to the `main` branch.
3. Open the **Actions** tab on GitHub and wait ~3 minutes for **Build Block5H Debug APK** to turn green.
4. Scroll to **Artifacts** and download **Block5H-debug-apk**.
5. Extract the downloaded zip on your Android phone and install `app-debug.apk`.

## Privacy

- No Accessibility Service
- No root required
- No accounts, analytics, or browsing history logs
- Internet permission is used strictly for DNS forwarding to Cloudflare Family (`1.1.1.3`) and optional StevenBlack porn-only blocklist updates
