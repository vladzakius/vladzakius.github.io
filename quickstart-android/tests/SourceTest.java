package ua.quickstart.tv;
import java.net.URL;
public final class SourceTest {
    public static void main(String[] args) throws Exception{
        assert Sources.matrix("MatriX.145\n");
        assert Sources.matrix("TorrServer MatriX.145");
        assert !Sources.matrix("Silo.1");
        assert !Sources.matrix("<html>");
        assert !Sources.matrix("MatriX.123\nHTML");
        for (int i=0;i<2;i++) {
            assert Sources.allowed(new URL(Sources.URLS[i]));
            assert Sources.HASHES[i].matches("[0-9a-f]{64}");
        }
        assert Sources.allowed(new URL("https://release-assets.githubusercontent.com/a"));
        assert !Sources.allowed(new URL("https://github.com.other.example/a"));
        assert !Sources.allowed(new URL("http://github.com/a"));
        assert !Sources.allowed(new URL("https://github.com:444/a"));
        System.out.println("Source, redirect and MatriX checks passed");
    }
}
