package ua.quickstart.tv;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Only grant temporary read access to one verified APK. No path from the caller is used. */
public final class PreviewFile extends ContentProvider {
    static final Uri URI = Uri.parse("content://ua.quickstart.tv.preview.checked/verified.apk");
    static final String TYPE = "application/vnd.android.package-archive";
    static File file(Context c) { return new File(c.getCacheDir(), "verified.apk"); }
    public boolean onCreate() { return true; }
    public String getType(Uri uri) { return URI.equals(uri) ? TYPE : null; }
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!URI.equals(uri) || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    public Cursor query(Uri uri, String[] columns, String where, String[] args, String order) {
        if (!URI.equals(uri)) return null;
        if (columns == null) columns = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor result = new MatrixCursor(columns, 1);
        MatrixCursor.RowBuilder row = result.newRow();
        for (String key : columns) {
            if (OpenableColumns.DISPLAY_NAME.equals(key)) row.add("verified.apk");
            else if (OpenableColumns.SIZE.equals(key)) row.add(file(getContext()).length());
            else row.add(null);
        }
        return result;
    }
    public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    public int delete(Uri uri, String s, String[] a) { throw new UnsupportedOperationException(); }
    public int update(Uri uri, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException(); }
}
