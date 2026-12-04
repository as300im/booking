package sa.wafir.app;

import android.accessibilityservice.AccessibilityService;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Display;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Reads product names, prices and pictures that are visible on screen while the user browses
 * a grocery app (Ninja, Keeta, Amazon, Nana, Talabat) and stores them on the phone for Wafir.
 * Every other app is ignored.
 */
public class PriceReaderService extends AccessibilityService {
    static final String TAG = "WAFIR_READER";
    static final String PREF = "wafir_reader";
    static final String KEY_CAPS = "caps";
    static final int MAX_CAPS = 300;
    static boolean DEBUG = true;

    // id, latin keyword, arabic keyword
    static final String[][] STORES = {
            {"ninja", "ninja", "نينجا"},
            {"keeta", "keeta", "كيتا"},
            {"amz", "amazon", "أمازون"},
            {"nana", "nana", "نعناع"},
            {"tal", "talabat", "طلبات"}};
    static final String[] AMAZON_OTHER = {"avod", "music", "kindle", "alexa", "dee.app", "audible", "photos", "venezia", "firetv", "mp3"};
    static final String[] NOT_NAME = {"أضف", "اضف", "إضافة", "اضافة", "add", "cart", "السلة", "خصم", "off", "%", "تقييم", "rating",
            "توصيل", "delivery", "دقيقة", "min", "sold", "مباع", "عرض", "offer", "see all", "عرض الكل", "المزيد", "more", "search", "بحث"};

    static final String CUR = "(?:SAR|SR|ر\\s?\\.?\\s?س\\.?|﷼|ريال|⃁)";
    static final String NUM = "(\\d{1,4}(?:[.,]\\d{1,2})?)";
    static final Pattern P_CUR_NUM = Pattern.compile(CUR + "\\s*" + NUM, Pattern.CASE_INSENSITIVE);
    static final Pattern P_NUM_CUR = Pattern.compile(NUM + "\\s*" + CUR, Pattern.CASE_INSENSITIVE);
    static final Pattern P_DECIMAL = Pattern.compile("^\\s*(\\d{1,4}[.,]\\d{2})\\s*$");
    static final Pattern P_INT = Pattern.compile("^\\s*(\\d{1,4})\\s*$");
    static final Pattern P_ONLY_CUR = Pattern.compile("^\\s*" + CUR + "\\s*$", Pattern.CASE_INSENSITIVE);
    static final Pattern P_LETTERS = Pattern.compile("\\p{L}");

    private Handler handler;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<String, String> storeCache = new HashMap<>();
    private final Runnable scan = this::scanNow;
    private String ownClass = "";
    private long lastShot = 0, lastToast = 0;
    volatile long total = 0;
    volatile boolean forceTest = false;
    private AutoSearch auto;
    private android.content.BroadcastReceiver receiver;

    static class Offer {
        String name;
        double price, old;
        Rect card, img;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent e) {
        CharSequence pk = e.getPackageName();
        if (pk == null) return;
        String pkg = pk.toString();
        if (pkg.equals(getPackageName()) && e.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && e.getClassName() != null) {
            ownClass = e.getClassName().toString();
        }
        if (handler == null || resolve(pkg) == null) return;
        handler.removeCallbacks(scan);
        handler.postDelayed(scan, 700);
    }

    @Override
    public void onInterrupt() { }

    @Override
    public void onDestroy() {
        super.onDestroy();
        try { if (receiver != null) unregisterReceiver(receiver); } catch (Exception ignored) { }
    }

