package sa.wafir.app;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Gravity;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Drives the installed store apps by itself: opens each app, finds its search box, types the item,
 * submits, scrolls through the results (the reader service captures them) and moves on.
 * Runs on the reader service's background thread. Only the packages of the supported stores are touched.
 */
final class AutoSearch {
    static final String ACTION_START = "sa.wafir.app.AUTO", ACTION_CANCEL = "sa.wafir.app.AUTO_CANCEL";
    static final String STATUS_FILE = "auto.json";
    private static final String TAG = "WAFIR";

    private enum S { LAUNCH, WAIT_APP, FIND, SUBMIT, WAIT_RES, RESULTS }

    private final PriceReaderService svc;
    private final Handler h;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final List<String> log = new ArrayList<>();
    private final List<String[]> jobs = new ArrayList<>(); // item, storeId, package, label
    private boolean running, test;
    private S state = S.LAUNCH;
    private int j, clicks, scrolls, stuckScrolls;
    private long t0, tFind, lastClick, lastScan, base;
    private boolean typed;
    private TextView pill;
    private WindowManager wm;
    private final Runnable loop = this::loop;

    AutoSearch(PriceReaderService svc, Handler h) {
        this.svc = svc;
        this.h = h;
    }

    boolean isRunning() { return running; }

    void start(String[] items, boolean testMode) {
        if (running) return;
        log.clear();
        jobs.clear();
        test = testMode;
        svc.forceTest = testMode;
        List<String[]> targets = new ArrayList<>(); // id, pkg, label
        if (testMode) {
            targets.add(new String[]{"ninja", svc.getPackageName(), "متجر تجريبي"});
        } else {
            PackageManager pm = svc.getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            for (String[] st : PriceReaderService.STORES) {
                for (ResolveInfo ri : pm.queryIntentActivities(main, 0)) {
                    String pkg = ri.activityInfo.packageName;
                    if (pkg.equals(svc.getPackageName())) continue;
                    if (st[0].equals(svc.resolve(pkg))) {
                        targets.add(new String[]{st[0], pkg, String.valueOf(ri.loadLabel(pm))});
                        break;
                    }
                }
            }
        }
        for (String[] t : targets) for (String it : items) if (!it.trim().isEmpty()) jobs.add(new String[]{it.trim(), t[0], t[1], t[2]});
        if (jobs.isEmpty()) {
            say("ما لقينا أي تطبيق متجر مثبّت (نينجا / كيتا / أمازون / نعناع / طلبات) على الجوال");
            write("error", "ما لقينا تطبيقات متاجر");
            return;
        }
        StringBuilder sb = new StringBuilder("التطبيقات:");
        for (String[] t : targets) sb.append(' ').append(t[2]).append('(').append(t[1]).append(')');
        say(sb.toString());
        running = true;
        j = 0;
        state = S.LAUNCH;
        write("running", "نبدأ…");
        h.removeCallbacks(loop);
        h.post(loop);
    }

    void cancel() {
        if (!running) return;
        say("أوقفها المستخدم");
        finish("cancel", "تم الإيقاف");
    }

    // ---------------------------------------------------------------------------------------------

    private void loop() {
        if (!running) return;
        try {
            step();
        } catch (Throwable e) {
            Log.w(TAG, "auto step", e);
            say("خطأ داخلي: " + e);
            next("خطأ");
        }
        if (running) h.postDelayed(loop, 700);
    }

    private long now() { return System.currentTimeMillis(); }

