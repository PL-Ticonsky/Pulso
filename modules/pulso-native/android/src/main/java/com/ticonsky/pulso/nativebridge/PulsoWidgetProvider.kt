package com.ticonsky.pulso.nativebridge

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class PulsoWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val snapshot = readSnapshot(context)
    ids.forEach { manager.updateAppWidget(it, buildViews(context, snapshot)) }
  }

  companion object {
    private const val PREFS = "pulso_widget_projection"
    private const val SNAPSHOT = "snapshot"

    fun storeAndUpdate(context: Context, json: String) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(SNAPSHOT, json).apply()
      val manager = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, PulsoWidgetProvider::class.java)
      manager.getAppWidgetIds(component).forEach {
        manager.updateAppWidget(it, buildViews(context, JSONObject(json)))
      }
    }

    private fun readSnapshot(context: Context): JSONObject = runCatching {
      JSONObject(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(SNAPSHOT, "{}") ?: "{}")
    }.getOrDefault(JSONObject())

    private fun buildViews(context: Context, data: JSONObject): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.pulso_widget)
      val state = data.optString("state", "empty")
      val sessionId = data.optString("sessionId", "")
      val currentDay = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
      val dayChanged = data.optString("localDay", "") != currentDay
      val color = runCatching { Color.parseColor(data.optString("color", "#6366F1")) }
        .getOrDefault(Color.parseColor("#6366F1"))
      views.setTextColor(R.id.widget_chronometer, color)
      views.setOnClickPendingIntent(R.id.widget_root, deepLink(context, "/timer", "open", sessionId, 10))

      if (state == "empty") {
        val today = if (dayChanged) 0 else data.optLong("todaySeconds", 0)
        views.setTextViewText(R.id.widget_activity, "Sin actividad en curso")
        views.setTextViewText(R.id.widget_category, "Tiempo registrado hoy")
        views.setChronometer(R.id.widget_chronometer, SystemClock.elapsedRealtime() - today * 1000, null, false)
        views.setTextViewText(R.id.widget_status, data.optString("goalLabel", "Sin actividad en curso"))
        views.setTextViewText(R.id.widget_primary, "Comenzar")
        views.setOnClickPendingIntent(R.id.widget_primary, deepLink(context, "/timer", "start", "", 11))
        views.setViewVisibility(R.id.widget_finish, View.GONE)
      } else {
        val duration = data.optLong("durationSeconds", 0)
        views.setTextViewText(R.id.widget_activity, data.optString("activity", "Actividad en curso"))
        views.setTextViewText(R.id.widget_category, data.optString("category", "Pulso"))
        views.setChronometer(
          R.id.widget_chronometer,
          SystemClock.elapsedRealtime() - duration * 1000,
          null,
          state == "running"
        )
        views.setTextViewText(R.id.widget_status, if (state == "paused") "EN PAUSA" else "EN CURSO")
        views.setTextViewText(R.id.widget_primary, if (state == "paused") "Reanudar" else "Pausar")
        views.setOnClickPendingIntent(
          R.id.widget_primary,
          deepLink(context, "/timer", if (state == "paused") "resume" else "pause", sessionId, 12)
        )
        views.setViewVisibility(R.id.widget_finish, View.VISIBLE)
        views.setOnClickPendingIntent(R.id.widget_finish, deepLink(context, "/timer", "finish", sessionId, 13))
      }
      return views
    }

    private fun deepLink(context: Context, path: String, action: String, sessionId: String, code: Int): PendingIntent {
      val uri = Uri.parse("pulso://$path?action=$action&sessionId=$sessionId&source=widget")
      val intent = Intent(Intent.ACTION_VIEW, uri).setPackage(context.packageName)
      return PendingIntent.getActivity(
        context,
        code,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }
  }
}
