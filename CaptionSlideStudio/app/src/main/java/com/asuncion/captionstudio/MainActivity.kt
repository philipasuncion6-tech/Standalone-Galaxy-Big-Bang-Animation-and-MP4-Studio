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
import android.view.animation.Animation
import android.view.animation.TranslateAnimation
import android.widget.*
import android.widget.FrameLayout.LayoutParams

class MainActivity : Activity() {
    private lateinit var preview: FrameLayout
    private lateinit var video: VideoView
    private lateinit var overlay: TextView
    private lateinit var caption: EditText
    private lateinit var fontPicker: Spinner
    private lateinit var colorPicker: Spinner
    private lateinit var motionPicker: Spinner
    private lateinit var slideCount: TextView
    private lateinit var xPosition: SeekBar
    private lateinit var yPosition: SeekBar
    private lateinit var fontSize: SeekBar
    private val slides = mutableListOf<String>()
    private var videoWidth = 0
    private var videoHeight = 0
    private var selectedColor = Color.WHITE

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(5, 18, 48)
        window.navigationBarColor = Color.BLACK

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(5, 18, 48))
        }
        val title = TextView(this).apply {
            text = "CAPTION SLIDE STUDIO"
            setTextColor(Color.CYAN)
            textSize = 21f
            gravity = Gravity.CENTER
            setPadding(12, 18, 12, 14)
            typeface = Typeface.DEFAULT_BOLD
        }
        root.addView(title)

        preview = FrameLayout(this).apply {
            setBackgroundColor(Color.rgb(8, 20, 48))
            clipChildren = false
        }
        video = VideoView(this)
        preview.addView(video, LayoutParams(-1, -1, Gravity.CENTER))

        overlay = TextView(this).apply {
            text = "Your caption"
            textSize = 32f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            maxLines = 4
            setPadding(10, 6, 10, 6)
            setShadowLayer(12f, 0f, 0f, Color.CYAN)
        }
        preview.addView(overlay, LayoutParams(-2, -2, Gravity.CENTER))
        root.addView(preview, LinearLayout.LayoutParams(-1, 0, 1.15f))

        preview.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
            fitVideoToPreview()
            updateCaptionPosition()
        }

        val controls = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(14, 8, 14, 12)
        }
        caption = EditText(this).apply {
            hint = "Type name or caption"
            setTextColor(Color.WHITE)
            setHintTextColor(0xFF9FB8D8.toInt())
            setSingleLine(false)
            minLines = 1
            maxLines = 3
        }
        controls.addView(caption)

        fontPicker = spinner(listOf("Sans", "Serif", "Calligraphy", "Monospace"))
        controls.addView(label("FONT STYLE"))
        controls.addView(fontPicker)

        colorPicker = spinner(listOf("White", "Gold", "Cyan", "Pink", "Violet", "Emerald"))
        controls.addView(label("FONT COLOR"))
        controls.addView(colorPicker)

        motionPicker = spinner(listOf("None", "Fade", "Slide Up", "Glow Pulse"))
        controls.addView(label("CAPTION ANIMATION"))
        controls.addView(motionPicker)

        controls.addView(label("FONT SIZE"))
        fontSize = SeekBar(this).apply {
            max = 54
            progress = 24
        }
        controls.addView(fontSize)

        controls.addView(label("CAPTION POSITION — LEFT / RIGHT"))
        xPosition = SeekBar(this).apply { max = 100; progress = 50 }
        controls.addView(xPosition)

        controls.addView(label("CAPTION POSITION — UP / DOWN"))
        yPosition = SeekBar(this).apply { max = 100; progress = 50 }
        controls.addView(yPosition)

        val positionListener = object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                updateCaptionPosition()
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) {}
            override fun onStopTrackingTouch(seekBar: SeekBar?) {}
        }
        xPosition.setOnSeekBarChangeListener(positionListener)
        yPosition.setOnSeekBarChangeListener(positionListener)
        fontSize.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                overlay.textSize = (18 + progress).toFloat()
                updateCaptionPosition()
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) {}
            override fun onStopTrackingTouch(seekBar: SeekBar?) {}
        })

        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val choose = button("CHOOSE MP4") { pickVideo() }
        val apply = button("PREVIEW") { applyCaption() }
        val add = button("ADD SLIDE") {
            val text = caption.text.toString().trim()
            if (text.isNotEmpty()) {
                slides.add(text)
                slideCount.text = "Manual slides: ${slides.size} added"
                Toast.makeText(this@MainActivity, "Slide ${slides.size} added", Toast.LENGTH_SHORT).show()
            } else {
                Toast.makeText(this@MainActivity, "Type a caption first", Toast.LENGTH_SHORT).show()
            }
        }
        row.addView(choose, LinearLayout.LayoutParams(0, -2, 1f))
        row.addView(apply, LinearLayout.LayoutParams(0, -2, 1f))
        row.addView(add, LinearLayout.LayoutParams(0, -2, 1f))
        controls.addView(row)

        slideCount = TextView(this).apply {
            text = "Manual slides: add captions one by one"
            setTextColor(0xFFB9D5F5.toInt())
            setPadding(4, 10, 4, 2)
        }
        controls.addView(slideCount)
        root.addView(ScrollView(this).apply { addView(controls) }, LinearLayout.LayoutParams(-1, 0, 1f))

        setContentView(root)
        caption.setText("Happy New Year 2027")
        applyCaption()
    }

    private fun fitVideoToPreview() {
        if (videoWidth <= 0 || videoHeight <= 0 || preview.width <= 0 || preview.height <= 0) return
        // FIT mode: preserve the source aspect ratio, show the entire video, and center it.
        val scale = minOf(
            preview.width.toFloat() / videoWidth,
            preview.height.toFloat() / videoHeight
        )
        val fittedWidth = (videoWidth * scale).toInt().coerceAtLeast(1)
        val fittedHeight = (videoHeight * scale).toInt().coerceAtLeast(1)
        val params = video.layoutParams as LayoutParams
        if (params.width != fittedWidth || params.height != fittedHeight || params.gravity != Gravity.CENTER) {
            params.width = fittedWidth
            params.height = fittedHeight
            params.gravity = Gravity.CENTER
            video.layoutParams = params
        }
    }

    private fun updateCaptionPosition() {
        if (!::overlay.isInitialized || !::preview.isInitialized) return
        val x = if (::xPosition.isInitialized) (xPosition.progress - 50) / 50f else 0f
        val y = if (::yPosition.isInitialized) (yPosition.progress - 50) / 50f else 0f
        overlay.translationX = x * (preview.width * 0.38f)
        overlay.translationY = y * (preview.height * 0.38f)
        overlay.maxWidth = (preview.width * 0.92f).toInt().coerceAtLeast(120)
    }

    private fun label(text: String) = TextView(this).apply {
        this.text = text
        setTextColor(0xFF78DDFE.toInt())
        textSize = 11f
        setPadding(2, 8, 2, 2)
    }

    private fun spinner(items: List<String>) = Spinner(this).apply {
        adapter = ArrayAdapter(this@MainActivity, android.R.layout.simple_spinner_dropdown_item, items)
    }

    private fun button(text: String, action: () -> Unit) = Button(this).apply {
        this.text = text
        textSize = 10f
        setOnClickListener { action() }
    }

    private fun pickVideo() {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            type = "video/mp4"
            addCategory(Intent.CATEGORY_OPENABLE)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }
        startActivityForResult(intent, 101)
    }

    @Deprecated("Legacy picker callback for broad Android compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 101 && resultCode == RESULT_OK) {
            data?.data?.let { uri: Uri ->
                try {
                    contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
                } catch (_: SecurityException) {
                    // Some document providers grant a temporary read permission only.
                }
                videoWidth = 0
                videoHeight = 0
                video.setVideoURI(uri)
                video.setOnPreparedListener { player ->
                    videoWidth = player.videoWidth
                    videoHeight = player.videoHeight
                    player.isLooping = true
                    fitVideoToPreview()
                    video.start()
                }
                video.setOnErrorListener { _, _, _ ->
                    Toast.makeText(this, "Hindi mabuksan ang video. Subukan ang ibang MP4.", Toast.LENGTH_LONG).show()
                    true
                }
            }
        }
    }

    private fun applyCaption() {
        overlay.text = caption.text.toString().ifBlank { "Your caption" }
        overlay.typeface = when (fontPicker.selectedItemPosition) {
            1 -> Typeface.SERIF
            2 -> Typeface.create("cursive", Typeface.NORMAL)
            3 -> Typeface.MONOSPACE
            else -> Typeface.DEFAULT_BOLD
        }
        selectedColor = when (colorPicker.selectedItemPosition) {
            1 -> Color.rgb(255, 205, 75)
            2 -> Color.CYAN
            3 -> Color.rgb(255, 115, 175)
            4 -> Color.rgb(185, 130, 255)
            5 -> Color.rgb(95, 235, 165)
            else -> Color.WHITE
        }
        overlay.setTextColor(selectedColor)
        overlay.clearAnimation()
        when (motionPicker.selectedItemPosition) {
            1 -> overlay.startAnimation(AlphaAnimation(0f, 1f).apply { duration = 900; fillAfter = true })
            2 -> overlay.startAnimation(TranslateAnimation(0f, 0f, 90f, 0f).apply { duration = 700; fillAfter = true })
            3 -> overlay.startAnimation(AlphaAnimation(0.45f, 1f).apply {
                duration = 700
                repeatMode = Animation.REVERSE
                repeatCount = Animation.INFINITE
            })
        }
        updateCaptionPosition()
    }
}
