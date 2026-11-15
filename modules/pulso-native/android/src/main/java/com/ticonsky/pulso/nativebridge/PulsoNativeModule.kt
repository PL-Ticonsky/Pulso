package com.ticonsky.pulso.nativebridge

import android.app.NotificationManager
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PulsoNativeModule : Module() {
  private val context get() = appContext.reactContext ?: error("Android context unavailable")

  override fun definition() = ModuleDefinition {
    Name("PulsoNative")

    AsyncFunction("updateWidgetAsync") { snapshot: String ->
      PulsoWidgetProvider.storeAndUpdate(context, snapshot)
    }

    AsyncFunction("isWidgetPinningSupportedAsync") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
        AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported
    }

    AsyncFunction("requestPinWidgetAsync") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@AsyncFunction false
      val manager = AppWidgetManager.getInstance(context)
      if (!manager.isRequestPinAppWidgetSupported) return@AsyncFunction false
      manager.requestPinAppWidget(ComponentName(context, PulsoWidgetProvider::class.java), null, null)
    }

    AsyncFunction("getLiveUpdateStatusAsync") {
      val compatible = Build.VERSION.SDK_INT >= 36
      val managerCompat = NotificationManagerCompat.from(context)
      val allowed = compatible && managerCompat.canPostPromotedNotifications()
      var requested = false
      var promotable = false
      var promoted = false
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val manager = context.getSystemService(NotificationManager::class.java)
        val active = manager.activeNotifications.firstOrNull { it.tag == "pulso-live-timer" }
          ?: manager.activeNotifications.firstOrNull {
            it.notification.extras?.getString("expo.modules.notifications.request.identifier") == "pulso-live-timer"
          }
        active?.notification?.let { notification ->
          requested = NotificationCompat.isRequestPromotedOngoing(notification)
          promotable = NotificationCompat.hasPromotableCharacteristics(notification)
          promoted = notification.flags and 0x00040000 != 0
        }
      }
      Bundle().apply {
        putBoolean("compatible", compatible)
        putBoolean("allowed", allowed)
        putBoolean("requested", requested)
        putBoolean("promotable", promotable)
        putBoolean("promoted", promoted)
        putBoolean("settingsAvailable", promotionSettingsIntent()?.resolveActivity(context.packageManager) != null)
      }
    }

    AsyncFunction("openLiveUpdateSettingsAsync") {
      val intent = promotionSettingsIntent() ?: return@AsyncFunction false
      if (intent.resolveActivity(context.packageManager) == null) return@AsyncFunction false
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
      true
    }
  }

  private fun promotionSettingsIntent(): Intent? {
    if (Build.VERSION.SDK_INT < 36) return null
    return Intent("android.settings.APP_NOTIFICATION_PROMOTION_SETTINGS").apply {
      putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
    }
  }
}
