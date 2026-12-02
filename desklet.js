const St = imports.gi.St;
const Clutter = imports.gi.Clutter;
const Pango = imports.gi.Pango;
const Gio = imports.gi.Gio;
const Desklet = imports.ui.desklet;
const GLib = imports.gi.GLib;
const Main = imports.ui.main;
const ModalDialog = imports.ui.modalDialog;
const Settings = imports.ui.settings;
const Tooltips = imports.ui.tooltips;
const Cairo = imports.cairo;

const REPOSITORY = '19nkn80/Tux-Wetter-Cinnamon';
const UPDATE_BRANCH = 'GuideOS-1.1-Cinnamon-6.4.13';
const UPDATE_API_URL = 'https://api.github.com/repos/' + REPOSITORY + '/commits/' + UPDATE_BRANCH;
const RAW_BASE_URL = 'https://raw.githubusercontent.com/' + REPOSITORY + '/';
const RELEASE_DIRECTORY = 'latest-release/';
const LOCAL_VERSION = '0.6';
const CARD_WIDTH = 760;
const CARD_HEIGHT = 730;

class TuxWetterDesklet extends Desklet.Desklet {
    constructor(metadata, desklet_id) {
        super(metadata, desklet_id);
        this.actor.set_style('background-color: transparent;');
        this.content.set_style('background-color: transparent;');
        this.actor.set_clip_to_allocation(true);
        this.desklet_id = desklet_id;
        this.location = '52.52,13.405';
        this.locationName = 'Lüchow';
        this.updateInterval = 30;
        this.forecastDays = 5;
        this.temperatureUnit = 'celsius';
        this.windUnit = 'kmh';
        this.weatherProvider = 'open-meteo';
        this.colorTheme = 'nacht';
        this.savedLocations = 'Lüchow|52.9667,11.15';
        this.showHumidity = true;
        this.showPressure = true;
        this.showUvIndex = true;
        this.showPrecipitation = true;
        this.showSunriseSunset = true;
        this.showAirQuality = true;
        this.showPollen = true;
        this.showMoon = true;
        this.showWarnings = true;
        this.showTemperatureCurve = true;
        this.compactMode = false;
        this.textColor = '#ffffff';
        this.bgColor = '#16161d';
        this.opacity = 92;
        this.scalePercent = 72;
        this.settings = new Settings.DeskletSettings(this, this.metadata.uuid, desklet_id);
        this.settings.bind('location', 'location', this._onSettingsChanged.bind(this));
        this.settings.bind('location-name', 'locationName', this._onSettingsChanged.bind(this));
        this.settings.bind('temperature-unit', 'temperatureUnit', this._onSettingsChanged.bind(this));
        this.settings.bind('wind-unit', 'windUnit', this._onSettingsChanged.bind(this));
        this.settings.bind('weather-provider', 'weatherProvider', this._onSettingsChanged.bind(this));
        this.settings.bind('color-theme', 'colorTheme', this._onSettingsChanged.bind(this));
        this.settings.bind('saved-locations', 'savedLocations', this._onSettingsChanged.bind(this));
        this.settings.bind('update-interval', 'updateInterval', this._onSettingsChanged.bind(this));
        this.settings.bind('forecast-days', 'forecastDays', this._onSettingsChanged.bind(this));
        this.settings.bind('show-humidity', 'showHumidity', this._onSettingsChanged.bind(this));
        this.settings.bind('show-pressure', 'showPressure', this._onSettingsChanged.bind(this));
        this.settings.bind('show-uv-index', 'showUvIndex', this._onSettingsChanged.bind(this));
        this.settings.bind('show-precipitation', 'showPrecipitation', this._onSettingsChanged.bind(this));
        this.settings.bind('show-sunrise-sunset', 'showSunriseSunset', this._onSettingsChanged.bind(this));
        this.settings.bind('show-air-quality', 'showAirQuality', this._onSettingsChanged.bind(this));
        this.settings.bind('show-pollen', 'showPollen', this._onSettingsChanged.bind(this));
        this.settings.bind('show-moon', 'showMoon', this._onSettingsChanged.bind(this));
        this.settings.bind('show-warnings', 'showWarnings', this._onSettingsChanged.bind(this));
        this.settings.bind('show-temperature-curve', 'showTemperatureCurve', this._onSettingsChanged.bind(this));
        this.settings.bind('compact-mode', 'compactMode', this._onSettingsChanged.bind(this));
        this.settings.bind('text-color', 'textColor', this._onSettingsChanged.bind(this));
        this.settings.bind('bg-color', 'bgColor', this._onSettingsChanged.bind(this));
        this.settings.bind('opacity', 'opacity', this._onSettingsChanged.bind(this));
        this.settings.bind('desklet-scale', 'scalePercent', this._onSettingsChanged.bind(this));
        this._normalizeColorThemeSetting();
        this._normalizeWeatherProviderSetting();

        this.card = new St.Widget({
            layout_manager: new Clutter.BinLayout(),
            style: 'background-color: transparent;'
        });
        this.card.set_clip_to_allocation(true);
        this.card.set_width(CARD_WIDTH);
        this.card.set_height(CARD_HEIGHT);
        this.card.set_scale(0.72, 0.72);
        this.card.set_pivot_point(0, 0);
        this.background = new St.DrawingArea();
        this.background.set_width(CARD_WIDTH);
        this.background.set_height(CARD_HEIGHT);
        this.background.connect('repaint', () => this._drawBackground());

        this.card.add_child(this.background);
        this.mainBox = new St.BoxLayout({
            vertical: true,
            style: 'padding: 20px 28px 8px; spacing: 8px;'
        });
        this.mainBox.set_x_expand(true);
        this.card.add_child(this.mainBox);

        this.lockButton = new St.Button({
            reactive: true,
            can_focus: true,
            style: 'padding: 0; margin: 12px 24px 0 0;'
        });
        this.lockButton.set_size(48, 50);
        const lockDrawing = new St.Widget({layout_manager: new Clutter.FixedLayout()});
        lockDrawing.set_size(48, 50);
        this.lockShackle = new St.Widget({
            style: 'border: 3px solid white; border-bottom-width: 0; border-radius: 10px 10px 0 0;'
        });
        this.lockShackle.set_position(12, 7);
        this.lockShackle.set_size(22, 23);
        this.lockShackle.set_pivot_point(0, 1);
        lockDrawing.add_child(this.lockShackle);
        const lockBody = new St.Widget({
            style: 'border: 3px solid white; border-radius: 4px;'
        });
        lockBody.set_position(9, 25);
        lockBody.set_size(28, 20);
        lockDrawing.add_child(lockBody);
        this.lockButton.set_child(lockDrawing);
        this.lockTooltip = new Tooltips.Tooltip(this.lockButton, '');
        this.lockButton.connect('button-press-event', (_actor, event) => {
            if (event.get_button() !== 1) return Clutter.EVENT_PROPAGATE;
            this._toggleMoveLock();
            return Clutter.EVENT_STOP;
        });
        this.lockButton.connect('button-release-event', (_actor, event) =>
            event.get_button() === 1 ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE
        );
        this.lockButton.connect('clicked', () => this._toggleMoveLock());
        this.card.add_child(this.lockButton);
        const lockLayout = this.card.layout_manager.get_child_meta(this.card, this.lockButton);
        lockLayout.x_align = Clutter.BinAlignment.END;
        lockLayout.y_align = Clutter.BinAlignment.START;

        const headerBox = new St.BoxLayout({
            vertical: true,
            style: 'margin-bottom: 12px; padding: 8px 4px; border-bottom: 1px solid rgba(255,255,255,0.24);'
        });
        this.locationLabel = new St.Label({
            text: 'Lüchow',
            style: 'font-size: 38px; font-weight: 600; color: #fff; margin-bottom: 4px; margin-right: 80px;'
        });
        this.locationLabel.clutter_text.set_line_wrap(true);
        this.locationLabel.clutter_text.set_line_wrap_mode(Pango.WrapMode.WORD_CHAR);
        this.locationLabel.clutter_text.set_ellipsize(Pango.EllipsizeMode.NONE);
        headerBox.add(this.locationLabel);

        const headerContent = new St.BoxLayout({vertical: false});
        const headerLeft = new St.BoxLayout({vertical: true});
        headerLeft.set_width(320);
        const locationBar = new St.BoxLayout({
            vertical: false,
            style: 'margin-bottom: 2px; padding: 1px 2px;'
        });
        this.previousLocationButton = new St.Button({label: '‹', style: 'font-size: 48px; color: #ffffff; padding: 0 12px;'});
        this.previousLocationButton.connect('button-press-event', () => {
            this._cycleLocation(-1);
            return Clutter.EVENT_STOP;
        });
        locationBar.add(this.previousLocationButton);
        this.nextLocationButton = new St.Button({label: '›', style: 'font-size: 48px; color: #ffffff; padding: 0 12px;'});
        this.nextLocationButton.connect('button-press-event', () => {
            this._cycleLocation(1);
            return Clutter.EVENT_STOP;
        });
        locationBar.add(this.nextLocationButton);
        this.settingsButton = new St.Button({label: '⚙', style: 'font-size: 38px; color: #ffffff; padding: 0 12px;'});
        this.settingsButton.connect('clicked', () => this.configureDesklet());
        locationBar.add(this.settingsButton);
        this.refreshButton = new St.Button({label: '↻', style: 'font-size: 34px; color: #ffffff; padding: 0 10px;'});
        this.refreshButton.connect('button-press-event', () => {
            this.on_refresh_pressed();
            return Clutter.EVENT_STOP;
        });
        locationBar.add(this.refreshButton);
        headerLeft.add(locationBar);

        const temperatureBox = new St.BoxLayout({vertical: false, style: 'margin-top: 4px;'});
        this.currentIcon = this._createWeatherIcon(100, 100);
        temperatureBox.add(this.currentIcon);
        this.tempLabel = new St.Label({text: '--°', style: 'font-size: 78px; font-weight: 600; color: #fff;'});
        temperatureBox.add(this.tempLabel);
        headerLeft.add(temperatureBox);
        headerContent.add(headerLeft);

        const headerRight = new St.BoxLayout({
            vertical: true,
            style: 'margin-left: 10px; padding-left: 10px;'
        });
        headerRight.set_width(320);

        this.descLabel = new St.Label({text: 'Laden...', style: 'font-size: 27px; font-weight: 600; color: #fff; margin-bottom: 8px;'});
        headerRight.add(this.descLabel);
        this.providerLabel = new St.Label({
            text: 'Wetterdienst: Open-Meteo',
            style: 'font-size: 16px; color: rgba(255,255,255,0.85); margin-bottom: 6px;'
        });
        headerRight.add(this.providerLabel);
        const metricsBox = new St.BoxLayout({vertical: false, style: 'spacing: 12px; margin-top: 2px;'});
        this.windLabel = new St.Label({text: 'Wind: -- km/h', style: 'font-size: 17px; color: #fff;'});
        headerRight.add(this.windLabel);
        this.rainLabel = new St.Label({text: '☂ --%', style: 'font-size: 17px; color: #fff;'});
        metricsBox.add(this.rainLabel);
        this.humidLabel = new St.Label({text: '💧 --%', style: 'font-size: 17px; color: #fff;'});
        metricsBox.add(this.humidLabel);
        this.pressureLabel = new St.Label({text: 'Druck: -- hPa', style: 'font-size: 15px; color: #d0d0d0; margin-bottom: 3px;'});
        headerRight.add(metricsBox);
        headerRight.add(this.pressureLabel);

        this.feelsLabel = new St.Label({text: 'Gefühlt: --°C', style: 'font-size: 16px; color: #e8e8e8; margin-top: 8px;'});
        headerRight.add(this.feelsLabel);
        this.todayRangeLabel = new St.Label({text: 'Heute: --° / --°', style: 'font-size: 16px; color: #e8e8e8; margin-top: 2px;'});
        headerRight.add(this.todayRangeLabel);

        headerContent.add(headerRight);
        headerBox.add(headerContent);
        this.mainBox.add(headerBox);

        const hourlyBox = new St.BoxLayout({vertical: false, style: 'margin-bottom: 12px;'});
        hourlyBox.set_x_expand(true);
        this.hourlyBox = hourlyBox;
        this.hourlyLabels = [];
        for (let i = 0; i < 6; i++) {
            const h = new St.BoxLayout({vertical: true});
            h.set_x_expand(true);
            const t = new St.Label({text: '--:--', style: 'font-size: 17px; color: #ddd;'});
            t.set_x_expand(true);
            t.set_x_align(Clutter.ActorAlign.CENTER);
            h.add(t);
            const ic = this._createWeatherIcon(55, 55);
            ic.set_x_expand(true);
            ic.set_x_align(Clutter.ActorAlign.CENTER);
            h.add(ic);
            const te = new St.Label({text: '--', style: 'font-size: 21px; color: #fff;'});
            te.set_x_expand(true);
            te.set_x_align(Clutter.ActorAlign.CENTER);
            h.add(te);
            hourlyBox.add(h);
            this.hourlyLabels.push({t, ic, te});
        }
        this.mainBox.add(hourlyBox);

        const infoBox = new St.BoxLayout({
            vertical: true,
            style: 'margin-bottom: 10px; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.18); border-bottom: 1px solid rgba(255,255,255,0.18);'
        });
        infoBox.set_x_expand(true);
        const infoRowOne = new St.BoxLayout({vertical: false, style: 'margin-bottom: 4px;'});
        infoRowOne.set_x_expand(true);
        this.sunriseLabel = new St.Label({text: 'Sonnenaufgang: --:--', style: 'font-size: 18px; color: #fff; margin-right: 40px;'});
        this.sunriseLabel.set_x_expand(true);
        infoRowOne.add(this.sunriseLabel);
        this.sunsetLabel = new St.Label({text: 'Sonnenuntergang: --:--', style: 'font-size: 18px; color: #fff; margin-right: 40px;'});
        this.sunsetLabel.set_x_expand(true);
        infoRowOne.add(this.sunsetLabel);
        this.uvLabel = new St.Label({text: '☀ UV-Index: 0', style: 'font-size: 18px; color: #fff;'});
        this.uvLabel.set_x_expand(true);
        infoRowOne.add(this.uvLabel);
        infoBox.add(infoRowOne);
        const infoRowTwo = new St.BoxLayout({vertical: true, style: 'spacing: 4px;'});
        infoRowTwo.set_x_expand(true);
        this.airLabel = new St.Label({text: 'Luftqualität: --', style: 'font-size: 18px; color: #fff; margin-right: 40px;'});
        this.airLabel.set_x_expand(true);
        infoRowTwo.add(this.airLabel);
        this.pollenLabel = new St.Label({text: 'Pollenbelastung: --', style: 'font-size: 18px; color: #fff; margin-right: 40px;'});
        this.pollenLabel.set_x_expand(true);
        infoRowTwo.add(this.pollenLabel);
        this.rainNowLabel = new St.Label({text: 'Regenwahrscheinlichkeit: --', style: 'font-size: 18px; color: #fff;'});
        this.rainNowLabel.set_x_expand(true);
        infoRowTwo.add(this.rainNowLabel);
        infoBox.add(infoRowTwo);
        this.mainBox.add(infoBox);

        this.moonLabel = new St.Label({
            text: '🌙 Mond: --',
            style: 'font-size: 17px; color: #fff; margin-bottom: 8px;'
        });
        this.mainBox.add(this.moonLabel);

        this.warningLabel = new St.Label({
            text: '',
            style: 'font-size: 18px; color: #fff; background-color: rgba(180, 45, 50, 0.75); padding: 5px 10px; margin-bottom: 7px;'
        });
        this.warningLabel.visible = false;
        this.mainBox.add(this.warningLabel);

        const dailyBox = new St.BoxLayout({
            vertical: true,
            style: 'border-top: 1px solid rgba(255,255,255,0.35); padding-top: 7px;'
        });
        this.dailyBox = dailyBox;
        this.dailyLabels = [];
        for (let i = 0; i < 10; i++) {
            const d = new St.BoxLayout({
                vertical: false,
                style: 'margin-bottom: 2px; padding: 2px 0;'
            });
            d.reactive = true;
            d.connect('button-press-event', () => {
                this._showDayCurve(i);
                return Clutter.EVENT_STOP;
            });
            const dn = new St.Label({text: '--', style: 'font-size: 21px; font-weight: 600; color: #eee; width: 65px;'});
            d.add(dn);
            const dic = this._createWeatherIcon(42, 42);
            d.add(dic, {y_fill: false, y_align: St.Align.MIDDLE});
            const rain = new St.Label({text: '--%', style: 'font-size: 18px; color: #a9d8ff; width: 140px;'});
            d.add(rain);
            const dmin = new St.Label({text: '--', style: 'font-size: 20px; color: #ddd; width: 55px;'});
            d.add(dmin);
            const dbar = new St.Widget({style: 'background-color: rgba(255,255,255,0.22); border-radius: 4px;'});
            dbar.set_width(300);
            dbar.set_height(8);
            dbar.set_clip_to_allocation(true);
            const dbarFill = new Clutter.Actor();
            for (let part = 0; part < 16; part++) {
                const factor = part / 15;
                dbarFill.add_child(new Clutter.Actor({
                    background_color: new Clutter.Color({
                        red: Math.round(100 + 155 * factor),
                        green: Math.round(200 + 20 * factor),
                        blue: Math.round(235 - 150 * factor),
                        alpha: 255
                    })
                }));
            }
            dbarFill.set_size(0, 8);
            dbarFill.set_y(0);
            dbar.add_child(dbarFill);
            d.add(dbar, {y_fill: false, y_align: St.Align.MIDDLE});
            const dbarSpacer = new St.Widget();
            dbarSpacer.set_width(10);
            d.add(dbarSpacer);
            const dmax = new St.Label({text: '--', style: 'font-size: 20px; color: #fff;'});
            d.add(dmax);
            dailyBox.add(d);
            this.dailyLabels.push({row: d, dn, dic, rain, dmin, dmax, dbarFill});
        }
        this.mainBox.add(dailyBox);

        this.curveLabel = new St.Label({
            text: 'Temperaturverlauf',
            style: 'font-size: 17px; color: #fff; margin-top: 8px;'
        });
        this.curveLabel.visible = false;
        this.mainBox.add(this.curveLabel);
        this.curveArea = new St.BoxLayout({vertical: false});
        this.curveArea.set_height(100);
        this.curveArea.set_x_expand(true);
        this.curveArea.visible = false;
        this.mainBox.add(this.curveArea);

        const statusBox = new St.BoxLayout({
            vertical: false,
            style: 'margin-top: 10px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.18);'
        });
        statusBox.set_x_expand(true);
        const statusLeft = new St.BoxLayout({vertical: true});
        this.versionLabel = new St.Label({
            text: 'TuX-Wetter ' + LOCAL_VERSION,
            style: 'font-size: 18px; color: rgba(255,255,255,0.78);'
        });
        statusLeft.add(this.versionLabel);
        const forkLine = new St.BoxLayout({style: 'margin-top: 2px;'});
        this.forkLabel = new St.Label({
            text: 'Fork von Tux-Wetter-KDE von ',
            style: 'font-size: 18px; color: rgba(255,255,255,0.78);'
        });
        forkLine.add(this.forkLabel);
        this.forkLink = new St.Button({
            label: 'Mastertac',
            can_focus: true,
            style: 'font-size: 18px; color: rgba(255,255,255,0.78); text-decoration: underline; padding: 0;'
        });
        this.forkLink.connect('button-press-event', (_actor, event) => {
            if (event.get_button() !== 1) return Clutter.EVENT_PROPAGATE;
            this._openOriginalProject();
            return Clutter.EVENT_STOP;
        });
        this.forkLink.connect('button-release-event', (_actor, event) =>
            event.get_button() === 1 ? Clutter.EVENT_STOP : Clutter.EVENT_PROPAGATE
        );
        this.forkLink.connect('clicked', () => this._openOriginalProject());
        forkLine.add(this.forkLink);
        statusLeft.add(forkLine);
        statusBox.add(statusLeft);
        const statusSpacer = new St.Widget();
        statusSpacer.set_x_expand(true);
        statusBox.add(statusSpacer);
        this.lastUpdatedLabel = new St.Label({
            text: 'Zuletzt aktualisiert: --:--',
            style: 'font-size: 18px; color: rgba(255,255,255,0.78);'
        });
        statusBox.add(this.lastUpdatedLabel);
        this.mainBox.add(statusBox);

        this.setContent(this.card);
        this._moveLocked = true;
        this._deskletLockChangedId = global.settings.connect('changed::lock-desklets', () => {
            this._syncMoveLock();
        });
        this._syncMoveLock();
        this.card.reactive = true;
        this.card.connect('scroll-event', (_actor, event) => {
            const direction = event.get_scroll_direction();
            if (direction === Clutter.ScrollDirection.UP) this._cycleLocation(-1);
            if (direction === Clutter.ScrollDirection.DOWN) this._cycleLocation(1);
            return Clutter.EVENT_STOP;
        });
        this.card.connect('button-press-event', (_actor, event) => {
            if (event.get_button() === 3) {
                this._cycleLocation(1);
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
        this.setHeader(_('TuX-Wetter'));
        this._menu.addAction(_('Nach GitHub-Updates suchen'), () => this._checkForUpdate());
        this._menu.addAction(_('GitHub-Projekt öffnen'), () => {
            imports.misc.util.spawnCommandLine('xdg-open https://github.com/' + REPOSITORY);
        });
        this._timeout = 0;
        this._settingsTimeout = 0;
        this._settingsProcess = 0;
        this._locationFetchTimeout = 0;
        this._autoUpdateTimeout = 0;
        this._updateCheck = null;
        this._removed = false;
        this._locationIndex = -1;
        this._captureAppliedSettings();
    }

    _onSettingsChanged() {
        if (!this.locationLabel) return;
        this.weatherProvider = this._normalizeWeatherProviderSetting();
        this.locationLabel.set_text(this.locationName || 'Lüchow');
        this.humidLabel.visible = this.showHumidity;
        this.pressureLabel.visible = this.showPressure;
        this.uvLabel.visible = this.showUvIndex;
        this.rainLabel.visible = this.showPrecipitation;
        this.rainNowLabel.visible = this.showPrecipitation;
        this.sunriseLabel.visible = this.showSunriseSunset;
        this.sunsetLabel.visible = this.showSunriseSunset;
        this.airLabel.visible = this.showAirQuality;
        this.pollenLabel.visible = this.showPollen;
        this.moonLabel.visible = this.showMoon;
        this.warningLabel.visible = this.showWarnings && this.warningLabel.text !== '';
        this.hourlyBox.visible = !this.compactMode;
        this.dailyBox.visible = !this.compactMode;
        this._renderDailyForecast(this.dailyData);
        if (!this.showTemperatureCurve) {
            this.curveLabel.visible = false;
            this.curveArea.visible = false;
        }

        this._applyAppearance();
        GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._fitCardToContent();
            return false;
        });
        if (this._settingsTimeout) GLib.source_remove(this._settingsTimeout);
        this._settingsTimeout = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            350,
            () => {
                this._restartUpdateTimer();
                this._settingsTimeout = 0;
                return false;
            }
        );
    }