    /** Taps the screen at a point (fallback when a node refuses ACTION_CLICK). */
    boolean tap(int x, int y) {
        if (Build.VERSION.SDK_INT < 24) return false;
        try {
            android.graphics.Path p = new android.graphics.Path();
            p.moveTo(x, y);
            android.accessibilityservice.GestureDescription.Builder b = new android.accessibilityservice.GestureDescription.Builder();
            b.addStroke(new android.accessibilityservice.GestureDescription.StrokeDescription(p, 0, 60));
            return dispatchGesture(b.build(), null, null);
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    protected void onServiceConnected() {
        HandlerThread t = new HandlerThread("wafir-reader");
        t.start();
        handler = new Handler(t.getLooper());
        auto = new AutoSearch(this, handler);
        receiver = new android.content.BroadcastReceiver() {
            @Override
            public void onReceive(Context c, android.content.Intent in) {
                if (AutoSearch.ACTION_CANCEL.equals(in.getAction())) { handler.post(() -> auto.cancel()); return; }
                final String raw = in.getStringExtra("items");
                final boolean test = in.getBooleanExtra("test", false);
                if (raw == null) return;
                final String[] items = raw.split("\\|");
                handler.post(() -> auto.start(items, test));
            }
        };
        android.content.IntentFilter f = new android.content.IntentFilter();
        f.addAction(AutoSearch.ACTION_START);
        f.addAction(AutoSearch.ACTION_CANCEL);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(receiver, f, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(receiver, f);
        Log.i(TAG, "reader connected");
    }

    String resolve(String pkg) {
        if (pkg.equals(getPackageName())) return (forceTest || ownClass.contains("TestStore")) ? "ninja" : null;
        if (storeCache.containsKey(pkg)) return storeCache.get(pkg);
        String id = null;
        String p = pkg.toLowerCase(Locale.ROOT), label = "";
        try {
            label = String.valueOf(getPackageManager().getApplicationLabel(getPackageManager().getApplicationInfo(pkg, 0))).toLowerCase(Locale.ROOT);
        } catch (Exception ignored) { }
        for (String[] s : STORES) {
            if (label.contains(s[1]) || label.contains(s[2]) || p.contains(s[1])) { id = s[0]; break; }
        }
        if ("amz".equals(id)) for (String o : AMAZON_OTHER) if (p.contains(o)) { id = null; break; }
        if ("nana".equals(id) && p.contains("banana")) id = null;
        storeCache.put(pkg, id);
        return id;
    }

    static String digits(String s) {
        StringBuilder b = new StringBuilder(s.length());
        for (char c : s.toCharArray()) {
            if (c >= '٠' && c <= '٩') b.append((char) ('0' + (c - '٠')));
            else if (c >= '۰' && c <= '۹') b.append((char) ('0' + (c - '۰')));
            else if (c == '٫') b.append('.');
            else if (c == '٬') b.append(',');
            else b.append(c);
        }
        return b.toString();
    }

    static double toNum(String s) {
        return Double.parseDouble(s.replace(',', '.'));
    }

    static String textOf(AccessibilityNodeInfo n) {
        CharSequence t = n.getText();
        if (t == null || t.toString().trim().isEmpty()) t = n.getContentDescription();
        if (t == null) return null;
        String s = digits(t.toString()).trim();
        return s.isEmpty() ? null : s;
    }

    /** Prices written inside a text, with their currency. */
    static List<double[]> pricesIn(String t) {
        List<double[]> out = new ArrayList<>();
        Matcher m = P_CUR_NUM.matcher(t);
        while (m.find()) out.add(new double[]{toNum(m.group(1)), m.start(), m.end()});
        if (out.isEmpty()) {
            m = P_NUM_CUR.matcher(t);
            while (m.find()) out.add(new double[]{toNum(m.group(1)), m.start(), m.end()});
        }
        return out;
    }

    /** A node whose whole text is a price (with currency, a 2-decimal number, or a number beside a currency node). */
    static Double priceNode(AccessibilityNodeInfo n, String t) {
        if (t.length() > 24) return null;
        List<double[]> ps = pricesIn(t);
        if (!ps.isEmpty() && !P_LETTERS.matcher(t.replaceAll(CUR, "")).find()) return ps.get(0)[0];
        Matcher m = P_DECIMAL.matcher(t);
        if (m.matches()) return toNum(m.group(1));
        m = P_INT.matcher(t);
        if (m.matches() && siblingIsCurrency(n)) return toNum(m.group(1));
        return null;
    }

    static boolean siblingIsCurrency(AccessibilityNodeInfo n) {
        AccessibilityNodeInfo p = n.getParent();
        if (p == null) return false;
        for (int i = 0; i < p.getChildCount(); i++) {
            AccessibilityNodeInfo c = p.getChild(i);
            if (c == null) continue;
            String t = textOf(c);
            if (t != null && P_ONLY_CUR.matcher(t).matches()) return true;
        }
        return false;
    }

    static boolean isName(String t) {
        if (t.length() < 3 || t.length() > 140) return false;
        int letters = 0;
        for (char c : t.toCharArray()) if (Character.isLetter(c)) letters++;
        if (letters < 3) return false;
        if (P_ONLY_CUR.matcher(t).matches()) return false;
        String l = t.toLowerCase(Locale.ROOT);
        for (String b : NOT_NAME) {
            if (l.equals(b)) return false;
            if (l.length() < 18 && (b.equals("%") ? l.contains(b) : (" " + l + " ").contains(" " + b + " "))) return false;
        }
        return true;
    }

    static void collect(AccessibilityNodeInfo n, List<AccessibilityNodeInfo> out, int depth) {
        if (n == null || depth > 40 || out.size() > 2500) return;
        out.add(n);
        for (int i = 0; i < n.getChildCount(); i++) collect(n.getChild(i), out, depth + 1);
    }

    static Rect bounds(AccessibilityNodeInfo n) {
        Rect r = new Rect();
        n.getBoundsInScreen(r);
        return r;
    }

    static Rect biggestImage(AccessibilityNodeInfo root) {
        List<AccessibilityNodeInfo> sub = new ArrayList<>();
        collect(root, sub, 0);
        Rect best = null;
        for (AccessibilityNodeInfo s : sub) {
            CharSequence cls = s.getClassName();
            if (cls == null || !cls.toString().contains("Image")) continue;
            Rect r = bounds(s);
            if (r.width() < 48 || r.height() < 48) continue;
            if (best == null || r.width() * r.height() > best.width() * best.height()) best = r;
        }
        return best;
    }

    void scanNow() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null || root.getPackageName() == null) return;
        String store = resolve(root.getPackageName().toString());
        if (store == null) return;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int screenH = Math.max(dm.heightPixels, 1);
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        collect(root, all, 0);
        List<Offer> found = new ArrayList<>();
        Set<String> seen = new HashSet<>();

        for (AccessibilityNodeInfo n : all) {
            String t = textOf(n);
            if (t == null) continue;

            // 1) one node holding name and price together (common in Flutter / compose apps)
            if (t.length() > 8) {
                List<double[]> ps = pricesIn(t);
                if (!ps.isEmpty()) {
                    String rest = t;
                    for (int i = ps.size() - 1; i >= 0; i--) rest = rest.substring(0, (int) ps.get(i)[1]) + " " + rest.substring((int) ps.get(i)[2]);
                    rest = rest.replaceAll("[،,|•·\\n]+", " ").replaceAll("\\s+", " ").trim();
                    if (isName(rest)) {
                        Rect r = bounds(n);
                        if (r.height() < screenH * 0.6 && seen.add(r.toShortString())) {
                            Offer o = new Offer();
                            o.name = rest;
                            o.price = Double.MAX_VALUE; o.old = 0;
                            for (double[] p : ps) { o.price = Math.min(o.price, p[0]); o.old = Math.max(o.old, p[0]); }
                            o.card = r;
                            o.img = biggestImage(n);
                            if (o.img == null && n.getParent() != null && bounds(n.getParent()).height() < screenH * 0.5) o.img = biggestImage(n.getParent());
                            found.add(o);
                        }
                        continue;
                    }
                }
            }

            // 2) a price node: climb to the card that also holds a product name
            Double price = priceNode(n, t);
            if (price == null || price <= 0) continue;
            if (DEBUG) Log.d(TAG, "price node '" + t + "' = " + price + " " + bounds(n).toShortString());
            AccessibilityNodeInfo card = n.getParent();
            for (int lvl = 0; card != null && lvl < 7; lvl++, card = card.getParent()) {
                Rect r = bounds(card);
                if (r.height() > screenH * 0.6) break;
                List<AccessibilityNodeInfo> sub = new ArrayList<>();
                collect(card, sub, 0);
                String name = null;
                double min = Double.MAX_VALUE, max = 0;
                for (AccessibilityNodeInfo s : sub) {
                    String st = textOf(s);
                    if (st == null) continue;
                    Double p = priceNode(s, st);
                    if (p != null) { min = Math.min(min, p); max = Math.max(max, p); continue; }
                    if (isName(st) && (name == null || st.length() > name.length())) name = st;
                }
                if (DEBUG) Log.d(TAG, "  lvl " + lvl + " " + card.getClassName() + " " + r.toShortString() + " name=" + name + " min=" + min);
                if (name == null) continue;
                if (seen.add(r.toShortString())) {
                    Offer o = new Offer();
                    o.name = name.replaceAll("\\s+", " ").trim();
                    o.price = min; o.old = max;
                    o.card = r;
                    o.img = biggestImage(card);
                    AccessibilityNodeInfo up = card.getParent();
                    if (o.img == null && up != null && bounds(up).height() < screenH * 0.5) o.img = biggestImage(up);
                    found.add(o);
                }
                break;
            }
        }
        if (found.isEmpty()) return;
        Log.i(TAG, store + ": " + found.size() + " offers on screen");

        if (Build.VERSION.SDK_INT >= 30 && System.currentTimeMillis() - lastShot > 1500) {
            lastShot = System.currentTimeMillis();
            try {
                takeScreenshot(Display.DEFAULT_DISPLAY, getMainExecutor(), new TakeScreenshotCallback() {
                    @Override
                    public void onSuccess(ScreenshotResult res) {
                        Bitmap shot = null;
                        try {
                            Bitmap hw = Bitmap.wrapHardwareBuffer(res.getHardwareBuffer(), res.getColorSpace());
                            if (hw != null) shot = hw.copy(Bitmap.Config.ARGB_8888, false);
                            res.getHardwareBuffer().close();
                        } catch (Exception ex) {
                            Log.w(TAG, "screenshot decode", ex);
                        }
                        Log.i(TAG, "screenshot " + (shot == null ? "null" : shot.getWidth() + "x" + shot.getHeight()));
                        final Bitmap s2 = shot;
                        handler.post(() -> store(store, found, s2));
                    }

                    @Override
                    public void onFailure(int code) {
                        Log.w(TAG, "screenshot failed code=" + code);
                        handler.post(() -> store(store, found, null));
                    }
                });
                return;
            } catch (Exception ex) {
                Log.w(TAG, "screenshot", ex);
            }
        }
        store(store, found, null);
    }

    private String saveCrop(Bitmap shot, Rect r, String key) {
        if (shot == null || r == null) return null;
        Rect c = new Rect(r);
        if (!c.intersect(0, 0, shot.getWidth(), shot.getHeight()) || c.width() < 24 || c.height() < 24) return null;
        try {
            Bitmap crop = Bitmap.createBitmap(shot, c.left, c.top, c.width(), c.height());
            float k = Math.min(1f, 320f / Math.max(c.width(), c.height()));
            if (k < 1f) crop = Bitmap.createScaledBitmap(crop, Math.max(1, Math.round(c.width() * k)), Math.max(1, Math.round(c.height() * k)), true);
            File dir = new File(getFilesDir(), "cap");
            if (!dir.exists() && !dir.mkdirs()) return null;
            File f = new File(dir, Integer.toHexString(key.hashCode()) + "_" + System.currentTimeMillis() + ".jpg");
            try (FileOutputStream out = new FileOutputStream(f)) {
                crop.compress(Bitmap.CompressFormat.JPEG, 78, out);
            }
            return "file://" + f.getAbsolutePath();
        } catch (Exception ex) {
            Log.w(TAG, "crop", ex);
            return null;
        }
    }

    private synchronized void store(String store, List<Offer> found, Bitmap shot) {
        long now = System.currentTimeMillis();
        String item = null;
        try {
            JSONObject it = new JSONObject(readFile(this, ITEM_FILE, "{}"));
            if (store.equals(it.optString("store")) && now - it.optLong("t") < 30 * 60 * 1000L) item = it.optString("item", null);
        } catch (Exception ignored) { }
        int added = 0;
        total += found.size();
        try {
            JSONArray old = new JSONArray(readFile(this, CAPS_FILE, "[]"));
            Map<String, JSONObject> byKey = new HashMap<>();
            List<JSONObject> list = new ArrayList<>();
            for (int i = 0; i < old.length(); i++) {
                JSONObject o = old.getJSONObject(i);
                list.add(o);
                byKey.put(o.optString("s") + "|" + o.optString("n"), o);
            }
            for (Offer f : found) {
                String key = store + "|" + f.name;
                JSONObject o = byKey.get(key);
                if (o == null) { o = new JSONObject(); list.add(o); byKey.put(key, o); added++; }
                o.put("s", store);
                o.put("n", f.name);
                o.put("p", Math.round(f.price * 100) / 100.0);
                if (f.old > f.price + 0.001) o.put("o", Math.round(f.old * 100) / 100.0); else o.remove("o");
                o.put("t", now);
                if (item != null) o.put("q", item);
                String img = saveCrop(shot, f.img, key);
                if (DEBUG) Log.d(TAG, "saved " + f.name + " " + f.price + " img=" + (f.img == null ? "none" : f.img.toShortString()) + " -> " + img);
                if (img != null) {
                    String prev = o.optString("img", "");
                    if (prev.startsWith("file://")) //noinspection ResultOfMethodCallIgnored
                        new File(prev.substring(7)).delete();
                    o.put("img", img);
                }
            }
            list.sort((a, b) -> Long.compare(b.optLong("t"), a.optLong("t")));
            JSONArray out = new JSONArray();
            for (int i = 0; i < list.size(); i++) {
                if (i < MAX_CAPS) out.put(list.get(i));
                else {
                    String img = list.get(i).optString("img", "");
                    if (img.startsWith("file://")) //noinspection ResultOfMethodCallIgnored
                        new File(img.substring(7)).delete();
                }
            }
            writeFile(this, CAPS_FILE, out.toString());
        } catch (Exception ex) {
            Log.w(TAG, "store", ex);
        }
        if (added > 0 && now - lastToast > 4000) {
            lastToast = now;
            final int n = added;
            main.post(() -> Toast.makeText(this, "وفّر: سجّلنا " + n + " منتج", Toast.LENGTH_SHORT).show());
        }
    }

    static final String CAPS_FILE = "caps.json", ITEM_FILE = "item.json";

    static synchronized String readFile(Context ctx, String name, String def) {
        File f = new File(ctx.getFilesDir(), name);
        if (!f.exists()) return def;
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] b = new byte[(int) f.length()];
            int off = 0, r;
            while (off < b.length && (r = in.read(b, off, b.length - off)) > 0) off += r;
            return new String(b, 0, off, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return def;
        }
    }

    /** Atomic write (temp file + rename) so the app process never reads a half-written file. */
    static synchronized void writeFile(Context ctx, String name, String data) {
        File tmp = new File(ctx.getFilesDir(), name + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return;
        }
        //noinspection ResultOfMethodCallIgnored
        tmp.renameTo(new File(ctx.getFilesDir(), name));
    }

    static void clearAll(Context ctx) {
        //noinspection ResultOfMethodCallIgnored
        new File(ctx.getFilesDir(), CAPS_FILE).delete();
        File dir = new File(ctx.getFilesDir(), "cap");
        File[] fs = dir.listFiles();
        if (fs != null) for (File f : fs) //noinspection ResultOfMethodCallIgnored
            f.delete();
    }
}
