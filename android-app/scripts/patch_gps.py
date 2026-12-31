#!/usr/bin/env python3
"""Reforço da gravação do trajeto (dez/2026).

O plugin @capacitor-community/background-geolocation só entrega cada ponto do GPS para a tela do app (WebView).
Se o Android derruba a tela do app com a tela apagada, os pontos que chegam nesse tempo se perdem, e a viagem
fica com um pedaço em linha reta ("teletransporte"). Este script muda o código do plugin (em node_modules,
antes do Gradle compilar) para:

- guardar cada ponto também num arquivo do aparelho (files/fernweh-trajeto.csv), direto do serviço de GPS;
- o app ler e limpar esse arquivo (fernwehLerTrajeto / fernwehLimparTrajeto);
- o app ver e pedir a liberação da economia de bateria (fernwehBateria / fernwehLiberarBateria).

Chamado pelo patch_android.py. Para de propósito (assert) se o plugin mudar de versão e o texto não bater.
"""
from pathlib import Path

PKG = "node_modules/@capacitor-community/background-geolocation/android/src/main"
JAVA = "java/com/equimaps/capacitor_background_geolocation"


def _troca(s, antes, depois, nome):
    assert antes in s, f"patch_gps: trecho não encontrado ({nome}). O plugin mudou de versão?"
    return s.replace(antes, depois, 1)


SERVICO_CAMPOS = '''    private HashSet<Watcher> watchers = new HashSet<Watcher>();

    // ---- Fernweh: cada ponto do GPS vai também para um arquivo no aparelho ----
    // Assim o trajeto não se perde se o Android derrubar a tela do app durante a gravação.
    static final String FERNWEH_ARQ = "fernweh-trajeto.csv";
    static final Object FERNWEH_LOCK = new Object();
    private double fwLat = 999, fwLon = 999;
    private long fwT = 0;

    void fernwehZerarUltimo() {
        fwLat = 999;
        fwLon = 999;
        fwT = 0;
    }

    void fernwehGuardar(Location l) {
        if (l == null) {
            return;
        }
        try {
            long t = l.getTime() > 0 ? l.getTime() : System.currentTimeMillis();
            if (fwLat < 900) {
                float[] d = new float[1];
                Location.distanceBetween(fwLat, fwLon, l.getLatitude(), l.getLongitude(), d);
                // parado: um ponto a cada 30 s (mostra que a gravação estava viva)
                if (d[0] < 10 && t - fwT < 30000 && t >= fwT) {
                    return;
                }
            }
            fwLat = l.getLatitude();
            fwLon = l.getLongitude();
            fwT = t;
            String linha = String.format(java.util.Locale.US, "%.6f,%.6f,%s,%d,%s,%s\\n",
                    l.getLatitude(),
                    l.getLongitude(),
                    l.hasAltitude() ? String.valueOf(Math.round(l.getAltitude())) : "",
                    t,
                    l.hasAccuracy() ? String.valueOf(Math.round(l.getAccuracy())) : "",
                    l.hasSpeed() ? String.format(java.util.Locale.US, "%.1f", l.getSpeed()) : "");
            synchronized (FERNWEH_LOCK) {
                java.io.FileOutputStream fo = new java.io.FileOutputStream(
                        new java.io.File(getFilesDir(), FERNWEH_ARQ), true);
                try {
                    fo.write(linha.getBytes("UTF-8"));
                } finally {
                    fo.close();
                }
            }
        } catch (Exception e) {
            Logger.error("Fernweh: falha ao guardar ponto", e);
        }
    }
'''

SERVICO_CALLBACK_ANTES = '''                public void onLocationResult(LocationResult locationResult) {
                    Location location = locationResult.getLastLocation();'''
SERVICO_CALLBACK_DEPOIS = '''                public void onLocationResult(LocationResult locationResult) {
                    for (Location fwLoc : locationResult.getLocations()) {
                        BackgroundGeolocationService.this.fernwehGuardar(fwLoc);
                    }
                    Location location = locationResult.getLastLocation();'''

SERVICO_BINDER_ANTES = '''        void stopService() {'''
SERVICO_BINDER_DEPOIS = '''        void fernwehZerar() {
            BackgroundGeolocationService.this.fernwehZerarUltimo();
        }

        void stopService() {'''

PLUGIN_METODOS_ANTES = '''    @PluginMethod()
    public void openSettings(PluginCall call) {'''