    private void step() {
        if (j >= jobs.size()) { finish("done", "خلّصنا"); return; }
        String[] job = jobs.get(j);
        String item = job[0], store = job[1], pkg = job[2], label = job[3];
        AccessibilityNodeInfo root = svc.getRootInActiveWindow();
        boolean inApp = root != null && root.getPackageName() != null && pkg.equals(root.getPackageName().toString());
        switch (state) {
            case LAUNCH: {
                typed = false; clicks = 0; scrolls = 0; stuckScrolls = 0; lastClick = 0;
                writeItem(item, store);
                Intent in = test ? new Intent(svc, TestStoreActivity.class) : svc.getPackageManager().getLaunchIntentForPackage(pkg);
                if (in == null) { say(label + ": ما قدرنا نفتحه"); next("تعذّر الفتح"); return; }
                in.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                try {
                    svc.startActivity(in);
                } catch (Exception e) {
                    say(label + ": رفض النظام فتح التطبيق (" + e.getMessage() + ")");
                    next("رفض الفتح");
                    return;
                }
                say("فتح " + label + " للبحث عن «" + item + "»");
                write("running", label + ": «" + item + "» — فتح التطبيق");
                state = S.WAIT_APP; t0 = now();
                break;
            }
            case WAIT_APP:
                if (inApp && now() - t0 > 2500) { state = S.FIND; tFind = now(); }
                else if (now() - t0 > 25000) { say(label + ": التطبيق ما انفتح خلال 25 ثانية"); next("ما انفتح"); }
                break;
            case FIND: {
                if (!inApp) {
                    if (now() - tFind > 40000) { say(label + ": خرجنا من التطبيق أو ظهرت شاشة تمنعنا (تسجيل دخول/إذن؟)"); dump(root); next("تعذّر"); }
                    break;
                }
                AccessibilityNodeInfo edit = findEdit(root);
                if (edit != null) {
                    edit.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
                    Bundle a = new Bundle();
                    a.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, item);
                    boolean ok = edit.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, a);
                    say(label + ": كتبنا «" + item + "» في خانة البحث" + (ok ? "" : " (لم يقبلها التطبيق)"));
                    typed = ok;
                    if (ok) { state = S.SUBMIT; t0 = now(); write("running", label + ": «" + item + "» — كتابة"); }
                    break;
                }
                if (now() - lastClick > 2500) {
                    AccessibilityNodeInfo entry = findSearchEntry(root);
                    lastClick = now();
                    if (entry != null) {
                        clicks++;
                        boolean ok = entry.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                        if (!ok) { Rect r = new Rect(); entry.getBoundsInScreen(r); ok = svc.tap(r.centerX(), r.centerY()); }
                        say(label + ": ضغطنا على «بحث» " + (ok ? "" : "(فشل الضغط)"));
                    }
                }
                if (clicks > 7 || now() - tFind > 30000) { say(label + ": ما لقينا خانة البحث"); dump(root); next("ما لقينا خانة البحث"); }
                break;
            }
            case SUBMIT: {
                if (now() - t0 < 900) break;
                base = svc.total;
                AccessibilityNodeInfo edit = inApp ? findEdit(root) : null;
                boolean sent = false;
                if (edit != null && Build.VERSION.SDK_INT >= 30) {
                    sent = edit.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId());
                }
                say(label + ": أرسلنا البحث" + (sent ? " (Enter)" : ""));
                state = S.WAIT_RES; t0 = now(); lastScan = 0;
                write("running", label + ": «" + item + "» — ننتظر النتائج");
                break;
            }
            case WAIT_RES: {
                long dt = now() - t0;
                if (inApp && now() - lastScan > 2000) { lastScan = now(); svc.scanNow(); }
                if (svc.total > base) { state = S.RESULTS; t0 = now(); lastScan = 0; say(label + ": بدأت تظهر المنتجات"); break; }
                if (!inApp) { if (dt > 20000) { say(label + ": ما ظهرت نتائج"); next("لا نتائج"); } break; }
                if (dt > 3500 && clicks < 20 && now() - lastClick > 3000) {
                    // some apps need a tap on the search button or on the first suggestion
                    AccessibilityNodeInfo b = findSubmitButton(root);
                    if (b == null && dt > 7000) b = findSuggestion(root, item);
                    if (b != null) {
                        lastClick = now(); clicks++;
                        boolean ok = b.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                        if (!ok) { Rect r = new Rect(); b.getBoundsInScreen(r); svc.tap(r.centerX(), r.centerY()); }
                        say(label + ": ضغطنا زر/اقتراح البحث");
                    }
                }
                if (dt > 24000) { say(label + ": انتهت المهلة بدون نتائج مقروءة"); dump(root); next("لا نتائج"); }
                break;
            }
            case RESULTS: {
                if (!inApp) { finishJob(label, item); break; }
                if (now() - lastScan < 2200) break;
                lastScan = now();
                svc.scanNow();
                AccessibilityNodeInfo sc = findScrollable(root);
                boolean moved = sc != null && sc.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD);
                scrolls++;
                if (!moved) stuckScrolls++;
                if (scrolls >= 5 || stuckScrolls >= 2) { finishJob(label, item); }
                break;
            }
        }
    }

    private void finishJob(String label, String item) {
        long got = svc.total - base;
        say(label + ": «" + item + "» ← " + got + " قراءة");
        next(null);
    }

    private void next(String why) {
        j++;
        state = S.LAUNCH;
        if (j >= jobs.size()) finish("done", "خلّصنا");
    }

    private void finish(String st, String msg) {
        running = false;
        svc.forceTest = false;
        h.removeCallbacks(loop);
        write(st, msg);
        Log.i(TAG, "WAFIR_AUTO " + st + " captured=" + svc.total);
        ui.post(this::hidePill);
        try {
            Intent in = new Intent(svc, MainActivity.class);
            in.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            svc.startActivity(in);
        } catch (Exception e) {
            Log.w(TAG, "back to wafir", e);
        }
    }

    // ---------------------------------------------------------------------------------------------
    // finding things on screen

    private AccessibilityNodeInfo findEdit(AccessibilityNodeInfo root) {
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        PriceReaderService.collect(root, all, 0);
        for (AccessibilityNodeInfo n : all) {
            CharSequence cn = n.getClassName();
            boolean edit = n.isEditable() || (cn != null && cn.toString().contains("EditText"));
            if (edit && !n.isPassword() && n.isVisibleToUser()) return n;
        }
        return null;
    }

    private static String low(CharSequence c) { return c == null ? "" : c.toString().toLowerCase(Locale.ROOT); }

    private static boolean looksLikeSearch(String s) {
        return s.length() > 0 && s.length() <= 45 && (s.contains("بحث") || s.contains("search") || s.contains("ابحث"));
    }

    private AccessibilityNodeInfo clickable(AccessibilityNodeInfo n) {
        AccessibilityNodeInfo c = n;
        for (int i = 0; i < 6 && c != null; i++) {
            if (c.isClickable()) return c;
            c = c.getParent();
        }
        return n;
    }

    private AccessibilityNodeInfo findSearchEntry(AccessibilityNodeInfo root) {
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        PriceReaderService.collect(root, all, 0);
        AccessibilityNodeInfo best = null;
        int bestTop = Integer.MAX_VALUE;
        for (AccessibilityNodeInfo n : all) {
            if (!n.isVisibleToUser()) continue;
            String id = low(n.getViewIdResourceName());
            boolean hit = looksLikeSearch(low(n.getText())) || looksLikeSearch(low(n.getContentDescription()))
                    || (Build.VERSION.SDK_INT >= 26 && looksLikeSearch(low(n.getHintText())))
                    || id.contains("search");
            if (!hit) continue;
            Rect r = new Rect();
            n.getBoundsInScreen(r);
            if (r.width() < 20 || r.height() < 20) continue;
            if (r.top < bestTop) { bestTop = r.top; best = n; }
        }
        return best == null ? null : clickable(best);
    }

    private AccessibilityNodeInfo findSubmitButton(AccessibilityNodeInfo root) {
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        PriceReaderService.collect(root, all, 0);
        for (AccessibilityNodeInfo n : all) {
            if (!n.isVisibleToUser() || n.isEditable()) continue;
            String t = low(n.getText()).trim(), d = low(n.getContentDescription()).trim();
            if (t.equals("بحث") || t.equals("ابحث") || t.equals("search") || d.equals("بحث") || d.equals("ابحث") || d.equals("search")
                    || d.equals("submit") || d.equals("search button")) return clickable(n);
        }
        return null;
    }

    private AccessibilityNodeInfo findSuggestion(AccessibilityNodeInfo root, String item) {
        String q = item.toLowerCase(Locale.ROOT);
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        PriceReaderService.collect(root, all, 0);
        for (AccessibilityNodeInfo n : all) {
            if (!n.isVisibleToUser() || n.isEditable()) continue;
            String t = low(n.getText());
            if (t.contains(q) && t.length() < q.length() + 25) return clickable(n);
        }
        return null;
    }

    private AccessibilityNodeInfo findScrollable(AccessibilityNodeInfo root) {
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        PriceReaderService.collect(root, all, 0);
        AccessibilityNodeInfo best = null;
        long area = 0;
        for (AccessibilityNodeInfo n : all) {
            if (!n.isScrollable() || !n.isVisibleToUser()) continue;
            Rect r = new Rect();
            n.getBoundsInScreen(r);
            long a = (long) r.width() * r.height();
            if (a > area) { area = a; best = n; }
        }
        return best;
    }

    /** What the app shows on screen, kept in the log so a problem with a real store app can be diagnosed. */
    private void dump(AccessibilityNodeInfo root) {
        if (root == null) { say("(الشاشة غير قابلة للقراءة)"); return; }
        List<AccessibilityNodeInfo> all = new ArrayList<>();
        PriceReaderService.collect(root, all, 0);
        StringBuilder sb = new StringBuilder("نص الشاشة:");
        int k = 0;
        for (AccessibilityNodeInfo n : all) {
            String t = PriceReaderService.textOf(n);
            if (t == null || t.trim().isEmpty()) continue;
            sb.append(" | ").append(t.length() > 30 ? t.substring(0, 30) : t);
            if (++k >= 25) break;
        }
        say(sb.toString());
    }

    // ---------------------------------------------------------------------------------------------
    // status and bookkeeping

    private void writeItem(String item, String store) {
        try {
            JSONObject it = new JSONObject();
            it.put("item", item).put("store", store).put("t", System.currentTimeMillis());
            PriceReaderService.writeFile(svc, PriceReaderService.ITEM_FILE, it.toString());
        } catch (Exception ignored) { }
    }

    private void say(String s) {
        Log.i(TAG, "WAFIR_AUTO " + s);
        log.add(s);
        while (log.size() > 60) log.remove(0);
    }

    private void write(String st, String msg) {
        try {
            JSONObject o = new JSONObject();
            o.put("state", st).put("msg", msg).put("done", Math.min(j, jobs.size())).put("total", jobs.size())
                    .put("captured", svc.total).put("t", System.currentTimeMillis());
            o.put("log", new JSONArray(log));
            PriceReaderService.writeFile(svc, STATUS_FILE, o.toString());
        } catch (Exception ignored) { }
        final String text = "وفّر • " + msg + " (اضغط للإيقاف)";
        if (st.equals("running")) ui.post(() -> showPill(text));
    }

    private void showPill(String text) {
        try {
            if (pill == null) {
                wm = (WindowManager) svc.getSystemService(android.content.Context.WINDOW_SERVICE);
                pill = new TextView(svc);
                pill.setTextColor(Color.WHITE);
                pill.setBackgroundColor(0xE6123D2E);
                pill.setPadding(36, 20, 36, 20);
                pill.setTextSize(13);
                pill.setOnClickListener(v -> h.post(this::cancel));
                WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                        WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
                        WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
                        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                        PixelFormat.TRANSLUCENT);
                lp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
                lp.y = 160;
                wm.addView(pill, lp);
            }
            pill.setText(text);
        } catch (Exception e) {
            pill = null;
            Log.w(TAG, "pill", e);
        }
    }

    private void hidePill() {
        try {
            if (pill != null && wm != null) wm.removeView(pill);
        } catch (Exception ignored) { }
        pill = null;
    }
}
