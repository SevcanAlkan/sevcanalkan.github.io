# Photography redesign plan

Status: implemented locally and reviewed; not committed or published.
Reviewed: 2026-12-14.

## Implementation review

- Implemented by the requested GPT-5.6 sol agent, with an independent parent code and browser review and follow-up fixes.
- Updated the landing page, all twelve album pages, About, Licensing, and Contact with the collection navigation and white photo presentation. Kept the equipment recovery workflow separate.
- Added selected-work and album viewers with thumbnails, keyboard navigation, touch handling, explicit loading/error states, and existing Flickr feed integration.
- Corrected thumbnail selection, mobile dialog focus and resize handling, stale image completions, feed error persistence, image failure presentation, and legacy topic links during review.
- Twelve focused DOM regression checks passed, covering collection selection, stale/failed/timed-out images, empty/late feeds, album counts, thumbnail disclosure, keyboard behavior, mobile focus/resize, and legacy hash selection.
- Browser review covered desktop at 1280 x 720, sidebar breakpoint at 961px, mobile at 390 x 844 and 320 x 740, landscape at 844 x 390, and ultrawide at 3440 x 1440. Reviewed landing/album interactions, About, Contact, and equipment recovery. A temporary script-free landing fixture verified the no-JavaScript navigation fallback and was removed afterward.
- The tests used temporary dependencies under /private/tmp/photography-review; no runtime package dependencies or build system were added to this static website.
- Physical-device touch interaction, a full browser matrix, and 200% zoom remain unverified. Every album's structure and metadata were checked; live Flickr contents were sampled through A1 Motor Park rather than exhaustively browsing every photo.

## Goal

Make the available photography categories immediately discoverable and let visitors switch directly between collections. Adopt the white canvas, persistent text navigation, restrained typography, and large uncropped photographs of https://benthomas.co/ while retaining Sevcan Alkan's identity and existing collection URLs.

## Review findings

Reviewed Ben Thomas's live desktop landing page, the three supplied reference screenshots, the live photography landing page at desktop and 390 x 844, the A1 Motor Park album, and the local HTML/CSS/JavaScript. Other album layouts were not individually browser-tested. Ben's mobile interaction was not verified.

1. The landing page spends 88svh on an introduction (82svh on mobile) before the work. Neither photographs nor a category overview are visible in the initial mobile viewport.
2. The desktop topic navigation is concealed behind a narrow, visually unlabelled edge handle. Its labels use vertical text at 9-10px and disappear on timers. This makes the primary browsing action difficult to discover and scan.
3. At widths of 760px and below, the topic rail is hidden without a replacement. Visitors must scroll through twelve large collection panels across five groups.
4. Topic links scroll to panels rather than opening albums directly. Album pages do not retain the topic navigation; switching to an arbitrary collection requires returning to the index.
5. Ben's desktop layout makes the photograph and collection list available together. The supplied screenshots show indented subcollections and a separate group of information links. Those are the most useful patterns to carry across.

Evidence: photography/index.html; photography/portfolio.css (.home-hero, .work-panel, .topic-rail, and mobile rules); photography/portfolio.js (setupTopicRail); photography/motorsports/a1-motor-park/index.html.

## Proposed experience

### Desktop shell

- Use a pure white canvas, near-black text, and generous empty space around photographs. Remove image-darkening overlays and oversized introduction blocks from the browsing experience.
- Place a persistent 240-280px navigation column on the left, with approximately 32px outer spacing. Size the image area from the remaining space, rather than reproducing the extremely wide gap in the ultrawide reference screenshot.
- Put "Sevcan Alkan" prominently at the top, with a small "Photography" label. Use the existing Inter family, adding a stronger name weight if needed. Keep text sizes fixed in rem, letter spacing zero, and allow long labels to wrap.
- Show "Selected work", then five category headings with indented collection links. Keep all twelve collection links visible by default; do not make discovery depend on hover or expansion. Allow the navigation column to scroll on short screens.
- Use a clear active link with weight and underline, plus aria-current="page". Avoid using pale grey alone to communicate selection.
- Separate About, Licensing, and Contact from collections. Equipment information already lives on About; the Equipment URL redirects to a noindex lost-equipment recovery page and must not become a public navigation item. Retain the existing social destinations in a quieter footer area and provide a secondary link back to the main website.
- Reuse this navigation on landing, album, and photography information pages so visitors always have a direct route to another collection.

### Collection hierarchy

Preserve the current order, labels, and URLs. Category headings group links; they do not imply new category landing routes.

| Category | Direct collection links |
| --- | --- |
| Motorsport | A1 Motor Park; Red Bull Showrun |
| Aviation | Plane Spotting; Boeing 787 Dreamliner; BIAS 2025 |
| Transport | Bus Spotting; Train Spotting |
| Nature & Sky | Animals; Landscape; Space |
| Visual Studies | Architecture; Analog Photography |

### Photography landing page

