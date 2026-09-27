/*
 * Copyright 2020 Google Inc.
 *
 * Licensed under the Apache License, Version 2.0
 */

package app.web.pharmacy_management_syst_7f274.twa;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;

public class LauncherActivity
        extends com.google.androidbrowserhelper.trusted.LauncherActivity {

    private boolean handleSmsIntent(Intent intent) {
        if (intent == null) {
            return false;
        }

        Uri data = intent.getData();

        if (data == null) {
            return false;
        }

        String scheme = data.getScheme();

        if (scheme == null) {
            return false;
        }

        if (!scheme.equalsIgnoreCase("sms")
                && !scheme.equalsIgnoreCase("smsto")) {
            return false;
        }

        try {
            String phone = data.getSchemeSpecificPart();

            if (phone == null) {
                return false;
            }

            int questionMark = phone.indexOf("?");

            if (questionMark >= 0) {
                phone = phone.substring(0, questionMark);
            }

            String body = data.getQueryParameter("body");

            Intent smsIntent = new Intent(Intent.ACTION_SENDTO);
            smsIntent.setData(Uri.parse("smsto:" + phone));

            if (body != null && !body.isEmpty()) {
                smsIntent.putExtra("sms_body", body);
            }

            startActivity(smsIntent);
            finish();

            return true;

        } catch (ActivityNotFoundException e) {
            return false;

        } catch (Exception e) {
            return false;
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {

        if (handleSmsIntent(getIntent())) {
            return;
        }

        super.onCreate(savedInstanceState);

        // Portrait orientation.
        if (Build.VERSION.SDK_INT > Build.VERSION_CODES.O) {
            setRequestedOrientation(
                    ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT
            );
        } else {
            setRequestedOrientation(
                    ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            );
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);

        setIntent(intent);

        handleSmsIntent(intent);
    }

    @Override
    protected Uri getLaunchingUrl() {
        return super.getLaunchingUrl();
    }
}
