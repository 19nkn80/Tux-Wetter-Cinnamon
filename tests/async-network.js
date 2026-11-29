const GLib = imports.gi.GLib;
const ByteArray = imports.byteArray;
const source = ByteArray.toString(GLib.file_get_contents('desklet.js')[1]);
const fakeGio = {
    SubprocessFlags: {STDOUT_PIPE: 1, STDERR_PIPE: 2},
    Subprocess: {
        new(argv) {
            return {
                communicate_utf8_async(_input, _cancellable, callback) {
                    GLib.timeout_add(GLib.PRIORITY_DEFAULT, 150, () => {
                        callback(this, null);
                        return GLib.SOURCE_REMOVE;
                    });
                },
                communicate_utf8_finish() { return [true, argv[argv.length - 1], '']; },
                get_successful() { return true; }
            };
        }
    }
};
const fakeImports = {
    gi: {St: {}, Clutter: {}, Gio: fakeGio, GLib},
    ui: {desklet: {Desklet: class {}}, main: {}, modalDialog: {}, settings: {}}
};
const create = new Function('imports', 'global', '_', source + '\nreturn TuxWetterDesklet;');
const Desklet = create(fakeImports, {logError: (error) => printerr(error)}, (value) => value);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const deferred = () => {
    let resolve;
    const promise = new Promise((done) => { resolve = done; });
    return {promise, resolve};
};

async function run() {
    const desklet = Object.create(Desklet.prototype);
    let ticked = false;
    GLib.timeout_add(GLib.PRIORITY_DEFAULT, 20, () => {
        ticked = true;
        return GLib.SOURCE_REMOVE;
    });
    const download = desklet._fetchText('https://example.test/data');
    assert(!ticked, 'download blocked the main loop');
    assert(await download === 'https://example.test/data', 'download result incorrect');
    assert(ticked, 'main loop did not run while download was pending');

    fakeGio.Subprocess = imports.gi.Gio.Subprocess;
    fakeGio.SubprocessFlags = imports.gi.Gio.SubprocessFlags;
    const url = GLib.filename_to_uri(GLib.get_current_dir() + '/metadata.json', null);
    const metadata = JSON.parse(await desklet._fetchText(url));
    assert(metadata.uuid === 'tux-wetter@cinnamon-desklet', 'real curl response incorrect');
    let failed = false;
    try {
        await desklet._fetchText(url + '.missing');
    } catch (e) {
        failed = true;
    }
    assert(failed, 'failed download was not reported');

    desklet._weatherRequestId = 0;
    desklet._removed = false;
    desklet.location = '1,2';
    desklet.weatherProvider = 'open-meteo';
    const oldRequest = deferred();
    const newRequest = deferred();
    desklet._fetchText = () => desklet.location === '1,2' ? oldRequest.promise : newRequest.promise;
    const applied = [];
    desklet._applyWeatherData = (data) => applied.push(data.current.name);
    const oldFetch = desklet._fetchData();
    desklet.location = '3,4';
    const newFetch = desklet._fetchData();
    newRequest.resolve('{"current":{"name":"new"}}');
    await newFetch;
    oldRequest.resolve('{"current":{"name":"old"}}');
    await oldFetch;
    assert(applied.join(',') === 'new', 'stale weather request overwrote new data');

    const moon = deferred();
    const air = deferred();
    const warning = deferred();
    const values = [];
    desklet._weatherRequestId = 3;
    desklet.showMoon = true;
    desklet.showWarnings = true;
    desklet._fetchText = () => air.promise;
    desklet._fetchMoon = () => moon.promise;
    desklet._fetchLocalWarning = () => warning.promise;
    desklet.airLabel = {set_text: (text) => values.push(text)};
    desklet.pollenLabel = {set_text: (text) => values.push(text)};
    desklet.moonLabel = {set_text: (text) => values.push(text)};
    desklet.warningLabel = {set_text: (text) => values.push(text)};
    desklet._fetchSupplementaryData('1', '2', 3);
    air.resolve('{"current":{"european_aqi":42}}');
    await air.promise;
    await Promise.resolve();
    assert(values.join(',') === 'Luftqualität: 42', 'air data waited for unrelated services');
    values.length = 0;
    desklet._weatherRequestId++;
    moon.resolve({phase: 'Vollmond', illumination: '100%', rise: '1', set: '2'});
    warning.resolve({event: 'Warnung'});
    await Promise.all([air.promise, moon.promise, warning.promise]);
    await Promise.resolve();
    assert(values.length === 0, 'stale supplementary data changed the display');
}

const loop = new GLib.MainLoop(null, false);
run().then(() => {
    print('Async network tests passed');
    loop.quit();
}).catch((error) => {
    printerr(error.stack || error);
    loop.quit();
    imports.system.exit(1);
});
loop.run();
