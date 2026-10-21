/*
 * Custom Actor Sheets for DnD5e (ApplicationV2 / ActorSheetV2)
 * Adapted from original module by NonchalantWombat
 */

const MODULE_ID = "nonchalantwombat-custom-dnd-sheets";
const FLAG_KEY = "customStyles";

const BANNER_CHOICES = {
  "banner-dark-hero.jpg": "Default",
  "custom": "-- Custom File Path --"
};

const DEFAULT_STYLES = {
  hueValue: 0,
  saturationValue: 100,
  frameHueValue: 0,
  frameSaturationValue: 100,
  headerHueValue: 0,
  headerSaturationValue: 100,
  buttonHueValue: 0,
  buttonSaturationValue: 100,
  cardHueValue: 0,
  cardSaturationValue: 100,
  backgroundImage: "banner-skull-dark.webp",
  customBackgroundPath: ""
};

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class HueRotateApp extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(actor, options = {}) {
    super(options);
    this.actor = actor;
  }

  static DEFAULT_OPTIONS = {
    id: "hue-rotate-app-{id}",
    classes: ["dnd5e-custom-sheet-dialog"],
    tag: "form",
    window: {
      title: "Customize Sheet Banner & UI Accents",
      icon: "fa-solid fa-palette",
      resizable: false
    },
    position: {
      width: 460,
      height: "auto"
    },
    actions: {
      browseImage: HueRotateApp.#onBrowseImage,
      resetDefaults: HueRotateApp.#onResetDefaults
    }
  };

  static PARTS = {
    form: {
      template: `modules/${MODULE_ID}/templates/hue-rotate.hbs`
    }
  };

  /* -------------------------------------------- */
  /*  Context & Rendering                         */
  /* -------------------------------------------- */

  async _prepareContext(options) {
    const saved = this.actor.getFlag(MODULE_ID, FLAG_KEY) ?? {};
    const styles = foundry.utils.mergeObject(DEFAULT_STYLES, saved, { inplace: false });

    return {
      ...styles,
      bannerChoices: BANNER_CHOICES,
      isCustom: styles.backgroundImage === "custom"
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);

    const html = this.element;
    const backgroundSelect = html.querySelector("#background-image-select");
    const customPathInput = html.querySelector("#custom-background-path");
    const customGroup = html.querySelector("#custom-banner-group");

    const sliderConfigs = [
      { id: "#hue-slider", display: "#hue-value", unit: "°", key: "hueValue" },
      { id: "#saturation-slider", display: "#saturation-value", unit: "%", key: "saturationValue" },
      { id: "#frame-hue-slider", display: "#frame-hue-value", unit: "°", key: "frameHueValue" },
      { id: "#frame-saturation-slider", display: "#frame-saturation-value", unit: "%", key: "frameSaturationValue" },
      { id: "#header-hue-slider", display: "#header-hue-value", unit: "°", key: "headerHueValue" },
      { id: "#header-saturation-slider", display: "#header-saturation-value", unit: "%", key: "headerSaturationValue" },
      { id: "#button-hue-slider", display: "#button-hue-value", unit: "°", key: "buttonHueValue" },
      { id: "#button-saturation-slider", display: "#button-saturation-value", unit: "%", key: "buttonSaturationValue" },
      { id: "#card-hue-slider", display: "#card-hue-value", unit: "°", key: "cardHueValue" },
      { id: "#card-saturation-slider", display: "#card-saturation-value", unit: "%", key: "cardSaturationValue" }
    ];

    const getFormValues = () => {
      const values = {
        backgroundImage: backgroundSelect.value,
        customBackgroundPath: customPathInput?.value?.trim() || ""
      };
      for (const cfg of sliderConfigs) {
        const el = html.querySelector(cfg.id);
        values[cfg.key] = Number(el?.value ?? DEFAULT_STYLES[cfg.key]);
      }
      return values;
    };

    for (const cfg of sliderConfigs) {
      const sliderEl = html.querySelector(cfg.id);
      const displayEl = html.querySelector(cfg.display);
      if (!sliderEl) continue;

      // Live 60fps preview on drag
      sliderEl.addEventListener("input", (event) => {
        if (displayEl) displayEl.textContent = `${event.target.value}${cfg.unit}`;
        HueRotateApp.applyFiltersToSheet(this.actor, getFormValues());
      });

      // Persist to Actor Flags on release
      sliderEl.addEventListener("change", () => {
        this.#saveFlags(getFormValues());
      });
    }

    backgroundSelect?.addEventListener("change", (event) => {
      const isCustom = event.target.value === "custom";
      if (customGroup) customGroup.style.display = isCustom ? "" : "none";
      const values = getFormValues();
      HueRotateApp.applyFiltersToSheet(this.actor, values);
      this.#saveFlags(values);
    });

    customPathInput?.addEventListener("change", () => {
      const values = getFormValues();
      HueRotateApp.applyFiltersToSheet(this.actor, values);
      this.#saveFlags(values);
    });
  }

  /* -------------------------------------------- */
  /*  Action Handlers & Helpers                   */
  /* -------------------------------------------- */

  static async #onBrowseImage(event, target) {
    const input = this.element.querySelector("#custom-background-path");
    const FilePickerClass = foundry.applications?.apps?.FilePicker?.implementation ?? FilePicker;

    const fp = new FilePickerClass({
      type: "image",
      current: input?.value || `modules/${MODULE_ID}/images/`,
      callback: async (path) => {
        if (input) input.value = path;
        const values = {
          hueValue: Number(this.element.querySelector("#hue-slider").value),
          saturationValue: Number(this.element.querySelector("#saturation-slider").value),
          frameHueValue: Number(this.element.querySelector("#frame-hue-slider").value),
          frameSaturationValue: Number(this.element.querySelector("#frame-saturation-slider").value),
          headerHueValue: Number(this.element.querySelector("#header-hue-slider").value),
          headerSaturationValue: Number(this.element.querySelector("#header-saturation-slider").value),
          buttonHueValue: Number(this.element.querySelector("#button-hue-slider").value),
          buttonSaturationValue: Number(this.element.querySelector("#button-saturation-slider").value),
          cardHueValue: Number(this.element.querySelector("#card-hue-slider").value),
          cardSaturationValue: Number(this.element.querySelector("#card-saturation-slider").value),
          backgroundImage: "custom",
          customBackgroundPath: path
        };
        HueRotateApp.applyFiltersToSheet(this.actor, values);
        await this.#saveFlags(values);
      }
    });
    return fp.browse();
  }

  static async #onResetDefaults(event, target) {
    await this.actor.unsetFlag(MODULE_ID, FLAG_KEY);
    HueRotateApp.clearFiltersFromSheet(this.actor);
    this.render();
  }

  async #saveFlags(values) {
    if (!this.actor.isOwner) return;
    await this.actor.setFlag(MODULE_ID, FLAG_KEY, values);
  }

  /* -------------------------------------------- */
  /*  Static Sheet Styling Methods                */
  /* -------------------------------------------- */

  static resolveBannerUrl(rawPath) {
    if (!rawPath) return "";
    if (/^(https?:|data:|blob:)/i.test(rawPath)) return rawPath;
    const routedPath = foundry.utils.getRoute(rawPath.replace(/^\/+/, ""));
    return new URL(routedPath, window.location.origin).href;
  }

  static computeShiftedGold(hueShift, satMultiplier) {
    const baseHue = 41;
    const baseSat = 18;
    const baseLight = 54;

    const newHue = (baseHue + Number(hueShift)) % 360;
    const newSat = Math.min(100, Math.max(0, Math.round(baseSat * (Number(satMultiplier) / 100))));
    return `hsl(${newHue}, ${newSat}%, ${baseLight}%)`;
  }

  static applyFiltersToSheet(actor, customStyles = null) {
    const sheetElement = actor?.sheet?.element;
    if (!sheetElement) return;

    const el = sheetElement instanceof HTMLElement ? sheetElement : sheetElement[0];
    if (!el) return;

    const styles = customStyles ?? actor.getFlag(MODULE_ID, FLAG_KEY);
    if (!styles) return;

    const {
      hueValue = DEFAULT_STYLES.hueValue,
      saturationValue = DEFAULT_STYLES.saturationValue,
      frameHueValue = DEFAULT_STYLES.frameHueValue,
      frameSaturationValue = DEFAULT_STYLES.frameSaturationValue,
      headerHueValue = DEFAULT_STYLES.headerHueValue,
      headerSaturationValue = DEFAULT_STYLES.headerSaturationValue,
      buttonHueValue = DEFAULT_STYLES.buttonHueValue,
      buttonSaturationValue = DEFAULT_STYLES.buttonSaturationValue,
      cardHueValue = DEFAULT_STYLES.cardHueValue,
      cardSaturationValue = DEFAULT_STYLES.cardSaturationValue,
      backgroundImage = DEFAULT_STYLES.backgroundImage,
      customBackgroundPath = ""
    } = styles;

    // 1. Banner Artwork
    const rawPath =
      backgroundImage === "custom" && customBackgroundPath
        ? customBackgroundPath
        : `modules/${MODULE_ID}/images/${backgroundImage}`;

    const absoluteUrl = HueRotateApp.resolveBannerUrl(rawPath);
    const cssUrlValue = `url("${absoluteUrl}")`;

    el.dataset.customBanner = "true";
    if (el.style.getPropertyValue("--custom-sheet-banner") !== cssUrlValue) {
      el.style.setProperty("--custom-sheet-banner", cssUrlValue);
    }
    el.style.setProperty("--custom-sheet-hue", `${hueValue}deg`);
    el.style.setProperty("--custom-sheet-saturation", `${saturationValue}%`);

    // 2. UI Group 1: Frames, Filigree & Stat Shields
    const hasFrameShift = Number(frameHueValue) !== 0 || Number(frameSaturationValue) !== 100;
    el.style.setProperty("--custom-frame-hue", `${frameHueValue}deg`);
    el.style.setProperty("--custom-frame-saturation", `${frameSaturationValue}%`);
    if (hasFrameShift) {
      el.dataset.customFrame = "true";
      el.style.setProperty(
        "--dnd5e-color-gold",
        HueRotateApp.computeShiftedGold(frameHueValue, frameSaturationValue)
      );
    } else {
      delete el.dataset.customFrame;
      el.style.removeProperty("--dnd5e-color-gold");
    }

    // 3. UI Group 2: Headers & Navigation Tabs
    const hasHeaderShift = Number(headerHueValue) !== 0 || Number(headerSaturationValue) !== 100;
    el.style.setProperty("--custom-header-hue", `${headerHueValue}deg`);
    el.style.setProperty("--custom-header-saturation", `${headerSaturationValue}%`);
    if (hasHeaderShift) {
      el.dataset.customHeader = "true";
    } else {
      delete el.dataset.customHeader;
    }

    // 4. UI Group 3: Buttons, Pips & Badges
    const hasButtonShift = Number(buttonHueValue) !== 0 || Number(buttonSaturationValue) !== 100;
    el.style.setProperty("--custom-button-hue", `${buttonHueValue}deg`);
    el.style.setProperty("--custom-button-saturation", `${buttonSaturationValue}%`);
    if (hasButtonShift) {
      el.dataset.customButton = "true";
    } else {
      delete el.dataset.customButton;
    }

    // 5. UI Group 4: Ability Score Cards
    const hasCardShift = Number(cardHueValue) !== 0 || Number(cardSaturationValue) !== 100;
    el.style.setProperty("--custom-card-hue", `${cardHueValue}deg`);
    el.style.setProperty("--custom-card-saturation", `${cardSaturationValue}%`);
    if (hasCardShift) {
      el.dataset.customCard = "true";
    } else {
      delete el.dataset.customCard;
    }
  }

  static clearFiltersFromSheet(actor) {
    const sheetElement = actor?.sheet?.element;
    if (!sheetElement) return;
    const el = sheetElement instanceof HTMLElement ? sheetElement : sheetElement[0];
    if (!el) return;

    delete el.dataset.customBanner;
    delete el.dataset.customFrame;
    delete el.dataset.customHeader;
    delete el.dataset.customButton;
    delete el.dataset.customCard;

    const props = [
      "--custom-sheet-banner",
      "--custom-sheet-hue",
      "--custom-sheet-saturation",
      "--custom-frame-hue",
      "--custom-frame-saturation",
      "--custom-header-hue",
      "--custom-header-saturation",
      "--custom-button-hue",
      "--custom-button-saturation",
      "--custom-card-hue",
      "--custom-card-saturation",
      "--dnd5e-color-gold"
    ];
    for (const prop of props) el.style.removeProperty(prop);
  }
}