    _updateMoveLockLabel() {
        const label = global.settings.get_boolean('lock-desklets')
            ? _('Verschieben durch Cinnamon gesperrt')
            : this._moveLocked
            ? _('Verschieben gesperrt – zum Entsperren klicken')
            : _('Verschieben freigegeben – zum Sperren klicken');
        this.lockButton.get_accessible().set_name(label);
        this.lockTooltip.set_text(label);
    }

    _syncMoveLock() {
        this._draggable.inhibit = this._moveLocked || global.settings.get_boolean('lock-desklets');
        this._updateMoveLockLabel();
        this.lockShackle.ease({
            rotation_angle_z: this._draggable.inhibit ? 0 : -40,
            duration: 250,
            mode: Clutter.AnimationMode.EASE_OUT_CUBIC
        });
    }

    _toggleMoveLock() {
        if (global.settings.get_boolean('lock-desklets')) {
            this._notify(_('Verschieben ist in den Cinnamon-Einstellungen gesperrt.'));
            return;
        }
        this._moveLocked = !this._moveLocked;
        this._syncMoveLock();
    }

    _getSavedLocationEntries() {
        const savedLocations = this.settings.getValue('saved-locations');
        if (Array.isArray(savedLocations)) {
            return savedLocations
                .filter((entry) => entry && entry.name && entry.coordinates)
                .map((entry) => ({
                    name: String(entry.name),
                    coordinates: String(entry.coordinates)
                }));
        }
        return String(savedLocations || '')
            .split(';')
            .filter((entry) => entry.indexOf('|') > 0)
            .map((entry) => {
                const separator = entry.indexOf('|');
                return {
                    name: entry.slice(0, separator),
                    coordinates: entry.slice(separator + 1)
                };
            });
    }

