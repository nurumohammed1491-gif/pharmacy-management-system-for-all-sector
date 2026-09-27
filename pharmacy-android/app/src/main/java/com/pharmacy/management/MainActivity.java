package com.pharmacy.management;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.CookieManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.Window;

public class MainActivity extends Activity {

    private WebView webView;

    private static final String APP_URL =
            "https://pharmacy-management-syst-7f274.web.app/";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();

        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setLoadWithOverviewMode(false);
        settings.setUseWideViewPort(false);

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {

            @Override
            public boolean shouldOverrideUrlLoading(
                    WebView view,
                    String url
            ) {

                if (url == null) {
                    return false;
                }

                if (url.startsWith("sms:") ||
                    url.startsWith("smsto:")) {

                    try {
                        Uri uri = Uri.parse(url);

                        String phone = uri.getSchemeSpecificPart();

                        String body = uri.getQueryParameter("body");

                        if (phone != null && phone.contains("?")) {
                            phone = phone.substring(
                                    0,
                                    phone.indexOf("?")
                            );
                        }

                        Intent intent =
                                new Intent(Intent.ACTION_SENDTO);

                        intent.setData(
                                Uri.parse("smsto:" + phone)
                        );

                        if (body != null) {
                            intent.putExtra(
                                    "sms_body",
                                    body
                            );
                        }

                        startActivity(intent);

                    } catch (Exception e) {
                        Intent intent =
                                new Intent(Intent.ACTION_VIEW);

                        intent.setData(Uri.parse(url));

                        try {
                            startActivity(intent);
                        } catch (Exception ignored) {
                        }
                    }

                    return true;
                }

                return false;
            }
        });

        webView.loadUrl(APP_URL);
    }

    @Override
    public void onBackPressed() {

        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
