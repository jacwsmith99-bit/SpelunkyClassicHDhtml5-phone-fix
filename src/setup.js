window.onresize = (e) => {ensureAspectRatio()};

const CHANGE_ASPECT_RATIO = true;

// (Electron & PWA) Prevent exit from fullscreen after Esc pressed
if (navigator.keyboard && navigator.keyboard.lock){
    navigator.keyboard.lock(['Escape'])
}

var isStandalone = !window.matchMedia("(display-mode: browser)").matches
        || navigator.userAgent.toLowerCase().indexOf("electron") > -1;
var bodyElement = document.getElementsByTagName("body")[0];
var spinnerElement = document.getElementById("spinner");
var canvasElement = document.getElementById("canvas");

var startingHeight, startingWidth;
var startingAspect;

var Module = {
    print: (function () {
        var element = document.getElementById("output");
        if (element) element.value = ""; // clear browser cache
        return function (text) {
            if (arguments.length > 1)
              text = Array.prototype.slice.call(arguments).join(" ");
            console.log(text);
            // It seems that this text ensures game is loaded.
            if (text === "Entering main loop.") {
              spinnerElement.style.display = "none";
              ensureAspectRatio();
            } else if (text === "###game_end###0") {
                if (isStandalone) {
                    window.close();
                } else {
                    location.reload();
                }
            }
        };
    })(),

    printErr: function (text) {
        if (arguments.length > 1)
            text = Array.prototype.slice.call(arguments).join(" ");
        console.error(text);
    },

    canvas: (function () {
        var canvas = document.getElementById("canvas");
        return canvas;
    })(),
};

var g_pWadLoadCallback = undefined;
function setWadLoadCallback( _wadLoadCallback )
{
    g_pWadLoadCallback = _wadLoadCallback;
}

var g_pAddAsyncMethod = -1;

function setAddAsyncMethod( asyncMethod )
{
    g_pAddAsyncMethod = asyncMethod;
}

var g_pJSExceptionHandler = undefined;

function setJSExceptionHandler( exceptionHandler )
{
    if (typeof exceptionHandler == "function") {
        g_pJSExceptionHandler = exceptionHandler;
    }
}

function hasJSExceptionHandler()
{
    return (g_pJSExceptionHandler != undefined) && (typeof g_pJSExceptionHandler == "function");
}

function doJSExceptionHandler( exceptionJSON )
{
    if (typeof g_pJSExceptionHandler == "function") {
        var exception = JSON.parse( exceptionJSON );
        g_pJSExceptionHandler( exception );
    }
}

function manifestFiles()
{
    return ["runner.data",
            "runner.js",
            "runner.wasm",
            "game.unx"].join( ";");
}

function manifestFilesMD5()
{
    return ["967a9b55bb89ac19446dfa3ef86e7742",
            "e326eaa5b8c4615cc473610459395225",
            "e8f1e8db8cf996f8715a6f2164c2e44e",
            "42c41e4d68403d680a94527a93e9d33a"];
}

function onGameSetWindowSize(width,height)
{
      console.log("Window size set to width: " + width + ", height: " + height);
      startingHeight = height;
      startingWidth = width;
      startingAspect = startingWidth / startingHeight;
}

function ensureAspectRatio() {
    if (canvasElement === undefined) {
        return;
    }

    if (!CHANGE_ASPECT_RATIO) {
        return;
    }

    if (startingHeight === undefined || startingWidth === undefined) {
    return;

    }

    canvasElement.classList.add("active");

    const maxWidth = window.innerWidth;
    const maxHeight = window.innerHeight;
    var newHeight, newWidth;

    // Find the limiting dimension.
    var heightQuotient = startingHeight / maxHeight;
    var widthQuotient = startingWidth / maxWidth;

    if (heightQuotient > widthQuotient) {
        // Max out on height.
        newHeight = maxHeight;
        newWidth = newHeight * startingAspect;
    } else {
        // Max out on width.
        newWidth = maxWidth;
        newHeight = newWidth / startingAspect;
    }
    
    canvasElement.style.setProperty("height", newHeight + "px", "important");
canvasElement.style.setProperty("width", newWidth + "px", "important");
}


/*
 * iPhone canvas diagnostics: append ?canvasDebug=1 to the game URL to show
 * viewport, canvas and display dimensions. No game data or engine changes.
 * Tap the diagnostic box to copy its current readings.
 */
(function installCanvasDiagnostics() {
    if (new URLSearchParams(window.location.search).get("canvasDebug") !== "1") {
        return;
    }

    function start() {
        if (!document.body) {
            window.addEventListener("DOMContentLoaded", start, { once: true });
            return;
        }

        var panel = document.createElement("pre");
        panel.id = "canvas-diagnostics";
        panel.setAttribute("role", "status");
        panel.title = "Tap to copy canvas readings";
        Object.assign(panel.style, {
            position: "fixed",
            top: "max(8px, env(safe-area-inset-top))",
            left: "max(8px, env(safe-area-inset-left))",
            zIndex: "2147483647",
            maxWidth: "min(76vw, 430px)",
            maxHeight: "65vh",
            overflow: "auto",
            margin: "0",
            padding: "8px",
            border: "1px solid #e0c481",
            borderRadius: "4px",
            background: "rgba(0, 0, 0, .87)",
            color: "#fff1bc",
            font: "11px/1.4 monospace",
            whiteSpace: "pre-wrap",
            userSelect: "text",
            WebkitUserSelect: "text",
            pointerEvents: "auto"
        });
        document.body.appendChild(panel);

        function update() {
            var canvas = document.getElementById("canvas");
            var rect = canvas && canvas.getBoundingClientRect();
            var styles = canvas && window.getComputedStyle(canvas);
            var vv = window.visualViewport;
            var data = [
                "CANVAS DEBUG (tap to copy)",
                "window: " + innerWidth + " x " + innerHeight,
                "visualViewport: " + (vv ? vv.width.toFixed(1) + " x " + vv.height.toFixed(1) + " @ " + vv.scale.toFixed(2) : "unavailable"),
                "screen: " + screen.width + " x " + screen.height,
                "DPR: " + devicePixelRatio + " | orientation: " + screen.orientation?.type,
                "standalone: " + (navigator.standalone === true || matchMedia("(display-mode: standalone)").matches),
                "game target: " + (typeof startingWidth !== "undefined" ? startingWidth : "?") + " x " + (typeof startingHeight !== "undefined" ? startingHeight : "?"),
                "canvas buffer: " + (canvas ? canvas.width + " x " + canvas.height : "missing"),
                "canvas CSS: " + (styles ? styles.width + " x " + styles.height : "missing"),
                "canvas inline: " + (canvas ? (canvas.style.width || "none") + " x " + (canvas.style.height || "none") : "missing"),
                "canvas rect: " + (rect ? rect.width.toFixed(1) + " x " + rect.height.toFixed(1) : "missing"),
                "canvas offset: " + (rect ? rect.left.toFixed(1) + ", " + rect.top.toFixed(1) : "missing"),
                "active class: " + (canvas && canvas.classList.contains("active")),
                "Tap to copy / screenshot"
            ];
            panel.textContent = data.join("\n");
        }

        panel.addEventListener("click", function() {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(panel.textContent).catch(function() {});
            }
        });
        window.addEventListener("resize", update);
        if (window.visualViewport) {
            window.visualViewport.addEventListener("resize", update);
        }
        window.addEventListener("orientationchange", update);
        document.addEventListener("visibilitychange", update);
        update();
        // The GameMaker runner can resize after load, so sample repeatedly.
        setInterval(update, 500);
    }

    start();
})();
