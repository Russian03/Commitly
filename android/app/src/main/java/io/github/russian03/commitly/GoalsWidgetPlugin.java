package io.github.russian03.commitly;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Recibe de la app el resumen que dibuja el widget. */
@CapacitorPlugin(name = "GoalsWidget")
public class GoalsWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String snapshot = call.getString("snapshot");
        if (snapshot == null) {
            call.reject("Falta el resumen");
            return;
        }
        GoalsWidget.save(getContext(), snapshot);
        call.resolve();
    }
}