/* -------------------------------------------- */
/*  Foundry Hooks (ApplicationV2 & Legacy)      */
/* -------------------------------------------- */

function onRenderSheet(app, element) {
  const actor = app.document ?? app.actor ?? app.object;
  if (!actor) return;

  const el = element instanceof HTMLElement ? element : element[0];
  if (!el) return;

  if (actor.getFlag(MODULE_ID, FLAG_KEY)) {
    HueRotateApp.applyFiltersToSheet(actor);
  }

  if (!actor.isOwner) return;

  const header = el.querySelector(".window-header");
  if (!header || header.querySelector(".hue-rotate-icon-btn")) return;

  const svgIconPath = HueRotateApp.resolveBannerUrl(`modules/${MODULE_ID}/images/paint-bucket.svg`);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "header-control hue-rotate-icon-btn";
  btn.title = "Customize Sheet Banner & UI Accents";
  btn.innerHTML = `<img src="${svgIconPath}" class="hue-rotate-icon" alt="Customize Banner">`;

  btn.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    new HueRotateApp(actor, { id: `hue-rotate-app-${actor.id}` }).render({ force: true });
  });

  const windowTitle = header.querySelector(".window-title");
  if (windowTitle) {
    windowTitle.after(btn);
  } else {
    header.prepend(btn);
  }
}

Hooks.on("renderActorSheetV2", (app, element, context, options) => {
  onRenderSheet(app, element);
});

Hooks.on("renderActorSheet", (app, html, data) => {
  onRenderSheet(app, html);
});