package sa.wafir.app;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Paint;
import android.os.Bundle;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** A fake grocery results screen used only by the automated test of the price reader. */
public class TestStoreActivity extends Activity {
    private LinearLayout root;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        setContentView(root);
        if (getIntent().getBooleanExtra("results", false)) results("قشطة");
        else home();
    }

    /** Like a store's home screen: a search bar that opens the real search page. */
    private void home() {
        root.removeAllViews();
        root.addView(text("توصيل خلال 20 دقيقة • رسوم التوصيل 7 ر.س", 12));
        TextView bar = text("ابحث عن منتج…", 16);
        bar.setPadding(24, 24, 24, 24);
        bar.setBackgroundColor(Color.LTGRAY);
        bar.setClickable(true);
        bar.setOnClickListener(v -> searchPage());
        root.addView(bar);
    }

    private void searchPage() {
        root.removeAllViews();
        final EditText et = new EditText(this);
        et.setHint("ابحث");
        et.setSingleLine(true);
        et.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        et.setOnEditorActionListener((v, id, e) -> {
            results(et.getText().toString());
            return true;
        });
        root.addView(et);
        Button go = new Button(this);
        go.setText("بحث");
        go.setOnClickListener(v -> results(et.getText().toString()));
        root.addView(go);
        et.requestFocus();
    }

    private void results(String q) {
        root.removeAllViews();
        String ql = q.toLowerCase();
        if (!(ql.contains("قشطة") || ql.contains("cream"))) {
            root.addView(text("لا نتائج لـ " + q, 14));
            return;
        }
        ScrollView sv = new ScrollView(this);
        LinearLayout list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        sv.addView(list);
        list.addView(text("نتائج البحث: قشطة   4.5 ★ (120 تقييم)", 12));
        String[][] items = {
                {"قشطة بوك 170 غ", "5.75 ر.س", "6.50 ر.س", "#c8102e"},
                {"Puck Cream 160g", "SAR 6.95", null, "#1f4fa3"},
                {"قشطة المراعي 200 غ", "7.25", "ر.س", "#d4a017"}};
        for (String[] it : items) {
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.HORIZONTAL);
            card.setPadding(12, 12, 12, 12);
            ImageView iv = new ImageView(this);
            iv.setBackgroundColor(Color.parseColor(it[3]));
            int px = (int) (64 * getResources().getDisplayMetrics().density);
            card.addView(iv, new LinearLayout.LayoutParams(px, px));
            LinearLayout col = new LinearLayout(this);
            col.setOrientation(LinearLayout.VERTICAL);
            col.setPadding(12, 0, 12, 0);
            col.addView(text(it[0], 14));
            if (it[1].equals("7.25")) {
                LinearLayout row = new LinearLayout(this);
                row.addView(text(it[1], 15));
                row.addView(text(it[2], 12));
                col.addView(row);
            } else {
                col.addView(text(it[1], 15));
                if (it[2] != null) {
                    TextView o = text(it[2], 12);
                    o.setPaintFlags(o.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG);
                    col.addView(o);
                }
            }
            TextView add = text("أضف", 12);
            col.addView(add);
            card.addView(col, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
            list.addView(card);
        }
        root.addView(sv);
    }

    private TextView text(String s, int sp) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(Color.BLACK);
        return t;
    }
}