    _cycleLocation(step) {
        const entries = this._getSavedLocationEntries();
        if (entries.length < 2) {
            this._notify(_('Bitte mindestens zwei Orte speichern.'));
            return;
        }
        let current = this._locationIndex;
        if (current < 0 || current >= entries.length) {
            current = entries.findIndex((entry) => entry.coordinates === String(this.location));
            if (current < 0) {
                current = entries.findIndex((entry) => entry.name === String(this.locationName));
            }
        }
        if (current < 0) current = 0;
        const next = (current + step + entries.length) % entries.length;
        const selected = entries[next];
        this._locationIndex = next;
        this.locationName = selected.name;
        this.location = selected.coordinates;
        this.locationLabel.set_text(selected.name);
        this.settings.setValue('location-name', selected.name);
        this.settings.setValue('location', selected.coordinates);
        if (this._locationFetchTimeout) {
            GLib.source_remove(this._locationFetchTimeout);
        }
        this._locationFetchTimeout = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => {
            this._locationFetchTimeout = 0;
            this._fetchData(true);
            return false;
        });
    }

    _getTheme() {
        const themes = {
            nacht: ['#6b315f', '#263ec2'],
            violett: ['#b74682', '#354bd4'],
            ozean: ['#168fc0', '#1649c7'],
            smaragd: ['#27b77d', '#214acb'],
            sonnenuntergang: ['#e05b68', '#6c43c7'],
            schiefer: ['#718bc2', '#2d4dca']
        };
        const labels = {
            nacht: 'Nachtblau',
            violett: 'Violett',
            ozean: 'Ozean',
            smaragd: 'Smaragd',
            sonnenuntergang: 'Sonnenuntergang',
            schiefer: 'Schiefer'
        };
        const storedValue = this._normalizeColorThemeSetting();
        const selectedTheme = themes[storedValue]
            ? storedValue
            : Object.keys(labels).find((key) => labels[key] === storedValue) || 'nacht';
        this.colorTheme = selectedTheme;
        return themes[selectedTheme];
    }

    _normalizeWeatherProviderSetting() {
        const labels = {
            'Open-Meteo (kostenlos)': 'open-meteo',
            'wttr.in (kostenlos)': 'wttr-in',
            'MET Norway / yr.no (kostenlos)': 'met-no'
        };
        const value = this.settings.getValue('weather-provider') || this.weatherProvider;
        return labels[value] || value;
    }

    _normalizeColorThemeSetting() {
        const labels = {
            'Nachtblau': 'nacht',
            'Violett': 'violett',
            'Ozean': 'ozean',
            'Smaragd': 'smaragd',
            'Sonnenuntergang': 'sonnenuntergang',
            'Schiefer': 'schiefer'
        };
        const value = this.settings.getValue('color-theme') || this.colorTheme;
        return labels[value] || value;
    }

    _hexToRgb(value) {
        const hex = String(value).replace('#', '');
        return [
            parseInt(hex.substring(0, 2), 16) / 255,
            parseInt(hex.substring(2, 4), 16) / 255,
            parseInt(hex.substring(4, 6), 16) / 255
        ];
    }

    _paintCurve() {
        const values = this.curveValues || [];
        if (values.length < 2) return;
        const min = Math.min.apply(null, values);
        const max = Math.max.apply(null, values);
        const range = Math.max(1, max - min);
        while (this.curveArea.get_n_children() > 0) {
            this.curveArea.get_child_at_index(0).destroy();
        }
        values.forEach((value) => {
            const bar = new Clutter.Actor({
                background_color: new Clutter.Color({red: 255, green: 216, blue: 32, alpha: 255}),
                x_align: Clutter.ActorAlign.FILL,
                y_align: Clutter.ActorAlign.END
            });
            bar.set_height(Math.max(8, Math.round(((value - min) / range) * 90) + 10));
            bar.set_x_expand(true);
            this.curveArea.add_child(bar);
        });
    }

    _showDayCurve(dayIndex) {
        if (!this.showTemperatureCurve || !this.hourlyData || !this.hourlyData.time) return;
        const date = this.dailyLabels[dayIndex].date;
        this.curveValues = this.hourlyData.temperature_2m.filter((value, index) =>
            this._localDate(this.hourlyData.time[index]) === date &&
            value !== null && value !== undefined && Number.isFinite(Number(value))
        ).map(Number);
        if (this.curveValues.length < 2) {
            this.curveLabel.visible = false;
            this.curveArea.visible = false;
            this._fitCardToContent();
            return;
        }
        this.curveLabel.set_text('Temperaturverlauf – ' + this.dailyLabels[dayIndex].dn.text);
        this.curveLabel.visible = true;
        this.curveArea.visible = true;
        this._paintCurve();
        this._fitCardToContent();
    }

    _localDate(value) {
        if (!value) return '';
        if (/^\d{4}-\d{2}-\d{2}(?:T\d\d:\d\d)?$/.test(value)) return value.slice(0, 10);
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') +
            '-' + String(date.getDate()).padStart(2, '0');
    }

    _renderDailyForecast(daily) {
        if (!this.dailyLabels) return;
        const count = Math.max(5, Math.min(10, Math.round(Number(this.forecastDays) || 5)));
        const firstDate = daily && daily.time && daily.time[0];
        const start = firstDate ? new Date(firstDate + 'T12:00:00') : new Date();
        const rows = this.dailyLabels.map((_row, i) => {
            const date = new Date(start);
            date.setDate(start.getDate() + i + 1);
            const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') +
                '-' + String(date.getDate()).padStart(2, '0');
            const index = daily && daily.time ? daily.time.indexOf(key) : -1;
            const min = index >= 0 && daily.temperature_2m_min ? daily.temperature_2m_min[index] : null;
            const max = index >= 0 && daily.temperature_2m_max ? daily.temperature_2m_max[index] : null;
            return {date, key, index, min, max};
        });
        const valid = (value) => value !== null && value !== undefined && Number.isFinite(Number(value));
        const temperatures = rows.slice(0, count).flatMap((row) =>
            [row.min, row.max].filter(valid).map(Number)
        );
        const low = temperatures.length ? Math.min(...temperatures) : 0;
        const high = temperatures.length ? Math.max(...temperatures) : 0;
        const range = Math.max(1, high - low);
        rows.forEach((data, i) => {
            const row = this.dailyLabels[i];
            row.row.visible = i < count;
            row.rain.visible = this.showPrecipitation;
            row.date = data.key;
            row.dn.set_text(data.date.toLocaleDateString('de-DE', {weekday: 'short'}));
            const code = data.index >= 0 && daily.weather_code ? daily.weather_code[data.index] : null;
            const rain = data.index >= 0 && daily.precipitation_probability_max ?
                daily.precipitation_probability_max[data.index] : null;
            const amount = data.index >= 0 && daily.precipitation_sum ?
                daily.precipitation_sum[data.index] : null;
            this._setWeatherIcon(row.dic, code);
            row.rain.set_text(valid(rain) ?
                Math.round(rain) + '%' + (valid(amount) && Number(amount) > 0 ?
                    ' · ' + Number(amount).toFixed(1) + ' mm' : '') :
                'nicht verfügbar');
            row.dmin.set_text(valid(data.min) ? this._formatTemperature(data.min) : '--');
            row.dmax.set_text(valid(data.max) ? this._formatTemperature(data.max) : '--');
            const hasRange = valid(data.min) && valid(data.max);
            const x = hasRange ? Math.round((Number(data.min) - low) / range * 300) : 0;
            const width = hasRange ? Math.max(3, Math.round((Number(data.max) - Number(data.min)) / range * 300)) : 0;
            row.dbarFill.set_position(x, 0);
            row.dbarFill.set_size(Math.min(width, 300 - x), 8);
            row.dbarFill.get_children().forEach((part, partIndex) => {
                const left = Math.round(partIndex * width / 16);
                const right = Math.round((partIndex + 1) * width / 16);
                part.set_position(left, 0);
                part.set_size(right - left, 8);
            });
        });
    }

    _applyAppearance() {
        const opacityValue = Number(this.opacity);
        this._backgroundAlpha = Number.isFinite(opacityValue)
            ? Math.max(0, Math.min(1, opacityValue / 100))
            : 0.92;
        const scale = Math.max(0.5, Math.min(1, Number(this.scalePercent) / 100 || 0.72));
        const theme = this._getTheme();
        this.card.set_scale(scale, scale);
        this.card.set_pivot_point(0, 0);
        this.content.set_pivot_point(0, 0);
        this.content.set_width(CARD_WIDTH);
        this.content.set_height(this._cardHeight || CARD_HEIGHT);
        this.card.opacity = 255;
        this.background.opacity = Math.round(this._backgroundAlpha * 255);
        this.card.set_style('background-color: transparent;');
        this._updateGradient(theme);
        this._keepOnScreen();
    }

    _fitCardToContent() {
        if (!this.mainBox) return;
        this.mainBox.set_height(-1);
        const preferredHeight = this.mainBox.get_preferred_height(-1)[1];
        this._cardHeight = Math.max(CARD_HEIGHT, Math.ceil(preferredHeight) + 12);
        this.card.set_height(this._cardHeight);
        this.background.set_height(this._cardHeight);
        this.mainBox.set_height(this._cardHeight);
        const scale = Math.max(0.5, Math.min(1, Number(this.scalePercent) / 100 || 0.72));
        this.content.set_width(CARD_WIDTH);
        this.content.set_height(this._cardHeight);
        this.card.queue_relayout();
        this.content.queue_relayout();
        this.background.queue_repaint();
        this._keepOnScreen();
    }

    _keepOnScreen() {
        if (!this.actor || !Main.layoutManager || !this.actor.get_stage()) return;
        const monitor = Main.layoutManager.findMonitorForActor(this.actor);
        const workArea = global.display.get_monitor_geometry(monitor);
        const [x, y] = this.actor.get_position();
        const scale = Math.max(0.5, Math.min(1, Number(this.scalePercent) / 100 || 0.72));
        const width = CARD_WIDTH * scale;
        const height = (this._cardHeight || CARD_HEIGHT) * scale;
        if (width <= 0 || height <= 0) return;
        const maxX = Math.max(workArea.x, workArea.x + workArea.width - width);
        const maxY = Math.max(workArea.y, workArea.y + workArea.height - height);
        this.actor.set_position(
            Math.max(workArea.x, Math.min(x, maxX)),
            Math.max(workArea.y, Math.min(y, maxY))
        );
    }

    _updateGradient(theme) {
        this._backgroundTheme = theme;
        this.background.queue_repaint();
    }

    _drawBackground() {
        if (!this._backgroundTheme) return;
        const [width, height] = this.background.get_surface_size();
        const cr = this.background.get_context();
        const start = this._hexToRgb(this._backgroundTheme[0]);
        const end = this._hexToRgb(this._backgroundTheme[1]);
        const gradient = new Cairo.LinearGradient(0, 0, 0, height);
        gradient.addColorStopRGBA(0, start[0], start[1], start[2], 1);
        gradient.addColorStopRGBA(1, end[0], end[1], end[2], 1);
        const radius = 24;
        cr.arc(width - radius - 1, radius + 1, radius, -Math.PI / 2, 0);
        cr.arc(width - radius - 1, height - radius - 1, radius, 0, Math.PI / 2);
        cr.arc(radius + 1, height - radius - 1, radius, Math.PI / 2, Math.PI);
        cr.arc(radius + 1, radius + 1, radius, Math.PI, 3 * Math.PI / 2);
        cr.closePath();
        cr.setSource(gradient);
        cr.fillPreserve();
        cr.setSourceRGBA(1, 1, 1, 0.25);
        cr.setLineWidth(1);
        cr.stroke();
        cr.$dispose();
    }

    on_apply_settings_pressed() {
        this.colorTheme = this.settings.getValue('color-theme') || this.colorTheme;
        this.weatherProvider = this._normalizeWeatherProviderSetting();
        this._applyAppearance();
        this._fetchData();
    }

    on_check_update_pressed() {
        this._checkForUpdate();
    }

    on_save_settings_pressed() {
        this.on_apply_settings_pressed();
        this._captureAppliedSettings();
        this._notify(_('Einstellungen gespeichert und übernommen.'));
    }

    on_cancel_settings_pressed() {
        Object.keys(this._appliedSettings).forEach((key) => {
            this.settings.setValue(key, this._appliedSettings[key]);
        });
        this._onSettingsChanged();
        this._notify(_('Änderungen wurden verworfen.'));
    }

    _captureAppliedSettings() {
        const keys = [
            'weather-provider', 'color-theme', 'temperature-unit', 'wind-unit',
            'update-interval', 'forecast-days', 'opacity', 'desklet-scale', 'compact-mode',
            'show-humidity', 'show-pressure', 'show-uv-index', 'show-precipitation',
            'show-sunrise-sunset', 'show-air-quality', 'show-pollen', 'show-moon',
            'show-warnings', 'show-temperature-curve'
        ];
        this._appliedSettings = {};
        keys.forEach((key) => {
            this._appliedSettings[key] = this.settings.getValue(key);
        });
    }

    configureDesklet(tab = 0) {
        if (this._settingsProcess) {
            global.log('TuX-Wetter: Einstellungsfenster ist bereits geöffnet.');
            return;
        }
        try {
            const argv = [
                'xlet-settings',
                'desklet',
                this._uuid,
                '-i',
                String(this.instance_id),
                '-t',
                String(tab)
            ];
            const [, pid] = GLib.spawn_async(
                null,
                argv,
                null,
                GLib.SpawnFlags.SEARCH_PATH,
                null
            );
            this._settingsProcess = pid;
            GLib.child_watch_add(GLib.PRIORITY_DEFAULT, pid, () => {
                this._settingsProcess = 0;
                GLib.spawn_close_pid(pid);
                return GLib.SOURCE_REMOVE;
            });
        } catch (e) {
            global.logError('TuX-Wetter Einstellungen: ' + e);
            this._settingsProcess = 0;
        }
    }

    on_location_search_pressed() {
        try {
            const query = String(this.settings.getValue('location-search') || '').trim();
            if (!query) throw new Error('Kein Suchbegriff');
            const encoded = encodeURIComponent(query);
            const result = JSON.parse(this._fetchText(
                'https://geocoding-api.open-meteo.com/v1/search?name=' + encoded +
                '&count=10&language=de&format=json'
            ));
            if (!result.results || result.results.length === 0) {
                this._notify(_('Ort nicht gefunden.'));
                return;
            }

            const wanted = query.toLowerCase();
            const place = result.results.find((candidate) =>
                String(candidate.name).toLowerCase() === wanted
            ) || result.results.find((candidate) =>
                String(candidate.country || '').toLowerCase() === 'deutschland'
            ) || result.results[0];
            const name = place.name + (place.country ? ', ' + place.country : '');
            const coordinates = place.latitude + ',' + place.longitude;
            this.settings.setValue('location-name', name);
            this.settings.setValue('location', coordinates);
            const saved = this.settings.getValue('saved-locations');
            const entries = Array.isArray(saved) ? saved.slice() : [];
            const exists = entries.some((entry) =>
                entry.name === name && entry.coordinates === coordinates
            );
            if (!exists) entries.push({name: name, coordinates: coordinates});
            this.settings.setValue('saved-locations', entries);
            this._notify(_('Standort gespeichert: ') + name);
        } catch (e) {
            global.logError('TuX-Wetter Ortssuche: ' + e);
            this._notify(_('Ortssuche fehlgeschlagen.'));
        }
    }

    on_auto_location_pressed() {
        try {
            const result = JSON.parse(this._fetchText('https://ipapi.co/json/'));
            if (!result.latitude || !result.longitude) {
                throw new Error('IP-Ortung lieferte keine Koordinaten');
            }
            const name = result.city || result.country_name || 'Automatischer Standort';
            this.settings.setValue('location-name', name);
            this.settings.setValue('location', result.latitude + ',' + result.longitude);
            this._notify(_('Standort über die IP-Adresse aktualisiert.'));
        } catch (e) {
            global.logError('TuX-Wetter automatische Standortsuche: ' + e);
            this._notify(_('Automatische Standortsuche fehlgeschlagen.'));
        }
    }

    _restartUpdateTimer() {
        if (this._timeout) GLib.source_remove(this._timeout);
        this._timeout = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            Math.max(5, Number(this.updateInterval) || 30) * 60000,
            () => {
                this._fetchData();
                return true;
            }
        );
    }

    _formatTemperature(value) {
        if (this.temperatureUnit === 'fahrenheit') {
            return Math.round((value * 9 / 5) + 32) + '°F';
        }
        return Math.round(value) + '°C';
    }

    _formatTime(value) {
        const text = String(value || '');
        if (text.indexOf('T') >= 0) return text.split('T')[1].substring(0, 5);
        return text.substring(0, 5) || '--:--';
    }

    _providerName() {
        return {
            'open-meteo': 'Open-Meteo',
            'wttr-in': 'wttr.in',
            'met-no': 'MET Norway / yr.no'
        }[this.weatherProvider] || this.weatherProvider;
    }

    _formatWind(value) {
        if (this.windUnit === 'ms') return (value / 3.6).toFixed(1) + ' m/s';
        if (this.windUnit === 'mph') return (value / 1.60934).toFixed(1) + ' mph';
        return Math.round(value) + ' km/h';
    }

    _windArrow(degrees) {
        const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
        return arrows[Math.round(Number(degrees || 0) / 45) % 8];
    }

    _notify(message) {
        Main.notify('TuX-Wetter', message);
    }

    _openOriginalProject() {
        try {
            Gio.AppInfo.launch_default_for_uri('https://github.com/Mastertac2000/tux-wetter/releases', null);
        } catch (e) {
            global.logError('TuX-Wetter Originalprojekt: ' + e);
            this._notify(_('Das Originalprojekt konnte nicht geöffnet werden.'));
        }
    }

    _fetchText(url) {
        const command = 'curl -fsSL --max-time 15 "' + url + '"';
        const [success, output, error, status] = GLib.spawn_command_line_sync(command);
        if (!success || status !== 0 || !output || output.length === 0) {
            const details = error ? imports.byteArray.toString(error).trim() : '';
            throw new Error('Download fehlgeschlagen' + (details ? ': ' + details : ''));
        }
        return imports.byteArray.toString(output);
    }

    _fetchMoon() {
        const coordinates = String(this.location).split(',');
        const now = new Date();
        const date = now.getFullYear() + '-' +
            String(now.getMonth() + 1).padStart(2, '0') + '-' +
            String(now.getDate()).padStart(2, '0');
        const result = JSON.parse(this._fetchText(
            'https://aa.usno.navy.mil/api/rstt/oneday?date=' + date +
            '&coords=' + coordinates[0] + ',' + coordinates[1]
        ));
        const data = result.properties.data;
        const rise = data.moondata.find((item) => item.phen === 'Rise');
        const set = data.moondata.find((item) => item.phen === 'Set');
        return {
            phase: data.curphase,
            illumination: data.fracillum,
            rise: rise ? rise.time : '--:--',
            set: set ? set.time : '--:--'
        };
    }

    _pollenText(value) {
        const amount = Number(value || 0);
        if (amount < 1) return 'gering';
        if (amount < 10) return 'mäßig';
        return 'hoch';
    }

    _fetchLocalWarning() {
        const raw = this._fetchText(
            'https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json'
        );
        const match = raw.match(/loadWarnings\((\{.*\})\);?\s*$/s);
        if (!match) throw new Error('DWD-Warnungsformat unbekannt');
        const data = JSON.parse(match[1]);
        const target = String(this.locationName || '').split(',')[0].toLowerCase();
        const warnings = [];
        Object.keys(data.warnings || {}).forEach((key) => {
            (data.warnings[key] || []).forEach((warning) => {
                const region = String(warning.regionName || '').toLowerCase();
                if (!target || region.indexOf(target) >= 0) warnings.push(warning);
            });
        });
        warnings.sort((left, right) => Number(right.level || 0) - Number(left.level || 0));
        return warnings[0] || null;
    }

    _fetchAustrianWarning() {
        const coordinates = String(this.location).split(',');
        const latitude = Number(coordinates[0]);
        const longitude = Number(coordinates[1]);
        if (latitude < 46.3 || latitude > 49.1 || longitude < 9.5 || longitude > 17.2) {
            return null;
        }
        const data = JSON.parse(this._fetchText(
            'https://warnungen.zamg.at/wsapp/api/getWarningsForCoords?lon=' +
            coordinates[1] + '&lat=' + coordinates[0] + '&lang=de'
        ));
        const warnings = data.properties && data.properties.warnings || [];
        warnings.sort((left, right) =>
            Number(right.properties.warnstufeid || 0) - Number(left.properties.warnstufeid || 0)
        );
        return warnings.length ? warnings[0].properties : null;
    }

    _checkForUpdate(silentIfCurrent = false) {
        if (this._updateCheck) return;
        try {
            this._fetchUpdateText(UPDATE_API_URL + '?t=' + Date.now(), (output) => {
                const revision = JSON.parse(output).sha;
                if (typeof revision !== 'string' || !/^[0-9a-f]{40}$/i.test(revision)) {
                    throw new Error('Ungültige GitHub-Revision');
                }
                const releaseUrl = RAW_BASE_URL + revision + '/' + RELEASE_DIRECTORY;
                this._fetchUpdateText(releaseUrl + 'metadata.json', (metadata) => {
                    const remote = JSON.parse(metadata);
                    if (remote.uuid !== this.metadata.uuid || typeof remote.version !== 'string' ||
                        !/^\d+(\.\d+)*$/.test(remote.version)) {
                        throw new Error('Ungültige Release-Metadaten');
                    }
                    const remoteParts = remote.version.split('.').map(Number);
                    const localParts = LOCAL_VERSION.split('.').map(Number);
                    let comparison = 0;
                    for (let i = 0; i < Math.max(remoteParts.length, localParts.length); i++) {
                        comparison = (remoteParts[i] || 0) - (localParts[i] || 0);
                        if (comparison !== 0) break;
                    }
                    if (comparison <= 0) {
                        if (!silentIfCurrent) this._notify(_('Das Desklet ist aktuell.'));
                        return;
                    }
                    this._notify(_('Update verfügbar: Version ') + remote.version);
                    const dialog = new ModalDialog.ConfirmDialog(
                        _('Version %s ist verfügbar. Jetzt installieren?').format(remote.version),
                        () => this._installUpdate(releaseUrl)
                    );
                    dialog.open();
                });
            });
        } catch (e) {
            this._updateCheckFailed(e);
        }
    }

    _fetchUpdateText(url, callback) {
        const process = Gio.Subprocess.new(
            ['curl', '-fsSL', '--max-time', '15', url],
            Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
        );
        this._updateCheck = process;
        process.communicate_utf8_async(null, null, (source, result) => {
            this._updateCheck = null;
            if (this._removed) return;
            try {
                const [, output, error] = source.communicate_utf8_finish(result);
                if (!source.get_successful()) throw new Error(error || 'Download fehlgeschlagen');
                callback(output);
            } catch (e) {
                this._updateCheckFailed(e);
            }
        });
    }

    _updateCheckFailed(error) {
        global.logError('TuX-Wetter Update-Prüfung: ' + error);
        this._notify(_('Update-Prüfung fehlgeschlagen.'));
    }

    _installUpdate(releaseUrl) {
        try {
            const files = ['desklet.js', 'metadata.json', 'settings-schema.json'];
            const contents = files.map((file) => this._fetchText(releaseUrl + file));
            for (let i = 0; i < files.length; i++) {
                const path = GLib.build_filenamev([
                    this.metadata.path,
                    files[i]
                ]);
                if (!GLib.file_set_contents(path, contents[i])) {
                    throw new Error('Datei konnte nicht geschrieben werden: ' + files[i]);
                }
            }
            this._notify(_('Update installiert. Cinnamon lädt es beim nächsten Reload.'));
        } catch (e) {
            global.logError('TuX-Wetter Update-Installation: ' + e);
            this._notify(_('Update konnte nicht installiert werden.'));
        }
    }

    _createWeatherIcon(width, height) {
        const area = new St.DrawingArea();
        area.set_size(width, height);
        area.weatherCode = null;
        area.isDay = true;
        area.connect('repaint', () => this._drawWeatherIcon(area));
        return area;
    }

    _setWeatherIcon(area, code, isDay = true) {
        area.weatherCode = code === null || code === undefined ? null : Number(code);
        area.isDay = isDay;
        area.queue_repaint();
    }

    _drawWeatherIcon(area) {
        if (area.weatherCode === null) return;
        const cr = area.get_context();
        const [width, height] = area.get_surface_size();
        cr.scale(width / 100, height / 100);
        const code = area.weatherCode;
        const cloudy = code !== 0;
        const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
        const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
        const fog = code === 45 || code === 48;
        if (code <= 2) {
            cr.setSourceRGBA(1, 0.84, 0.48, 1);
            if (area.isDay) {
                cr.arc(cloudy ? 34 : 50, cloudy ? 31 : 48, 21, 0, Math.PI * 2);
                cr.fill();
            } else {
                cr.moveTo(48, 8);
                cr.curveTo(16, 15, 15, 52, 39, 62);
                cr.curveTo(53, 68, 67, 63, 72, 53);
                cr.curveTo(48, 58, 31, 40, 35, 22);
                cr.curveTo(37, 15, 41, 10, 48, 8);
                cr.closePath();
                cr.fill();
            }
        }
        if (cloudy) {
            const gradient = new Cairo.LinearGradient(0, 30, 0, 78);
            gradient.addColorStopRGBA(0, 1, 1, 1, 1);
            gradient.addColorStopRGBA(1, 0.71, 0.78, 0.88, 1);
            cr.setSource(gradient);
            cr.moveTo(20, 72);
            cr.curveTo(6, 72, 7, 51, 24, 48);
            cr.curveTo(29, 29, 51, 26, 61, 43);
            cr.curveTo(84, 36, 98, 53, 91, 67);
            cr.curveTo(89, 72, 83, 74, 77, 74);
            cr.closePath();
            cr.fill();
        }
        if (rain) {
            cr.setSourceRGBA(0.35, 0.72, 1, 1);
            [32, 50, 68].forEach((x) => {
                cr.moveTo(x, 76);
                cr.curveTo(x - 5, 83, x - 5, 88, x, 88);
                cr.curveTo(x + 5, 88, x + 5, 83, x, 76);
                cr.fill();
            });
        } else if (snow) {
            cr.setSourceRGBA(0.93, 0.96, 1, 1);
            [32, 50, 68].forEach((x) => {
                cr.arc(x, 84, 3.5, 0, Math.PI * 2);
                cr.fill();
            });
        } else if (fog) {
            cr.setSourceRGBA(0.85, 0.9, 1, 0.95);
            cr.setLineWidth(4);
            [80, 88].forEach((y) => {
                cr.moveTo(22, y);
                cr.lineTo(78, y);
                cr.stroke();
            });
        }
        cr.$dispose();
    }

    _getDesc(code) {
        const descs = {
            0: 'Klar', 1: 'Überwiegend klar', 2: 'Teilweise bewölkt', 3: 'Bewölkt',
            45: 'Neblig', 48: 'Neblig', 51: 'Leichter Regen', 53: 'Regen', 55: 'Starker Regen',
            61: 'Regen', 63: 'Starker Regen', 65: 'Schauer', 71: 'Schnee', 73: 'Schnee',
            75: 'Starker Schnee', 77: 'Schneekörner', 80: 'Regenschauer', 81: 'Schauer',
            82: 'Starker Schauer', 85: 'Schneeschauer', 86: 'Starker Schneeschauer',
            95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Gewitter mit Hagel'
        };
        return descs[Number(code)] || 'Bewölkt';
    }

    _codeFromText(text) {
        const value = String(text || '').toLowerCase();
        if (value.indexOf('thunder') >= 0 || value.indexOf('gewitter') >= 0) return 95;
        if (value.indexOf('snow') >= 0 || value.indexOf('schnee') >= 0) return 71;
        if (value.indexOf('rain') >= 0 || value.indexOf('regen') >= 0 ||
            value.indexOf('drizzle') >= 0) return 61;
        if (value.indexOf('fog') >= 0 || value.indexOf('nebel') >= 0) return 45;
        if (value.indexOf('cloud') >= 0 || value.indexOf('bewölkt') >= 0) return 2;
        return 0;
    }

    _codeFromSymbol(symbol) {
        if (!symbol) return null;
        const text = String(symbol).toLowerCase();
        if (text.indexOf('thunder') >= 0) return 95;
        if (text.indexOf('snow') >= 0 || text.indexOf('sleet') >= 0) return 71;
        if (text.indexOf('rain') >= 0) return 61;
        if (text.indexOf('fog') >= 0) return 45;
        if (text.indexOf('partlycloudy') >= 0) return 2;
        if (text.indexOf('cloudy') >= 0) return 3;
        if (text.indexOf('fair') >= 0) return 1;
        if (text.indexOf('clearsky') >= 0) return 0;
        return null;
    }

    _normalizeMetNorway(data) {
        const series = data.properties.timeseries;
        if (!series || series.length === 0) throw new Error('MET Norway lieferte keine Daten');
        const values = series;
        const first = values[0].data.instant.details;
        const symbolFor = (item) => {
            const forecast = item.data.next_1_hours || item.data.next_6_hours || item.data.next_12_hours;
            return forecast && forecast.summary ? forecast.summary.symbol_code : null;
        };
        const currentSymbol = symbolFor(values[0]);
        const groups = new Map();
        values.forEach((item) => {
            const date = new Date(item.time);
            if (Number.isNaN(date.getTime())) return;
            const key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') +
                '-' + String(date.getDate()).padStart(2, '0');
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(item);
        });
        const daily = Array.from(groups, ([date, items]) => {
            const temperatures = items.map((item) => item.data.instant.details.air_temperature)
                .filter((value) => value !== null && value !== undefined && Number.isFinite(Number(value)))
                .map(Number);
            const item = items[Math.floor(items.length / 2)];
            return {
                date,
                temperature_2m_max: temperatures.length ? Math.max(...temperatures) : null,
                temperature_2m_min: temperatures.length ? Math.min(...temperatures) : null,
                weather_code: this._codeFromSymbol(symbolFor(item)),
                precipitation_probability_max: null
            };
        });
        return {
            current: {
                temperature_2m: Number(first.air_temperature),
                relative_humidity_2m: Number(first.relative_humidity),
                apparent_temperature: Number(first.air_temperature),
                weather_code: this._codeFromSymbol(currentSymbol),
                wind_speed_10m: Number(first.wind_speed),
                precipitation_probability: null,
                uv_index: 0,
                pressure_msl: Number(first.air_pressure_at_sea_level)
            },
            hourly: {
                time: values.map((item) => item.time),
                temperature_2m: values.map((item) =>
                    Number(item.data.instant.details.air_temperature)
                ),
                weather_code: values.map((item) => this._codeFromSymbol(symbolFor(item)))
            },
            daily: {
                time: daily.map((item) => item.date),
                weather_code: daily.map((item) => item.weather_code),
                temperature_2m_max: daily.map((item) => item.temperature_2m_max),
                temperature_2m_min: daily.map((item) => item.temperature_2m_min),
                precipitation_probability_max: daily.map((item) => item.precipitation_probability_max),
                sunrise: ['--:--'],
                sunset: ['--:--']
            }
        };
    }

    _normalizeWttr(data) {
        const current = data.current_condition[0];
        const today = data.weather[0];
        const weather = data.weather;
        const hourly = weather.flatMap((entry) => entry.hourly.map((hour) => ({
            ...hour, date: entry.date
        })));
        return {
            current: {
                temperature_2m: Number(current.temp_C),
                relative_humidity_2m: Number(current.humidity),
                apparent_temperature: Number(current.FeelsLikeC),
                weather_code: this._codeFromText(current.weatherDesc[0].value),
                wind_speed_10m: Number(current.windspeedKmph),
                precipitation_probability: current.chanceofrain === undefined ? null : Number(current.chanceofrain),
                uv_index: Number(current.uvIndex || 0),
                pressure_msl: Number(current.pressure)
            },
            hourly: {
                time: hourly.map((entry) => entry.date + 'T' +
                    String(Math.floor(Number(entry.time) / 100)).padStart(2, '0') + ':00'),
                temperature_2m: hourly.map((entry) => Number(entry.tempC)),
                weather_code: hourly.map((entry) => this._codeFromText(entry.weatherDesc[0].value))
            },
            daily: {
                time: weather.map((entry) => entry.date),
                weather_code: weather.map((entry) => this._codeFromText(entry.hourly[4].weatherDesc[0].value)),
                temperature_2m_max: weather.map((entry) => Number(entry.maxtempC)),
                temperature_2m_min: weather.map((entry) => Number(entry.mintempC)),
                precipitation_probability_max: weather.map((entry) =>
                    entry.hourly[4].chanceofrain === undefined ? null : Number(entry.hourly[4].chanceofrain)),
                sunrise: [today.astronomy[0].sunrise],
                sunset: [today.astronomy[0].sunset]
            }
        };
    }

    _fetchData(fast = false) {
        try {
            const coordinates = String(this.location || '52.52,13.405').split(',');
            if (coordinates.length !== 2) throw new Error('Ungültiger Standort');
            const latitude = encodeURIComponent(coordinates[0].trim());
            const longitude = encodeURIComponent(coordinates[1].trim());
            let cmd;
            if (this.weatherProvider === 'wttr-in') {
                cmd = `curl -s "https://wttr.in/${latitude},${longitude}?format=j1"`;
            } else if (this.weatherProvider === 'met-no') {
                cmd = `curl -s -A "TuX-Wetter/1.3" "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${latitude}&lon=${longitude}"`;
            } else {
                cmd = `curl -s "https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,is_day,wind_speed_10m,wind_direction_10m,precipitation_probability,uv_index,pressure_msl&hourly=temperature_2m,weather_code,is_day,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset&timezone=auto&forecast_days=11"`;
            }
            const process = Gio.Subprocess.new(
                ['sh', '-c', cmd],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
            );
            process.communicate_utf8_async(null, null, (source, result) => {
                try {
                    let [, output] = source.communicate_utf8_finish(result);
                    let j = JSON.parse(output);
                    if (this.weatherProvider === 'wttr-in') j = this._normalizeWttr(j);
                    if (this.weatherProvider === 'met-no') j = this._normalizeMetNorway(j);
                    this._applyWeatherData(j, latitude, longitude, fast);
                } catch (e) {
                    global.logError('TuX-Wetter Datenabruf: ' + e);
                    this.descLabel.set_text('Fehler');
                }
            });
        } catch (e) {
            global.logError('TuX-Wetter Datenabruf: ' + e);
            this.descLabel.set_text('Fehler');
        }
    }

    _applyWeatherData(j, latitude, longitude, fast) {
        try {
            if (!j.current) return;
            let c = j.current;
            this.providerLabel.set_text('Wetterdienst: ' + this._providerName());
            let air = null;
            if (!fast) {
                try {
                    air = JSON.parse(this._fetchText(
                        'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' +
                        latitude + '&longitude=' + longitude +
                        '&current=european_aqi,pm2_5,pm10&hourly=alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen&timezone=auto&forecast_days=1'
                    ));
                } catch (e) {
                    global.logError('TuX-Wetter Luftqualitätsdaten: ' + e);
                }
            }
            this.tempLabel.set_text(this._formatTemperature(c.temperature_2m));
            this.descLabel.set_text(this._getDesc(c.weather_code));
            this.windLabel.set_text(
                'Wind: ' + this._windArrow(c.wind_direction_10m) + ' ' +
                this._formatWind(c.wind_speed_10m)
            );
            this.rainLabel.set_text('Regen: ' + (c.precipitation_probability == null ?
                '--' : Math.round(c.precipitation_probability) + '%'));
            this.humidLabel.set_text('Feuchte: ' + c.relative_humidity_2m + '%');
            this.pressureLabel.set_text('Druck: ' + Math.round(c.pressure_msl || 0) + ' hPa');
            this.feelsLabel.set_text('gefühlt ' + this._formatTemperature(c.apparent_temperature));
            this._setWeatherIcon(this.currentIcon, c.weather_code, c.is_day !== 0);
            this.uvLabel.set_text('☀ UV-Index: ' + Math.round(c.uv_index));
            if (air && air.current) {
                this.airLabel.set_text('Luftqualität: ' + Math.round(air.current.european_aqi));
            }
            if (air && air.hourly) {
                const pollenValues = [
                    air.hourly.alder_pollen,
                    air.hourly.birch_pollen,
                    air.hourly.grass_pollen,
                    air.hourly.mugwort_pollen,
                    air.hourly.olive_pollen,
                    air.hourly.ragweed_pollen
                ].map((values) => Number(values && values[new Date().getHours()] || 0));
                this.pollenLabel.set_text(
                    'Pollenbelastung: ' + this._pollenText(Math.max.apply(null, pollenValues))
                );
            }
            if (!fast && this.showMoon) {
                try {
                    const moon = this._fetchMoon();
                    this.moonLabel.set_text(
                        '🌙 ' + moon.phase + ' (' + moon.illumination +
                        ') · Aufgang ' + moon.rise + ' · Untergang ' + moon.set
                    );
                } catch (e) {
                    global.logError('TuX-Wetter Monddaten: ' + e);
                    this.moonLabel.set_text('🌙 Mond: nicht verfügbar');
                }
            }
            if (c.weather_code >= 95) {
                this.warningLabel.set_text('⚠ Unwetterhinweis: ' + this._getDesc(c.weather_code));
                this.warningLabel.visible = true;
            } else {
                this.warningLabel.visible = false;
            }
            if (!fast && this.showWarnings) {
                try {
                    let warning = null;
                    try {
                        warning = this._fetchLocalWarning();
                    } catch (dwdError) {
                        global.logError('TuX-Wetter DWD-Warnungen: ' + dwdError);
                    }
                    if (!warning) warning = this._fetchAustrianWarning();
                    if (warning) {
                        this.warningLabel.set_text(
                            '⚠ ' + (warning.event || warning.text || 'Wetterwarnung') + ': ' +
                            String(warning.description || warning.meteotext || '').substring(0, 180)
                        );
                        this.warningLabel.visible = true;
                    }
                } catch (e) {
                    global.logError('TuX-Wetter regionale Warnungen: ' + e);
                }
            }
            this.feelsLabel.set_text(
                'Gefühlt: ' + this._formatTemperature(c.apparent_temperature)
            );
            this.todayRangeLabel.set_text(
                'Heute: ' +
                (j.daily ? this._formatTemperature(j.daily.temperature_2m_max[0]) : '--') + ' / ' +
                (j.daily ? this._formatTemperature(j.daily.temperature_2m_min[0]) : '--')
            );

            if (j.daily) {
                const sr = this._formatTime(j.daily.sunrise[0]);
                const ss = this._formatTime(j.daily.sunset[0]);
                this.sunriseLabel.set_text('Sonnenaufgang: ' + sr);
                this.sunsetLabel.set_text('Sonnenuntergang: ' + ss);
            }

            if (j.hourly && j.hourly.temperature_2m && j.hourly.weather_code) {
                this.hourlyData = j.hourly;
                this.rainNowLabel.set_text('Regenwahrscheinlichkeit: --');
                const now = new Date();
                const reference = c.time && !/[zZ]|[+-]\d\d:\d\d$/.test(c.time) ?
                    new Date(c.time) : now;
                reference.setMinutes(0, 0, 0);
                let idx = j.hourly.time ? j.hourly.time.findIndex((value) =>
                    new Date(value).getTime() >= reference.getTime()
                ) : 0;
                if (idx < 0) idx = j.hourly.temperature_2m.length;
                for (let i = 0; i < this.hourlyLabels.length; i++) {
                    const h = idx + i;
                    if (h < j.hourly.temperature_2m.length) {
                        const hour = j.hourly.time ? new Date(j.hourly.time[h]).getHours() : h % 24;
                        this.hourlyLabels[i].t.set_text(String(hour).padStart(2, '0') + ':00');
                        this._setWeatherIcon(this.hourlyLabels[i].ic, j.hourly.weather_code[h],
                            !j.hourly.is_day || j.hourly.is_day[h] !== 0);
                        this.hourlyLabels[i].te.set_text(this._formatTemperature(j.hourly.temperature_2m[h]));
                        if (i === 0 && j.hourly.precipitation_probability) {
                            this.rainNowLabel.set_text(
                                'Regenwahrscheinlichkeit: ' +
                                Math.round(j.hourly.precipitation_probability[h]) + '%'
                            );
                        }
                    } else {
                        this.hourlyLabels[i].t.set_text('--:--');
                        this._setWeatherIcon(this.hourlyLabels[i].ic, null);
                        this.hourlyLabels[i].te.set_text('--');
                    }
                }
            }

            this.dailyData = j.daily;
            this._renderDailyForecast(this.dailyData);
            const updated = new Date();
            this.lastUpdatedLabel.set_text(
                'Zuletzt aktualisiert: ' +
                String(updated.getHours()).padStart(2, '0') + ':' +
                String(updated.getMinutes()).padStart(2, '0')
            );
            GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
                this._fitCardToContent();
                return false;
            });
        } catch (e) {
            global.logError('TuX-Wetter Datenabruf: ' + e);
            this.descLabel.set_text('Fehler');
        }
    }

    on_desklet_added_to_desktop() {
        this._syncMoveLock();
        this._onSettingsChanged();
        this._fetchData();
        this._autoUpdateTimeout = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1500, () => {
            this._autoUpdateTimeout = 0;
            this._checkForUpdate(true);
            return false;
        });
    }

    on_desklet_removed() {
        this._removed = true;
        if (this._updateCheck) {
            this._updateCheck.force_exit();
            this._updateCheck = null;
        }
        this._draggable.inhibit = true;
        if (this._deskletLockChangedId) {
            global.settings.disconnect(this._deskletLockChangedId);
            this._deskletLockChangedId = 0;
        }
        if (this._timeout) {
            GLib.source_remove(this._timeout);
            this._timeout = 0;
        }
        if (this._settingsTimeout) {
            GLib.source_remove(this._settingsTimeout);
            this._settingsTimeout = 0;
        }
        if (this._locationFetchTimeout) {
            GLib.source_remove(this._locationFetchTimeout);
            this._locationFetchTimeout = 0;
        }
        if (this._autoUpdateTimeout) {
            GLib.source_remove(this._autoUpdateTimeout);
            this._autoUpdateTimeout = 0;
        }
    }

    on_desklet_clicked() {
        this._fetchData();
    }

    on_refresh_pressed() {
        this._fetchData();
    }
}

function main(metadata, desklet_id) {
    return new TuxWetterDesklet(metadata, desklet_id);
}
