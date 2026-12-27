package ua.quickstart.tv;

import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import javax.net.ssl.HttpsURLConnection;

final class Sources {
    // Only the first two IDs have installable APKs. Alternatives are detection/launch only.
    static final int LITE=0, MATRIX=1, SILO=2, LAMPA_TV=3;
    static final String[] IDS = {"top.rootu.lampa", "ru.yourok.torrserve", "ru.yourok.torrserve.silo", "ru.twicker.lampa"};
    static final String WIZARD = "https://vladzakius.github.io/q.js";
    static final String[] URLS = {
        "https://github.com/lampa-app/LAMPA/releases/download/v1.14.1/app-lite-release.apk",
        "https://github.com/YouROK/TorrServe/releases/download/MatriX.145.Client/TorrServe_MatriX.145.Client.apk"
    };
    static final String[] HASHES = {
        "88a000416e481368219f49f138051cd696ec11a7e05cfd33580db0f4d96e14fd",
        "776d8da843b062251604cb8d5a49f33c869f443f91884e42af8bcc04e7cc29a5"
    };
    static boolean allowed(URL url) {
        String host = url.getHost();
        return "https".equals(url.getProtocol()) && url.getUserInfo() == null
            && (url.getPort() == -1 || url.getPort() == 443)
            && ("github.com".equals(host) || "release-assets.githubusercontent.com".equals(host)
            || "objects.githubusercontent.com".equals(host) || "github-releases.githubusercontent.com".equals(host));
    }
    interface Progress { void update(int percent); }
    static void fetch(int id, File target, Progress callback) throws Exception {
        final int cap = 48 * 1024 * 1024;
        URL current = new URL(URLS[id]);
        for (int hop=0; hop<5; hop++) {
            if (!allowed(current)) throw new SecurityException();
            HttpsURLConnection c = (HttpsURLConnection)current.openConnection();
            try {
                c.setInstanceFollowRedirects(false);
                c.setUseCaches(false);
                c.setRequestProperty("Accept-Encoding","identity");
                c.setConnectTimeout(15000);
                c.setReadTimeout(20000);
                int status = c.getResponseCode();
                if (status==301 || status==302 || status==303 || status==307 || status==308) {
                    String next = c.getHeaderField("Location");
                    if (next==null) throw new IOException();
                    current = new URL(current, next);
                    continue;
                }
                if (status!=200) throw new IOException();
                long total = c.getContentLengthLong();
                if (total > cap) throw new SecurityException();
                MessageDigest sha = MessageDigest.getInstance("SHA-256");
                int read=0, n, prev=-1;
                try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(target)) {
                    byte[] buf = new byte[32768];
                    while ((n=in.read(buf))!=-1) {
                        if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
                        read+=n;
                        if (read>cap) throw new SecurityException();
                        sha.update(buf,0,n);
                        out.write(buf,0,n);
                        int percent = total>0 ? (int)(100L*read/total) : -1;
                        if (percent>prev) { prev=percent; callback.update(percent); }
                    }
                }
                if (total>0 && read!=total) throw new IOException();
                StringBuilder hex = new StringBuilder();
                for (byte b:sha.digest()) hex.append(Integer.toHexString(256+(b&255)).substring(1));
                if (!HASHES[id].equals(hex.toString())) throw new SecurityException();
                return;
            } finally { c.disconnect(); }
        }
        throw new IOException();
    }
    static boolean matrix(String v) {
        return v.trim().matches("(?i)^(?:TorrServer[ .-])?MatriX[. -]\\d[\\w. +\\-]{0,56}$");
    }
    static String probe() {
        HttpURLConnection c=null;
        try {
            c = (HttpURLConnection)new URL("http://127.0.0.1:8090/echo").openConnection(Proxy.NO_PROXY);
            c.setConnectTimeout(2300);
            c.setReadTimeout(2400);
            c.setUseCaches(false);
            c.setInstanceFollowRedirects(false);
            int status = c.getResponseCode();
            if (status==401 || status==403) return "auth";
            if (status!=200) return "unknown";
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                int b;
                while ((b=in.read())!=-1) {
                    if (bytes.size()>=96) return "unknown";
                    bytes.write(b);
                }
                return matrix(bytes.toString("UTF-8")) ? "ready" : "unknown";
            }
        } catch (IOException e) { return "offline"; }
        finally { if (c!=null) c.disconnect(); }
    }
}
