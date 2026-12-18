# Hippo

Android testing release 0.1.1. A private, offline-first reader with an illustrated two-column shelf. Download Hippo-0.1.1.apk under Releases. Android 8 or later with a current Android System WebView is required. The reader uses modern Chromium APIs. Android hardware testing is pending.

## Start reading

- Open a cover. Swipe or tap either edge to turn. Tap the center to reveal the controls. Use Aa for type, paper, grain, animation, sound and haptics. The E Ink library tab applies a grayscale theme and instant turns.
- Tap the three dots under a book for reading time, estimated time left, cover lookup, collection editing or PDF conversion. Read the original again from this menu.
- Tap + to import local PDF, EPUB, TXT or CBZ files. The 150 MB limit is an upper bound. Large books, image-heavy scans and conversion jobs may run out of memory. Use English OCR for pages with no text layer. Keep the original. Export is a basic text EPUB without complex formatting or embedded images.
- Use the reader menu for chapter links, saved places, exact-phrase highlights, notes and text search. Progress is approximate when type size changes. Image-only EPUB and DRM are unsupported.
- Activity squares show daily time with a three-minute inactivity cutoff. Tap a square to inspect books. Reading history and files live in this installation. Removing app data or uninstalling erases them.
- Online features send searches to Open Library, Gutendex, Wikimedia Commons or AniList on demand. The manga search is metadata only. Selected public-domain historical plates can be imported from Commons. For modern manga use an authorized local CBZ or PDF. Remote downloads depend on network, provider availability and CORS. Download in a browser and import locally if blocked.

## Browser preview and tests

With Node 22+ run npm ci, npm run build and npm start. Visit http://127.0.0.1:4173. The standalone browser zip includes built assets and only needs Node and node preview.cjs. To run the smoke test, install Playwright Chromium with npx playwright install chromium, create a build directory and run npm test. If build/Hippo.apk exists the test compares key assets with the browser build.

## Android build

Run npm run build, then package.ps1 in PowerShell 7 on Windows. The script expects the following in ../tools, outside the repository.

- JDK 17 under jdk*/bin
- Android platform android.jar, tested with Robolectric android-all 12.1-robolectric-8229987
- aapt2.exe from Google Maven com.android.tools.build:aapt2:8.6.1-11315950 windows
- r8.jar from Google R8 release 8.6.27
- signer.jar from Google Maven com.android.tools.build:apksig:8.6.1

The script generates a local testing key on first use. Keep hippo.p12 and hippo.pass private and together for updates. Never commit them. Output is build/Hippo.apk. This is a test build, not a production distribution setup.

## Credits

The four offline editions include their full Project Gutenberg notices in samples. See [Alice](https://www.gutenberg.org/ebooks/11), [Holmes](https://www.gutenberg.org/ebooks/1661), [Pride and Prejudice](https://www.gutenberg.org/ebooks/1342) and [Moby-Dick](https://www.gutenberg.org/ebooks/2701). Font, icon and software licenses are bundled in assets/NOTICES.txt. No user library or signing material is included.

