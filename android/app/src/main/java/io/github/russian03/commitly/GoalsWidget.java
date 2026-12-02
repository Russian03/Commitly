package io.github.russian03.commitly;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Las últimas semanas a la izquierda y, a la derecha, lo que falta por cumplir hoy. */
public class GoalsWidget extends AppWidgetProvider {

    private static final String PREFERENCES = "widget";
    private static final String SNAPSHOT = "snapshot";
    private static final String ACTION_NEW_DAY = "io.github.russian03.commitly.NEW_DAY";

    /** La hora a la que empieza el día, igual que en domain/points.ts. */
    private static final int DAY_START_HOUR = 8;

    private static final int WEEKS = 7;
    private static final int CELL = 36;
    private static final int GAP = 6;

    static void save(Context context, String snapshot) {
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).edit().putString(SNAPSHOT, snapshot).apply();
        refresh(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (ACTION_NEW_DAY.equals(intent.getAction())) {
            refresh(context);
        } else {
            super.onReceive(context, intent);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    @Override
    public void onDisabled(Context context) {
        context.getSystemService(AlarmManager.class).cancel(newDayIntent(context));
    }

    private static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, GoalsWidget.class));
        if (ids.length == 0) return;
        manager.updateAppWidget(ids, draw(context));
        scheduleNewDay(context);
    }

    private static PendingIntent newDayIntent(Context context) {
        Intent intent = new Intent(context, GoalsWidget.class).setAction(ACTION_NEW_DAY);
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE);
    }

    /** Un aviso sin exactitud, que no necesita permisos ni despierta el móvil. */
    private static void scheduleNewDay(Context context) {
        Calendar next = Calendar.getInstance();
        if (next.get(Calendar.HOUR_OF_DAY) >= DAY_START_HOUR) next.add(Calendar.DAY_OF_MONTH, 1);
        next.set(Calendar.HOUR_OF_DAY, DAY_START_HOUR);
        next.set(Calendar.MINUTE, 0);
        next.set(Calendar.SECOND, 5);
        context.getSystemService(AlarmManager.class).set(AlarmManager.RTC, next.getTimeInMillis(), newDayIntent(context));
    }

    private static RemoteViews draw(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.goals_widget);
        Intent open = new Intent(context, MainActivity.class);
        views.setOnClickPendingIntent(R.id.widget, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE));

        // De madrugada el día sigue siendo el de ayer.
        Calendar today = Calendar.getInstance();
        today.add(Calendar.HOUR_OF_DAY, -DAY_START_HOUR);

        String saved = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE).getString(SNAPSHOT, null);
        JSONObject snapshot = null;
        try {
            if (saved != null) snapshot = new JSONObject(saved);
        } catch (JSONException ignored) {
            // Un resumen ilegible se trata como si no hubiera: la app mandará otro.
        }

        views.setImageViewBitmap(R.id.widget_grid, grid(context, snapshot, today));
        drawToday(context, views, snapshot, today);
        return views;
    }

    private static void drawToday(Context context, RemoteViews views, JSONObject snapshot, Calendar today) {
        views.setViewVisibility(R.id.widget_slides, View.GONE);
        views.setViewVisibility(R.id.widget_single, View.GONE);
        views.setViewVisibility(R.id.widget_medal, View.GONE);
        views.setViewVisibility(R.id.widget_message, View.GONE);
        views.removeAllViews(R.id.widget_slides);

        if (snapshot == null) {
            showMessage(views, context.getString(R.string.widget_open));
            return;
        }

        boolean current = dayKey(today).equals(snapshot.optString("day"));
        // Lunes es 0. Sin abrir la app desde otro día, falta todo lo que toca hoy.
        int weekday = (today.get(Calendar.DAY_OF_WEEK) + 5) % 7;
        JSONArray week = snapshot.optJSONArray("week");
        JSONArray pending = current ? snapshot.optJSONArray("pending") : week == null ? null : week.optJSONArray(weekday);
        int total = current ? snapshot.optInt("total") : pending == null ? 0 : pending.length();

        if (total == 0) {
            JSONObject labels = snapshot.optJSONObject("labels");
            String key = hasGoals(week) ? "rest" : "empty";
            showMessage(views, labels == null ? "" : labels.optString(key));
            return;
        }

        List<Integer> drawings = new ArrayList<>();
        for (int i = 0; pending != null && i < pending.length(); i++) drawings.add(drawing(pending.optString(i)));

        if (drawings.isEmpty()) {
            views.setViewVisibility(R.id.widget_medal, View.VISIBLE);
        } else if (drawings.size() == 1) {
            // Con una sola no hay pase: se quedaría entrando y saliendo ella misma.
            views.setViewVisibility(R.id.widget_single, View.VISIBLE);
            views.setImageViewResource(R.id.widget_single, drawings.get(0));
        } else {
            views.setViewVisibility(R.id.widget_slides, View.VISIBLE);
            for (int resource : drawings) {
                RemoteViews slide = new RemoteViews(context.getPackageName(), R.layout.goals_widget_slide);
                slide.setImageViewResource(R.id.widget_slide, resource);
                views.addView(R.id.widget_slides, slide);
            }
        }
    }

    private static void showMessage(RemoteViews views, String text) {
        views.setViewVisibility(R.id.widget_message, View.VISIBLE);
        views.setTextViewText(R.id.widget_message, text);
    }

    private static boolean hasGoals(JSONArray week) {
        for (int i = 0; week != null && i < week.length(); i++) {
            JSONArray day = week.optJSONArray(i);
            if (day != null && day.length() > 0) return true;
        }
        return false;
    }

    private static String dayKey(Calendar day) {
        return String.format(Locale.ROOT, "%04d-%02d-%02d", day.get(Calendar.YEAR), day.get(Calendar.MONTH) + 1, day.get(Calendar.DAY_OF_MONTH));
    }

    /** Una columna por semana, de lunes a domingo, con la actual a la derecha. */
    private static Bitmap grid(Context context, JSONObject snapshot, Calendar today) {
        int side = WEEKS * CELL + (WEEKS - 1) * GAP;
        Bitmap bitmap = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setStrokeWidth(2);
        int[] colors = { R.color.level_0, R.color.level_1, R.color.level_2, R.color.level_3, R.color.level_4 };
        JSONObject levels = snapshot == null ? null : snapshot.optJSONObject("levels");

        int weekday = (today.get(Calendar.DAY_OF_WEEK) + 5) % 7;
        Calendar day = (Calendar) today.clone();
        // A mediodía, los cambios de hora no mueven ningún día.
        day.set(Calendar.HOUR_OF_DAY, 12);
        day.add(Calendar.DAY_OF_MONTH, -weekday - 7 * (WEEKS - 1));
        int past = 7 * (WEEKS - 1) + weekday;

        for (int index = 0; index < WEEKS * 7; index++) {
            float left = (index / 7) * (CELL + GAP);
            float top = (index % 7) * (CELL + GAP);
            if (index <= past) {
                int level = levels == null ? 0 : levels.optInt(dayKey(day));
                paint.setStyle(Paint.Style.FILL);
                paint.setColor(context.getColor(colors[Math.max(0, Math.min(4, level))]));
                canvas.drawRoundRect(left, top, left + CELL, top + CELL, 6, 6, paint);
            } else {
                paint.setStyle(Paint.Style.STROKE);
                paint.setColor(context.getColor(R.color.outline));
                canvas.drawRoundRect(left + 1, top + 1, left + CELL - 1, top + CELL - 1, 6, 6, paint);
            }
            day.add(Calendar.DAY_OF_MONTH, 1);
        }
        return bitmap;
    }

    /** Escrito uno a uno para que la compilación de publicación no dé por sobrantes los dibujos. */
    private static int drawing(String id) {
        switch (id) {
            case "read": return R.drawable.goal_read;
            case "study": return R.drawable.goal_study;
            case "exercise": return R.drawable.goal_exercise;
            case "run": return R.drawable.goal_run;
            case "bike": return R.drawable.goal_bike;
            case "water": return R.drawable.goal_water;
            case "fruit": return R.drawable.goal_fruit;
            case "diet": return R.drawable.goal_diet;
            case "meditate": return R.drawable.goal_meditate;
            case "journal": return R.drawable.goal_journal;
            case "sleep": return R.drawable.goal_sleep;
            case "wakeUp": return R.drawable.goal_wake_up;
            case "noSmoking": return R.drawable.goal_no_smoking;
            case "skincare": return R.drawable.goal_skincare;
            case "chores": return R.drawable.goal_chores;
            case "inbox": return R.drawable.goal_inbox;
            case "social": return R.drawable.goal_social;
            case "music": return R.drawable.goal_music;
            case "pet": return R.drawable.goal_pet;
            case "plants": return R.drawable.goal_plants;
            case "art": return R.drawable.goal_art;
            case "cooking": return R.drawable.goal_cooking;
            case "savings": return R.drawable.goal_savings;
            default: return R.drawable.goal_custom;
        }
    }
}
