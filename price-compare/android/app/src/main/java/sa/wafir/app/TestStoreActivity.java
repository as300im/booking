package sa.wafir.app;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Paint;
import android.os.Bundle;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** A fake grocery results screen used only by the automated test of the price reader. */
public class TestStoreActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ScrollView sv = new ScrollView(this);
        LinearLayout list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        sv.addView(list);
        list.addView(text("نتائج البحث: قشطة   4.5 ★ (120 تقييم)", 16));
        String[][] items = {
                {"قشطة بوك 170 غ", "5.75 ر.س", "6.50 ر.س", "#c8102e"},
                {"Puck Cream 160g", "SAR 6.95", null, "#1f4fa3"},
                {"قشطة المراعي 200 غ", "7.25", "ر.س", "#d4a017"}};
        for (String[] it : items) {
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.HORIZONTAL);
            card.setPadding(24, 24, 24, 24);
            ImageView iv = new ImageView(this);
            iv.setBackgroundColor(Color.parseColor(it[3]));
            card.addView(iv, new LinearLayout.LayoutParams(220, 220));
            LinearLayout col = new LinearLayout(this);
            col.setOrientation(LinearLayout.VERTICAL);
            col.setPadding(24, 0, 24, 0);
            col.addView(text(it[0], 18));
            if (it[1].equals("7.25")) {
                LinearLayout row = new LinearLayout(this);
                row.addView(text(it[1], 20));
                row.addView(text(it[2], 14));
                col.addView(row);
            } else {
                col.addView(text(it[1], 20));
                if (it[2] != null) {
                    TextView o = text(it[2], 14);
                    o.setPaintFlags(o.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG);
                    col.addView(o);
                }
            }
            Button add = new Button(this);
            add.setText("أضف");
            col.addView(add);
            card.addView(col, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
            list.addView(card);
        }
        setContentView(sv);
    }

    private TextView text(String s, int sp) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(Color.BLACK);
        return t;
    }
}
