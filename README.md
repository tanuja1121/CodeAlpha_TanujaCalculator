# TANUJA Calc

A responsive basic calculator built with HTML, CSS and vanilla JavaScript for CodeAlpha Frontend Development Internship, Task 2. It has a live calculation display, a keyboard-accessible keypad, memory, calculation history and light/dark themes.

## Run the website

1. Extract the project ZIP.
2. Open the project folder in VS Code.
3. Open `index.html` in a modern browser, or run it with VS Code Live Server.

No npm packages, backend, API key, or internet connection are needed for ordinary calculations. Live Server is recommended for browser clipboard support and PWA testing.

## Internship requirements

| Task requirement | Implementation |
| --- | --- |
| HTML, CSS and JavaScript | Semantic HTML, responsive CSS and JavaScript logic |
| Addition, subtraction, multiplication, division | All four operators with standard precedence |
| Buttons and screen | Responsive keypad, expression and live result display |
| Handle input and clear screen | Number and decimal input, AC, backspace, clear errors |
| Real-time results | Valid expressions update as you type or tap |
| Bonus: keyboard support | Digits, +, -, *, /, %, period, Enter, Backspace, Escape |
| Bonus: styling enhancements | Responsive custom design, hover feedback, light/dark themes |

## Extra features

- Supports negative numbers, decimal values and percentage.
- Calculation history stores the most recent 50 completed calculations locally; tap an entry to reuse the result.
- Memory controls: MC (clear), MR (recall), M+ (add result), M− (subtract result).
- Copy the result to the clipboard where supported.
- Error handling for division by zero, invalid expressions and overflow.
- PWA manifest, home-screen icon and service worker for offline use.
- Native Android WebView wrapper using the same local web files, without an internet permission.

### Calculation behavior

Multiplication/division have higher precedence than addition/subtraction. For example, 2 + 3 × 4 = 14. A percent sign divides the current number by 100, so 200 × 10% = 20. Decimal results are displayed to 12 significant digits to avoid common floating-point display artifacts. This is a basic general-purpose calculator, not an arbitrary-precision scientific or financial calculator.

## Project files

```text
CodeAlpha_TanujaCalculator/
├── index.html         # Calculator layout
├── style.css          # Responsive design and light/dark theme
├── calculator.js      # Arithmetic parser (no eval)
├── script.js          # Button, keyboard, display and history logic
├── manifest.json      # PWA configuration
├── sw.js              # Offline cache
├── icons/             # App and favicon graphics
├── tests/             # Arithmetic unit tests
└── android/           # Optional Android WebView application source
```

## PWA installation

Host the web files on an HTTPS site (for example GitHub Pages). Open the site in a browser that supports PWA installation, and use the browser's Install app / Add to Home Screen command. Once the service worker is installed, the calculator can reopen offline. Installation UI varies by browser.

## Android APK

The separately supplied APK contains the same web files inside a small native Android WebView activity. It targets Android API 35, with minimum API 23 (Android 6.0); an up-to-date Android System WebView is recommended. It does not request internet access.

To install the debug APK, copy the file to your Android phone and tap it. Android may require you to allow installations from the app that opened it, and the device may show a security notice. Install only if you trust the file. The APK is debug-signed for testing, not signed for Play Store distribution. Native installation and runtime must be checked on a real Android phone.

### Android Studio rebuild

Open the `android` folder in Android Studio, install Android SDK 35 if requested, wait for Gradle sync, and use the IDE's build APK option. The Gradle task copies the web source files into the Android assets before each build. You can also use `android/build-apk.sh` on Linux if the Android SDK build-tools 35.0.0, JDK, keytool and zip are installed. Set `ANDROID_HOME` first.

For a store release, create and preserve your own release signing key. An APK signed with a different key cannot update an existing install of the same package without uninstalling first. Uninstalling may remove stored history and preferences.

## Tests

Run the pure JavaScript arithmetic tests with:

```bash
node tests/calculator.test.js
```

## GitHub submission

Suggested repository name: `CodeAlpha_TanujaCalculator`. Upload the complete source, optionally deploy the website on GitHub Pages, record a demo of the four arithmetic operations and keyboard input, and submit as required by the internship instructions. The Android APK is an additional deliverable, not necessary for the required frontend task.