PLUGIN_METODOS_DEPOIS = '''    // ---- Fernweh: trajeto guardado no aparelho e economia de bateria ----
    @PluginMethod()
    public void fernwehLerTrajeto(PluginCall call) {
        try {
            java.io.File f = new java.io.File(getContext().getFilesDir(), BackgroundGeolocationService.FERNWEH_ARQ);
            String s = "";
            synchronized (BackgroundGeolocationService.FERNWEH_LOCK) {
                if (f.exists()) {
                    byte[] b = new byte[(int) f.length()];
                    java.io.FileInputStream fi = new java.io.FileInputStream(f);
                    try {
                        int off = 0;
                        while (off < b.length) {
                            int n = fi.read(b, off, b.length - off);
                            if (n < 0) {
                                break;
                            }
                            off += n;
                        }
                        s = new String(b, 0, off, "UTF-8");
                    } finally {
                        fi.close();
                    }
                }
            }
            JSObject r = new JSObject();
            r.put("csv", s);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Não consegui ler o trajeto guardado.");
        }
    }

    @PluginMethod()
    public void fernwehLimparTrajeto(PluginCall call) {
        synchronized (BackgroundGeolocationService.FERNWEH_LOCK) {
            new java.io.File(getContext().getFilesDir(), BackgroundGeolocationService.FERNWEH_ARQ).delete();
        }
        if (service != null) {
            service.fernwehZerar();
        }
        call.resolve();
    }

    @PluginMethod()
    public void fernwehBateria(PluginCall call) {
        boolean liberada = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            android.os.PowerManager pm = (android.os.PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            liberada = pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
        }
        JSObject r = new JSObject();
        r.put("liberada", liberada);
        call.resolve(r);
    }

    @PluginMethod()
    public void fernwehLiberarBateria(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            i.setData(Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e2) {
                call.reject("Não consegui abrir a tela da bateria.");
            }
        }
    }

    // ---- Fernweh: abre o Instagram ou o Estrada X já com a imagem da viagem ----
    @PluginMethod()
    public void fernwehPostar(PluginCall call) {
        String caminho = call.getString("uri");
        String pacote = call.getString("pacote");
        String texto = call.getString("texto", "");
        if (caminho == null) {
            call.reject("sem_imagem");
            return;
        }
        try {
            java.io.File f = new java.io.File(Uri.parse(caminho).getPath());
            Uri cu = androidx.core.content.FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("image/png");
            i.putExtra(Intent.EXTRA_STREAM, cu);
            i.putExtra(Intent.EXTRA_TEXT, texto);
            i.setClipData(android.content.ClipData.newRawUri("", cu));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            if (pacote != null && pacote.length() > 0) {
                i.setPackage(pacote);
            }
            getContext().startActivity(i);
            call.resolve();
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("nao_instalado");
        } catch (Exception e) {
            call.reject("erro_postar: " + e.getMessage());
        }
    }

    @PluginMethod()
    public void openSettings(PluginCall call) {'''

MANIFEST_ANTES = '''    <uses-feature android:name="android.hardware.location.gps" />'''
MANIFEST_DEPOIS = '''    <uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
    <uses-feature android:name="android.hardware.location.gps" />'''


def aplicar(app_dir):
    base = Path(app_dir) / PKG
    srv = base / JAVA / "BackgroundGeolocationService.java"
    plg = base / JAVA / "BackgroundGeolocation.java"
    man = base / "AndroidManifest.xml"

    s = srv.read_text(encoding="utf-8")
    if "fernwehGuardar" not in s:
        s = _troca(s, "    private HashSet<Watcher> watchers = new HashSet<Watcher>();\n", SERVICO_CAMPOS, "campos do serviço")
        s = _troca(s, SERVICO_CALLBACK_ANTES, SERVICO_CALLBACK_DEPOIS, "callback de localização")
        s = _troca(s, SERVICO_BINDER_ANTES, SERVICO_BINDER_DEPOIS, "binder do serviço")
        srv.write_text(s, encoding="utf-8")

    p = plg.read_text(encoding="utf-8")
    if "fernwehLerTrajeto" not in p:
        p = _troca(p, PLUGIN_METODOS_ANTES, PLUGIN_METODOS_DEPOIS, "métodos do plugin")
        plg.write_text(p, encoding="utf-8")

    m = man.read_text(encoding="utf-8")
    if "REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" not in m:
        m = _troca(m, MANIFEST_ANTES, MANIFEST_DEPOIS, "manifesto do plugin")
        man.write_text(m, encoding="utf-8")

    print("GPS reforçado: pontos guardados no aparelho + botão da bateria")


if __name__ == "__main__":
    aplicar(Path(__file__).resolve().parent.parent)
