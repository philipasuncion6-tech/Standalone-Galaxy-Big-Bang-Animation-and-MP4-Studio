package com.asuncion.captionstudio

import android.app.Activity
import android.os.Bundle
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.view.Gravity
import android.view.View
import android.view.animation.AlphaAnimation
import android.view.animation.TranslateAnimation
import android.widget.*
import android.graphics.drawable.GradientDrawable

class MainActivity : Activity() {
    private lateinit var video: VideoView
    private lateinit var overlay: TextView
    private lateinit var caption: EditText
    private lateinit var fontPicker: Spinner
    private lateinit var colorPicker: Spinner
    private lateinit var motionPicker: Spinner
    private val slides = mutableListOf<String>()
    private var selectedColor = Color.WHITE

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(5, 18, 48)
        window.navigationBarColor = Color.BLACK
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(Color.rgb(5,18,48)) }
        val title = TextView(this).apply {
            text = "CAPTION SLIDE STUDIO"; setTextColor(Color.CYAN); textSize = 21f
            gravity = Gravity.CENTER; setPadding(12,18,12,14); typeface = Typeface.DEFAULT_BOLD
        }
        root.addView(title)
        val preview = FrameLayout(this).apply { setBackgroundColor(Color.rgb(8,35,85)) }
        video = VideoView(this)
        preview.addView(video, FrameLayout.LayoutParams(-1, -1))
        overlay = TextView(this).apply {
            text = "Your caption"; textSize = 32f; setTextColor(Color.WHITE)
            gravity = Gravity.CENTER; setShadowLayer(12f,0f,0f,Color.CYAN)
        }
        preview.addView(overlay, FrameLayout.LayoutParams(-1,-1))
        root.addView(preview, LinearLayout.LayoutParams(-1,0,1.2f))
        val controls = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(14,10,14,14) }
        caption = EditText(this).apply { hint = "Type name or caption"; setTextColor(Color.WHITE); setHintTextColor(0xFF9FB8D8.toInt()); setSingleLine(false) }
        controls.addView(caption)
        fontPicker = spinner(listOf("Sans", "Serif", "Calligraphy", "Monospace"))
        controls.addView(label("FONT STYLE")); controls.addView(fontPicker)
        colorPicker = spinner(listOf("White", "Gold", "Cyan", "Pink", "Violet", "Emerald"))
        controls.addView(label("FONT COLOR")); controls.addView(colorPicker)
        motionPicker = spinner(listOf("None", "Fade", "Slide Up", "Glow Pulse"))
        controls.addView(label("CAPTION ANIMATION")); controls.addView(motionPicker)
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val choose = button("Choose MP4") { pickVideo() }
        val apply = button("Preview") { applyCaption() }
        val add = button("Add Slide") { if (caption.text.isNotBlank()) { slides.add(caption.text.toString()); Toast.makeText(this@MainActivity, "Slide ${slides.size} added", Toast.LENGTH_SHORT).show() } }
        row.addView(choose, LinearLayout.LayoutParams(0,-2,1f)); row.addView(apply, LinearLayout.LayoutParams(0,-2,1f)); row.addView(add, LinearLayout.LayoutParams(0,-2,1f))
        controls.addView(row)
        val count = TextView(this).apply { text = "Manual slides: add captions one by one"; setTextColor(0xFFB9D5F5.toInt()); setPadding(4,10,4,2) }
        controls.addView(count)
        root.addView(ScrollView(this).apply { addView(controls) }, LinearLayout.LayoutParams(-1,0,1f))
        setContentView(root)
        caption.setText("Happy New Year 2027")
        applyCaption()
    }

    private fun label(s:String) = TextView(this).apply { text=s; setTextColor(0xFF78DDFE.toInt()); textSize=11f; setPadding(2,8,2,2) }
    private fun spinner(items:List<String>) = Spinner(this).apply {
        adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, items)
    }
    private fun button(text:String, action:()->Unit) = Button(this).apply { this.text=text; textSize=11f; setOnClickListener { action() } }
    private fun pickVideo() {
        val i=Intent(Intent.ACTION_OPEN_DOCUMENT).apply { type="video/mp4"; addCategory(Intent.CATEGORY_OPENABLE) }
        startActivityForResult(i,101)
    }
    @Deprecated("Legacy picker callback for broad Android compatibility")
    override fun onActivityResult(requestCode:Int,resultCode:Int,data:Intent?) {
        super.onActivityResult(requestCode,resultCode,data)
        if(requestCode==101 && resultCode==RESULT_OK) {
            data?.data?.let { uri:Uri -> contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION); video.setVideoURI(uri); video.setOnPreparedListener { it.isLooping=true; video.start() } }
        }
    }
    private fun applyCaption() {
        overlay.text=caption.text.toString().ifBlank { "Your caption" }
        overlay.typeface=when(fontPicker.selectedItemPosition) {
            1 -> Typeface.SERIF
            2 -> Typeface.create("cursive",Typeface.NORMAL)
            3 -> Typeface.MONOSPACE
            else -> Typeface.DEFAULT_BOLD
        }
        selectedColor=when(colorPicker.selectedItemPosition) {
            1 -> Color.rgb(255,205,75); 2 -> Color.CYAN; 3 -> Color.rgb(255,115,175)
            4 -> Color.rgb(185,130,255); 5 -> Color.rgb(95,235,165); else -> Color.WHITE
        }
        overlay.setTextColor(selectedColor)
        overlay.clearAnimation()
        when(motionPicker.selectedItemPosition) {
            1 -> overlay.startAnimation(AlphaAnimation(0f,1f).apply { duration=900; fillAfter=true })
            2 -> overlay.startAnimation(TranslateAnimation(0f,0f,90f,0f).apply { duration=700; fillAfter=true })
            3 -> overlay.startAnimation(AlphaAnimation(.45f,1f).apply { duration=700; repeatMode=AlphaAnimation.REVERSE; repeatCount=AlphaAnimation.INFINITE })
        }
    }
}
