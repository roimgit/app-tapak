import { useEffect } from "react";

interface GoogleTranslateWindow extends Window {
  google?: {
    translate?: {
      TranslateElement?: new (
        options: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
        elementId: string
      ) => unknown;
    };
  };
  googleTranslateElementInit?: () => void;
}

const SCRIPT_ID = "tapak-gt-script";
const CONTAINER_ID = "google_translate_element";
const BANNER_SELECTOR =
  "iframe.goog-te-banner-frame, .goog-te-banner-frame.skiptranslate, .VIpgJd-ZVi9od-ORHb-OEVmcd, body > .skiptranslate";

function hideGoogleTranslateBanner() {
  if (document.body.style.top && document.body.style.top !== "0px") {
    document.body.style.top = "0px";
  }
  document.querySelectorAll<HTMLElement>(BANNER_SELECTOR).forEach((el) => {
    el.style.setProperty("display", "none", "important");
    el.style.setProperty("visibility", "hidden", "important");
    el.style.setProperty("height", "0", "important");
  });
}

export default function GoogleTranslateWidget() {
  useEffect(() => {
    const win = window as GoogleTranslateWindow;
    const initWidget = () => {
      const container = document.getElementById(CONTAINER_ID);
      const Ctor = win.google?.translate?.TranslateElement;
      if (!Ctor || !container || container.childElementCount > 0) return;
      new Ctor({ pageLanguage: "id", includedLanguages: "id,en,ko", autoDisplay: false }, CONTAINER_ID);
      hideGoogleTranslateBanner();
    };

    if (win.google?.translate?.TranslateElement) {
      initWidget();
    } else {
      win.googleTranslateElementInit = initWidget;
      if (!document.getElementById(SCRIPT_ID)) {
        const script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
        script.async = true;
        document.body.appendChild(script);
      }
    }

    hideGoogleTranslateBanner();
    const observer = new MutationObserver(hideGoogleTranslateBanner);
    observer.observe(document.body, { attributes: true, attributeFilter: ["style"], childList: true });
    return () => observer.disconnect();
  }, []);

  return <div id={CONTAINER_ID} aria-hidden="true" className="tapak-gt-hidden" />;
}
