# Hippo

Android testing release 0.7.1. A private, offline-first reader with an illustrated two-column shelf. Download Hippo-0.7.1.apk under Releases. Android 8 or later with a current Android System WebView is required. The reader uses modern Chromium APIs. Android hardware testing is pending.

## New in 0.7.1

Curl now reuses a paginated preview and prepares the current page texture during idle time. The next local PDF page can render ahead. This uses additional memory while the book is open. The reader keeps the existing drag and cancellation gestures and shortens the release animation to 85–210 ms, depending on distance and speed. Real completion times also depend on rendering and loading.

## New in 0.7.0

Select Curl in the reader's Aa preferences. Drag from a corner or inside a page, pause to peek, then flick forward or pull back to cancel. A second finger retracts the curl and starts pinch zoom. Long press text away from the outer 20 pixels to select it. E Ink and reduced motion keep instant turns.

The bend uses a cylindrical projection with a fixed binding. Release speed affects momentum, timing and paper sound. The curved area uses an approximate text snapshot during motion. PDF and comic previews reuse their rendered page on release. Run node curl.test.cjs after building to test the geometry and gestures.

## New in 0.6.0

- Open Reading Rooms from Home to choose one of six combinations of type, paper and ambience or save your own. In Settings, open Tools & library for font import, the Tamus wardrobe, a quick guide and backups. Tamus changes through the day and earns accessories as you read.
- Hold selectable text to copy, highlight in four colors, annotate or define a word. Define sends the chosen English word to [Free Dictionary API](https://dictionaryapi.dev/) on a cache miss. The reader also offers margin cropping for PDFs, double-tap preferences, chapter swipes and a last-closed position under Bookmarks & chapters.
- Activity includes a monthly calendar, reading hours, session and speed estimates and a shareable yearly text recap. Set genres in book details. New metrics begin with this update.
- Android adds a Continue Reading widget, volume-key page turns and file sharing into Hippo. From a MangaDex series menu, open the chapter menu to save an authorized chapter offline. Save only where permitted. Offline chapter images stay on that device.
- Backup & sync creates a passphrase-encrypted snapshot of books, annotations, settings, fonts and reading history up to 190 MB. Keep the passphrase safe. Restore only your own trusted backups. Android can link a single document in a compatible cloud storage provider. Push and pull manually, one device at a time. Restore replaces the local library and push replaces the linked file. Changes do not merge. Back up first.
- Run node features.test.cjs and node extras.test.cjs separately after building. The latter uses a Windows font, a live dictionary lookup and a simulated comic provider. Test the widget, hardware keys, sharing and linked storage on Android before relying on them.

## New in 0.5.0

Tap the center of a page, then the three dots and Focus Mode. The default Pomodoro runs for 25 minutes with an optional 5-minute break. Other reading/break presets are 10/2, 45/10 and 60/15. Custom sessions allow 1–180 reading minutes and 1–60 break minutes.

The running timer is hidden by default. Choose a countdown or bottom line to see progress. Open Focus Mode again to pause, resume or stop. Leaving the reader or hiding the app pauses the timer. Tap the paused time to resume. A completion button lets you choose a break or continue reading without a timer. Sessions never restart automatically.

Ambience is generated offline. Optional sound, vibration and screen-awake settings depend on the device. Tamus follows your existing visit and motion preferences. Activity includes an expandable Focus section after you begin a session. Timed minutes count foreground session time, including partial sessions. Breaks are excluded. Average duration and forward page turns refer to completed sessions. Page turns count discrete forward gestures, not scrolling, page jumps or unique pages. Run node focus.test.cjs for an accelerated browser test.

## Changes in 0.4.1

Tamus is the smiling brown hippo on the launcher. Tamus waves, blinks, reads and celebrates with a hop. Dialogue appears in a speech bubble beside him. Tap his full-body character on Home to get a reading tip or let him pick a book from the shelf. His occasional visits can also celebrate a finished book or daily goal. He stays off reading pages.

In Library, open the three dots and choose Tamus visits. Sometimes allows up to two automatic visits per local day, Rarely allows one, and Off hides Tamus in the app. Manual visits do not count toward this limit. His responses and timing run locally without notifications, accounts or an AI service. Run node tamus.test.mjs to check the timing rules.

## Changes in 0.3.0

- In Search, choose Manga and enter a title. Choose a MangaDex release by language and group. Swipe right or tap the left edge to advance. Tap the center for chapter navigation. Chapters are now grouped by series. Online chapters require a connection unless saved offline.
- In paged mode pinch to zoom up to 5×, pan with one finger and tap the zoom percentage to reset. Double tap the center of an image page to zoom. Page turns pause while zoomed.
- Hold and drag over text, then choose Copy, Highlight or Note. Text-based PDF word positions are approximate. On image pages, mark an area instead. Convert scans using English OCR for selectable text.
- Manga search and online reading are powered by [MangaDex](https://mangadex.org/). Search queries, covers and image requests go to MangaDex servers. Hippo sends MangaDex@Home delivery reports including URL, status, bytes, cache status and timing. Streaming keeps a temporary page cache in memory. Saving offline stores the chosen chapter on this device. Credit goes to the groups listed on each chapter. Use only content you have permission to read. Group leaders can request removal via a repository issue with their group and affected chapter IDs. Follow the [MangaDex usage policy](https://api.mangadex.org/docs/). No ads or paid services.

## Changes in 0.2.0

- Drag an edge or a corner and hold to preview a fold. Pull back to cancel. Page-turn audio is enabled by default and can be toggled under Aa.
- Hold a word in paged text and drag to mark a passage. On an original PDF or comic, hold and drag a rectangle instead. Release to add an optional note. Open the pen icon to revisit saved marks.
- PDF backgrounds follow the selected paper. Grayscale images may also take on the paper tint. Original PDF layout is preserved.
- Activity shows today, the last week and the calendar. Expand All time for individual books.

## Start reading

- Open a cover. Swipe or tap either edge to turn. Tap the center to reveal the controls. Use Aa for type, paper, grain, animation, sound and haptics. Choose the three dots at the top of Library to switch themes. E Ink applies a grayscale theme and instant turns.
- Tap the three dots under a book for reading time, estimated time left, cover lookup, collection editing or PDF conversion. Read the original again from this menu.
- Tap + to import local PDF, EPUB, TXT or CBZ files. The 150 MB limit is an upper bound. Large books, image-heavy scans and conversion jobs may run out of memory. Choose automatic English OCR for scans or short text layers. Tap Read EPUB to open reflowable text or Save EPUB to device to keep an external copy. The reader menu shows your active format. Keep the original. Export is a basic text EPUB without complex formatting or embedded images.
- Use the reader menu for chapter links, saved places, exact-phrase highlights, notes and text search. Progress is approximate when type size changes. Image-only EPUB and DRM are unsupported.
- Activity squares show daily time with a three-minute inactivity cutoff. Tap a square to inspect books. Reading history and files live in this installation. Removing app data or uninstalling erases them.
- Online features send searches to Open Library, Gutendex, Wikimedia Commons or MangaDex on demand. Selected public-domain historical plates can be imported from Commons. You can also import authorized local CBZ and PDF files. Remote downloads depend on network, provider availability and CORS. Download in a browser and import locally if blocked.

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
