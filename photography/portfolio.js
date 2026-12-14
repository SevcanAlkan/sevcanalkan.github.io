(function () {
    document.documentElement.classList.add("has-js");

    const mobileQuery = window.matchMedia("(max-width: 960px)");
    const feedUrl = "https://api.flickr.com/services/feeds/photoset.gne";
    let requestCount = 0;

    function setupIcons() {
        // Lucide icons (ISC license): https://lucide.dev/license
        const icons = {
            menu: '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12h16M4 6h16M4 18h16"/></svg>',
            close: '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
            previous:
                '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
            next: '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
            grid: '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
        };
        const menuButton = document.querySelector(".mobile-menu-button");
        const closeButton = document.querySelector(".mobile-menu-close");

        if (menuButton) {
            menuButton.innerHTML = icons.menu + "<span>Collections</span>";
            menuButton.title = "Open collections";
        }
        if (closeButton) {
            closeButton.innerHTML = icons.close;
            closeButton.title = "Close collections";
        }
        document.querySelectorAll(".viewer-previous").forEach(function (button) {
            button.innerHTML = icons.previous;
            button.title = button.getAttribute("aria-label") || "Previous";
        });
        document.querySelectorAll(".viewer-next").forEach(function (button) {
            button.innerHTML = icons.next;
            button.title = button.getAttribute("aria-label") || "Next";
        });
        document.querySelectorAll(".thumb-toggle").forEach(function (button) {
            button.innerHTML = icons.grid;
            button.setAttribute("aria-label", "Show thumbnails");
            button.title = "Show thumbnails";
        });
    }

    function setupMenu() {
        const opener = document.querySelector(".mobile-menu-button");
        const drawer = document.querySelector(".nav-drawer");
        const closer = document.querySelector(".mobile-menu-close");
        const background = Array.from(
            document.querySelectorAll("main, .portfolio-footer, .portfolio-brand, .mobile-menu-button"),
        );

        if (!opener || !drawer || !closer) {
            return;
        }

        let lastFocus = null;

        function isOpen() {
            return mobileQuery.matches && drawer.classList.contains("is-open");
        }

        function setBackgroundInert(inert) {
            background.forEach(function (element) {
                element.inert = inert;
            });
        }

        function closeMenu(options) {
            const restoreFocus = !options || options.restoreFocus !== false;

            drawer.classList.remove("is-open");
            drawer.removeAttribute("role");
            drawer.removeAttribute("aria-modal");
            opener.setAttribute("aria-expanded", "false");
            document.body.classList.remove("is-menu-open");
            setBackgroundInert(false);

            if (restoreFocus && mobileQuery.matches && lastFocus) {
                lastFocus.focus();
            }
        }

        function openMenu() {
            if (!mobileQuery.matches) {
                return;
            }

            lastFocus = document.activeElement;
            drawer.classList.add("is-open");
            drawer.setAttribute("role", "dialog");
            drawer.setAttribute("aria-label", "Collections");
            drawer.setAttribute("aria-modal", "true");
            opener.setAttribute("aria-expanded", "true");
            document.body.classList.add("is-menu-open");
            setBackgroundInert(true);
            closer.focus();
        }

        opener.addEventListener("click", openMenu);
        closer.addEventListener("click", function () {
            closeMenu();
        });
        drawer.addEventListener("click", function (event) {
            if (isOpen() && event.target.closest("a")) {
                closeMenu({ restoreFocus: false });
            }
        });
        drawer.addEventListener("keydown", function (event) {
            if (!isOpen()) {
                return;
            }

            if (event.key === "Escape") {
                event.preventDefault();
                closeMenu();
                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const focusable = Array.from(drawer.querySelectorAll("a[href], button:not([disabled])"));
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });

        function handleBreakpointChange() {
            if (!mobileQuery.matches) {
                const closeHadFocus = document.activeElement === closer;
                closeMenu({ restoreFocus: false });
                lastFocus = null;
                if (closeHadFocus) {
                    drawer.querySelector('a[aria-current="page"], a[href]').focus();
                }
            }
        }

        if (typeof mobileQuery.addEventListener === "function") {
            mobileQuery.addEventListener("change", handleBreakpointChange);
        } else {
            mobileQuery.addListener(handleBreakpointChange);
        }
    }

    function sizedImage(url, suffix) {
        return url.replace(/_[a-z0-9]+(?=\.[a-z]+(?:\?|$))/i, "_" + suffix);
    }

    function photoSources(item) {
        const original = item && item.media && item.media.m ? item.media.m : "";
        const sources = original
            ? [sizedImage(original, "k"), sizedImage(original, "h"), sizedImage(original, "b"), original]
            : [];

        return sources.filter(function (source, index) {
            return source && sources.indexOf(source) === index;
        });
    }

    function loadUsableImage(sources, onSuccess, onFailure) {
        let index = 0;
        const candidate = new Image();
        let finished = false;
        const timeoutId = window.setTimeout(function () {
            finish(onFailure);
        }, 15000);

        function finish(handler, source) {
            if (finished) {
                return;
            }
            finished = true;
            window.clearTimeout(timeoutId);
            candidate.onload = null;
            candidate.onerror = null;
            handler(source);
        }

        function tryNext() {
            if (index >= sources.length) {
                finish(onFailure);
                return;
            }

            candidate.src = sources[index];
            index += 1;
        }

        candidate.onload = function () {
            finish(onSuccess, candidate.src);
        };
        candidate.onerror = tryNext;
        tryNext();
        return function () {
            finish(function () {});
            candidate.removeAttribute("src");
        };
    }

    function loadFeed(albumId, onSuccess, onFailure) {
        const callbackName = "portfolioFeed" + Date.now() + "_" + ++requestCount;
        const script = document.createElement("script");
        let finished = false;
        let timeoutId;

        function finish(handler, value, preserveCallback) {
            if (finished) {
                return;
            }

            finished = true;
            window.clearTimeout(timeoutId);
            script.remove();
            if (preserveCallback) {
                // Removing a JSONP script does not always stop a late response.
                window[callbackName] = function () {};
            } else {
                delete window[callbackName];
            }
            handler(value);
        }

        window[callbackName] = function (feed) {
            finish(onSuccess, feed);
        };
        script.src =
            feedUrl +
            "?nsid=199418410@N04&set=" +
            encodeURIComponent(albumId) +
            "&lang=en-us&format=json&jsoncallback=" +
            encodeURIComponent(callbackName);
        script.addEventListener("error", function () {
            finish(onFailure, null, true);
        });
        script.async = true;
        timeoutId = window.setTimeout(function () {
            finish(onFailure, null, true);
        }, 12000);
        document.body.appendChild(script);
    }

    function setupViewer() {
        const shell = document.querySelector(".series-shell");

        if (!shell) {
            return;
        }

        const image = shell.querySelector(".viewer-image");
        const caption = shell.querySelector(".viewer-caption");
        const count = shell.querySelector(".viewer-count");
        const previous = shell.querySelector(".viewer-previous");
        const next = shell.querySelector(".viewer-next");
        const toggle = shell.querySelector(".thumb-toggle");
        const tray = shell.querySelector(".thumbnail-tray");
        const frame = shell.querySelector(".viewer-frame");
        const feedStatus = shell.querySelector(".series-status");
        const status = shell.querySelector(".viewer-message") || document.createElement("p");
        const position = document.createElement("div");
        const albumId = document.body.dataset.flickrAlbum;
        const albumUrl = document.body.dataset.albumUrl || "/photography/";
        const seriesTitle = document.body.dataset.seriesTitle || "Photography";
        const limit = Number.parseInt(document.body.dataset.photoLimit || "24", 10);
        const isSelectedWork = shell.classList.contains("selected-work");
        if (tray && toggle) {
            tray.id = "viewerThumbnails";
            toggle.setAttribute("aria-controls", tray.id);
        }
        let items = [{ title: image.alt, link: albumUrl, media: { m: image.currentSrc || image.src } }];
        let activeIndex = 0;
        let renderGeneration = 0;
        let cancelImageLoad = null;

        status.classList.add("viewer-message");
        status.setAttribute("aria-live", "polite");
        status.hidden = true;
        frame.appendChild(status);
        position.className = "viewer-position";
        position.setAttribute("role", "status");
        position.setAttribute("aria-live", "polite");
        position.setAttribute("aria-atomic", "true");
        caption.insertAdjacentElement("afterend", position);
        if (feedStatus) {
            feedStatus.setAttribute("role", "status");
        }

        if (isSelectedWork) {
            items = Array.from(tray.querySelectorAll("button")).map(function (button) {
                return {
                    title: button.dataset.title,
                    link: button.dataset.href,
                    media: { m: button.dataset.src },
                };
            });
        }

        function setStatus(message, destination) {
            if (!status) {
                return;
            }

            status.textContent = message;
            if (destination) {
                status.appendChild(document.createTextNode(" "));
                const link = document.createElement("a");
                link.href = destination;
                link.textContent = isSelectedWork ? "View collection" : "View on Flickr";
                if (!isSelectedWork) {
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                }
                status.appendChild(link);
            }
            status.hidden = !message;
        }

        function updateText(item, label) {
            if (isSelectedWork) {
                shell.querySelector("h1").textContent = label;
                caption.textContent = label + " · ";
                const link = document.createElement("a");
                link.href = item.link;
                link.textContent = "View collection";
                caption.appendChild(link);
            } else {
                caption.textContent = label;
            }

            if (count) {
                count.textContent = activeIndex + 1 + " / " + items.length;
            }
            position.setAttribute("aria-label", "Image " + (activeIndex + 1) + " of " + items.length);
            position.replaceChildren();
            items.forEach(function (_item, index) {
                const number = document.createElement("span");

                number.textContent = String(index + 1);
                number.setAttribute("aria-hidden", "true");
                if (index === activeIndex) {
                    number.setAttribute("aria-current", "true");
                }
                position.appendChild(number);
            });
            if (tray) {
                Array.from(tray.children).forEach(function (button, index) {
                    button.setAttribute("aria-current", String(index === activeIndex));
                });
            }
        }

        function render() {
            const generation = ++renderGeneration;
            const item = items[activeIndex];
            const label = (item.title || "").trim() || seriesTitle + " photograph by Sevcan Alkan";
            const sources = photoSources(item);

            if (cancelImageLoad) {
                cancelImageLoad();
            }
            updateText(item, label);
            setStatus("Loading photograph…");
            frame.setAttribute("aria-busy", "true");
            cancelImageLoad = loadUsableImage(
                sources,
                function (source) {
                    if (generation !== renderGeneration) {
                        return;
                    }

                    image.src = source;
                    image.alt = label;
                    image.hidden = false;
                    frame.setAttribute("aria-busy", "false");
                    setStatus("");
                },
                function () {
                    if (generation !== renderGeneration) {
                        return;
                    }

                    const destination = isSelectedWork ? item.link : albumUrl;
                    image.hidden = true;
                    frame.setAttribute("aria-busy", "false");
                    setStatus("This photograph is unavailable.", destination);
                },
            );
        }

        function move(step) {
            if (items.length === 0) {
                return;
            }

            activeIndex = ((activeIndex + step) % items.length + items.length) % items.length;
            render();
        }

        function bindThumbnailButtons() {
            if (!tray) {
                return;
            }

            Array.from(tray.querySelectorAll("button")).forEach(function (button, index) {
                button.type = "button";
                button.setAttribute("aria-label", "Show " + (items[index].title || "photograph " + (index + 1)));
                button.addEventListener("click", function () {
                    activeIndex = index;
                    render();
                });
            });
        }

        if (previous) {
            previous.addEventListener("click", function () {
                move(-1);
            });
        }
        if (next) {
            next.addEventListener("click", function () {
                move(1);
            });
        }
        if (toggle && tray) {
            toggle.addEventListener("click", function () {
                const opening = tray.hidden;
                tray.hidden = !opening;
                toggle.setAttribute("aria-expanded", String(opening));
                toggle.setAttribute("aria-label", opening ? "Hide thumbnails" : "Show thumbnails");
                toggle.title = opening ? "Hide thumbnails" : "Show thumbnails";
            });
        }
        document.addEventListener("keydown", function (event) {
            const target = event.target;
            const isEditable =
                target &&
                ((typeof target.matches === "function" && target.matches("input, textarea, select")) ||
                    target.isContentEditable);

            if (
                event.defaultPrevented ||
                event.isComposing ||
                event.altKey ||
                event.ctrlKey ||
                event.metaKey ||
                isEditable
            ) {
                return;
            }
            if (event.key === "ArrowLeft") {
                event.preventDefault();
                move(-1);
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                move(1);
            }
        });

        let touchStartX = 0;
        let touchStartY = 0;
        frame.addEventListener(
            "touchstart",
            function (event) {
                touchStartX = event.changedTouches[0].clientX;
                touchStartY = event.changedTouches[0].clientY;
            },
            { passive: true },
        );
        frame.addEventListener(
            "touchend",
            function (event) {
                const delta = event.changedTouches[0].clientX - touchStartX;
                const verticalDelta = event.changedTouches[0].clientY - touchStartY;

                if (Math.abs(delta) > 50 && Math.abs(delta) > Math.abs(verticalDelta) * 1.5) {
                    move(delta > 0 ? -1 : 1);
                }
            },
            { passive: true },
        );

        bindThumbnailButtons();
        render();

        if (!albumId) {
            return;
        }

        loadFeed(
            albumId,
            function (feed) {
                const photos = feed && Array.isArray(feed.items) ? feed.items.slice(0, limit) : [];

                if (photos.length === 0) {
                    feedStatus.hidden = false;
                    return;
                }

                items = photos;
                activeIndex = 0;
                if (tray) {
                    tray.innerHTML = "";
                    items.forEach(function (item, index) {
                        const button = document.createElement("button");
                        const thumbnail = document.createElement("img");
                        const source = item.media && item.media.m;

                        button.type = "button";
                        button.setAttribute("aria-label", "Show photograph " + (index + 1));
                        thumbnail.alt = "";
                        thumbnail.loading = "lazy";
                        if (source) {
                            thumbnail.onerror = function () {
                                thumbnail.onerror = null;
                                thumbnail.src = source;
                            };
                            thumbnail.src = sizedImage(source, "q");
                        }
                        button.appendChild(thumbnail);
                        tray.appendChild(button);
                    });
                }
                bindThumbnailButtons();
                feedStatus.hidden = true;
                render();
            },
            function () {
                feedStatus.hidden = false;
            },
        );
    }

    function setupLegacyHashes() {
        const shell = document.querySelector(".selected-work");

        if (!shell) {
            return;
        }

        const hashes = [
            "topic-a1-motor-park",
            "topic-red-bull-showrun",
            "topic-plane-spotting",
            "topic-boeing-787",
            "topic-bias-2025",
            "topic-bus-spotting",
            "topic-train-spotting",
            "topic-animals",
            "topic-landscape",
            "topic-space",
            "topic-architecture",
            "topic-analog",
        ];

        function applyHash() {
            if (window.location.hash === "#work") {
                shell.focus({ preventScroll: true });
                shell.scrollIntoView({ block: "start" });
                return;
            }

            const index = hashes.indexOf(window.location.hash.slice(1));
            const button = shell.querySelectorAll(".thumbnail-tray button")[index];

            if (button) {
                button.click();
                shell.focus({ preventScroll: true });
                shell.scrollIntoView({ block: "start" });
            }
        }

        applyHash();
        window.addEventListener("hashchange", applyHash);
    }

    setupIcons();
    setupMenu();
    setupViewer();
    setupLegacyHashes();
})();