- Replace the large name introduction and twelve full-height panels with the shared navigation and a "Selected work" viewer.
- Initially use one existing cover per collection, in the current collection order, with A1 Motor Park first. This provides a concrete starting selection; final editorial image choices can be adjusted independently.
- Show one large, uncropped photograph with its collection name and a direct album link beneath it. The sidebar links also open albums directly.
- Provide previous/next icon buttons, a current/total count, and a thumbnail toggle. Do not autoplay. Keep controls outside the image and avoid a long row of tiny dots.
- Let the name and photograph appear immediately. Keep a small thumbnail preview below the main viewer where space permits so the page indicates additional work.
- Use stable initial covers on this overview. Do not issue twelve live album feed requests merely to replace twelve cover images on every visit.

### Album pages

- Retain each existing album URL and page metadata. Open directly to its photographs inside the same shell, with the current collection highlighted.
- Replace the full-screen cropped cover and overlaid heading with a contained image viewer and compact collection title/caption.
- Add previous/next photo controls, an image count, and a thumbnail view for scanning larger collections. Clicking a thumbnail changes the active photograph; photo navigation must not change the selected collection.
- Support keyboard arrows when the viewer is focused, touch swipes, and accessible icon labels. Keep touch buttons available as an alternative to swiping.
- Preserve native aspect ratios using contain sizing and reserve viewer space while images load. Portrait and landscape images must fit without overlapping navigation or controls.
- Move existing location and subject information below the viewer or into an "About this series" disclosure. Retain useful content and the explicit "View on Flickr" link.
- Keep visitors on the website while browsing photographs; Flickr remains an explicit external action.
- Reuse existing album feed IDs and fallback behavior. Request only the active album. Preload at most adjacent viewer images and lazy-load thumbnails.
- Derive the viewer count from images actually returned. The current feed rendering applies a page-specific limit, normally 24; do not imply that this necessarily represents the complete Flickr album.

### Mobile and narrow tablets

- Replace the sidebar with a compact persistent header containing the name and a visible "Collections" menu control. Include a menu icon with the label.
- Show the current collection name and photograph immediately below the header. Avoid an introductory screen before the work.
- Opening Collections reveals the same grouped list with all collection links exposed. Use a full-height white sheet with its own scrolling and an obvious close control.
- Implement focus containment, Escape dismissal, background scroll locking, and focus restoration to the opener. Selecting a link navigates to the album and closes the menu.
- Give interactive controls at least 44px touch targets. Long names wrap without colliding with adjacent controls. Keep the menu accessible when the phone is rotated or browser text is enlarged.
- Start with a proposed 960px sidebar breakpoint and adjust based on the actual width needed by the navigation and photograph. Verify both sides of the breakpoint.

## Implementation sequence

1. Build the shared navigation markup and responsive white shell in photography/portfolio.css. Apply it first to photography/index.html and the A1 Motor Park album. Remove the old rail and its reveal/hide behavior from photography/portfolio.js as the new navigation takes over.
2. Replace the landing panels with selected-work markup and progressively enhanced viewer controls. Keep real HTML links and a visible initial image usable before JavaScript runs.
3. Adapt the existing Flickr rendering to the album viewer, thumbnails, and explicit loading/empty/error states. A failed feed must leave the fallback photograph, collection navigation, and Flickr link usable.
4. Roll the verified shell and album presentation across all twelve albums and the public photography information pages. Preserve the focused lost-equipment recovery workflow and its redirects/aliases, including query/hash handling. Use root-relative photography links to avoid nesting errors. Keep the static HTML/CSS/JavaScript architecture; a framework migration is unnecessary.
5. Preserve canonical URLs, social metadata, headings, alt text, and all existing album links. Retain or map existing #work and #topic-* landing links to meaningful overview/album destinations. Check sitemap changes only if routes actually change.
6. Validate the completed experience locally before publishing. The root website and application pages are outside this redesign's scope.

Navigation should remain available in server-delivered HTML. Follow the repository's static-page pattern initially; avoid requiring JavaScript to create the only collection links or adding a build system solely to share navigation markup.

## Acceptance checks

- At 1280 x 720 and 1440 x 900, visitors can see category headings and collection links alongside a photograph without opening a menu. Short screens can scroll the sidebar without losing access to its last links.
- At 390 x 844, the first viewport includes the identity, Collections control, current collection/selected-work context, and a photograph. Test 320px width and landscape orientation too.
- Every collection is one direct link away on desktop and two taps away on mobile, including from another album or an information page.
- Test all twelve collection destinations, active states, browser Back/Forward, direct URL loading, existing hash links, and footer/information links.
- Verify portrait and landscape images, thumbnail selection, previous/next behavior at boundaries, image counts, keyboard focus, touch input, and reduced motion. Controls must not move when an image changes or loads.
- Check desktop, mobile, and ultrawide screenshots for excessive empty space, cropping, overlap, broken media, or unreadable labels. Check 200% zoom.
- Test a failed/empty Flickr response, failed image sources, and JavaScript disabled. Navigation and a useful fallback remain available; errors must not trap the visitor in an empty viewer.
- Confirm the landing page no longer fetches every album, only necessary images load eagerly, and there are no new console errors or layout shifts caused by the viewer.

## Recommended decision

Use Ben Thomas's persistent collection navigation and quiet image presentation as the foundation. The primary release should include both the index and album navigation: changing only the index would leave the collection-switching problem unresolved inside albums. The proposed selected-work viewer gives the photography root its own purpose while preserving all existing album destinations.
