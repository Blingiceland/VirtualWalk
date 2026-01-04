# iOS Handoff Guide

Since you are developing on Windows, you cannot build the final `.ipa` files for the App Store. This guide explains exactly what to do when you move to a Mac to publish your app.

## 1. Setup on Mac
1.  **Clone/Pull the Repository**:
    ```bash
    git clone <your-repo-url>
    cd VirtualWalk
    ```
2.  **Install Dependencies**:
    ```bash
    npm install
    ```

## 2. Initialize iOS Project
Run the following commands to generate the Xcode project. This only needs to be done once (or if you delete the `ios` folder).

```bash
# Build the web assets first
npm run build

# Add the iOS platform
npx cap add ios
```

## 3. Sync & Update
Whenever you make changes to the React/Web code on Windows:
1.  Commit and push from Windows.
2.  Pull on Mac.
3.  Run the sync command:
    ```bash
    npm run build
    npx cap sync
    ```

## 4. Build & Archive (Xcode)
1.  **Open Xcode**:
    ```bash
    npx cap open ios
    ```
2.  **Signing & Capabilities**:
    - Click on the "App" project in the left sidebar.
    - Go to "Signing & Capabilities".
    - Select your Apple Developer Team.
    - Ensure "Bundle Identifier" is `com.virtualwalk.app` (matches your config).
3.  **Test on Simulator**:
    - Select a simulator (e.g., iPhone 15 Pro) in the top bar.
    - Click the "Play" button (Run).
4.  **Build for App Store**:
    - Select "Any iOS Device (arm64)" as the target.
    - Go to **Product** -> **Archive**.
    - Once archived, use the "Distribute App" flow to upload to App Store Connect.

## Pre-Launch Checklist (Mac Side)
- [ ] **App Icon**: Ensure you have a 1024x1024 icon ready to drag into `AppIcon` in `App/Assets.xcassets`.
- [ ] **Splash Screen**: default Capacitor splash screen might need replacing in `Assets.xcassets`.
- [ ] **Version Number**: Update the version/build number in Xcode (General tab) before each upload.
