#!/usr/bin/env python3
"""Widget da tela inicial: botão "Iniciar viagem" (dez/2026).

Tocar no widget abre uma tela invisível (IniciarViagemActivity) que abre o app com o endereço
fernweh://gravar?t=<hora do toque>. O app vê esse endereço e começa a gravar o trajeto.
A hora do toque garante que um toque só inicia uma gravação, mesmo se o Android reabrir o app depois.
"""
import json
from pathlib import Path


def aplicar(app_dir):
    app_dir = Path(app_dir)
    cfg = json.loads((app_dir / "capacitor.config.json").read_text(encoding="utf-8"))
    pkg = cfg["appId"]
    main = app_dir / "android" / "app" / "src" / "main"
    java = main / "java" / Path(*pkg.split("."))
    res = main / "res"
    assert (java / "MainActivity.java").exists(), "MainActivity.java não encontrado em " + str(java)

    (java / "IniciarViagemActivity.java").write_text(f"""package {pkg};

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

public class IniciarViagemActivity extends Activity {{
    @Override
    protected void onCreate(Bundle savedInstanceState) {{
        super.onCreate(savedInstanceState);
        Intent i = new Intent(this, MainActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.setData(Uri.parse("fernweh://gravar?t=" + System.currentTimeMillis()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(i);
        finish();
    }}
}}
""", encoding="utf-8")

    (java / "IniciarViagemWidget.java").write_text(f"""package {pkg};

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

public class IniciarViagemWidget extends AppWidgetProvider {{
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {{
        Intent i = new Intent(context, IniciarViagemActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(context, 0, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        for (int id : ids) {{
            RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_iniciar);
            v.setOnClickPendingIntent(R.id.widget_raiz, pi);
            manager.updateAppWidget(id, v);
        }}
    }}
}}
""", encoding="utf-8")

    (res / "layout").mkdir(parents=True, exist_ok=True)
    (res / "layout" / "widget_iniciar.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_raiz"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_fundo"
    android:gravity="center"
    android:orientation="horizontal"
    android:paddingLeft="12dp"
    android:paddingRight="16dp">

    <ImageView
        android:layout_width="36dp"
        android:layout_height="36dp"
        android:contentDescription="@null"
        android:src="@mipmap/ic_launcher" />

    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginLeft="10dp"
        android:orientation="vertical">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="@string/widget_botao"
            android:textColor="#FFFFFF"
            android:textSize="16sp"
            android:textStyle="bold" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="@string/widget_sub"
            android:textColor="#FFB49A"
            android:textSize="12sp" />
    </LinearLayout>
</LinearLayout>
""", encoding="utf-8")

    (res / "drawable").mkdir(parents=True, exist_ok=True)
    (res / "drawable" / "widget_fundo.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#F20D1416" />
    <stroke android:width="2dp" android:color="#FF6A3D" />
    <corners android:radius="24dp" />
</shape>
""", encoding="utf-8")

    (res / "xml").mkdir(parents=True, exist_ok=True)
    (res / "xml" / "widget_iniciar_info.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/widget_desc"
    android:initialLayout="@layout/widget_iniciar"
    android:minWidth="180dp"
    android:minHeight="56dp"
    android:previewLayout="@layout/widget_iniciar"
    android:resizeMode="horizontal|vertical"
    android:targetCellHeight="1"
    android:targetCellWidth="3"
    android:updatePeriodMillis="0"
    android:widgetCategory="home_screen" />
""", encoding="utf-8")

    st = res / "values" / "strings.xml"
    x = st.read_text(encoding="utf-8")
    if "widget_botao" not in x:
        x = x.replace("</resources>", """    <string name="widget_nome">Iniciar viagem</string>
    <string name="widget_botao">Iniciar viagem</string>
    <string name="widget_sub">Fernweh · gravar o trajeto</string>
    <string name="widget_desc">Um toque abre o Fernweh já gravando a viagem</string>
</resources>""")
        st.write_text(x, encoding="utf-8")

    man = main / "AndroidManifest.xml"
    m = man.read_text(encoding="utf-8")
    if "IniciarViagemWidget" not in m:
        bloco = """        <activity
            android:name=".IniciarViagemActivity"
            android:excludeFromRecents="true"
            android:exported="false"
            android:noHistory="true"
            android:taskAffinity=""
            android:theme="@android:style/Theme.Translucent.NoTitleBar" />

        <receiver
            android:name=".IniciarViagemWidget"
            android:exported="false"
            android:label="@string/widget_nome">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_iniciar_info" />
        </receiver>
    </application>"""
        assert m.count("</application>") == 1, "manifesto sem </application>"
        m = m.replace("    </application>", bloco, 1) if "    </application>" in m else m.replace("</application>", bloco, 1)
        man.write_text(m, encoding="utf-8")

    print("Widget Iniciar viagem adicionado")


if __name__ == "__main__":
    aplicar(Path(__file__).resolve().parent.parent)
