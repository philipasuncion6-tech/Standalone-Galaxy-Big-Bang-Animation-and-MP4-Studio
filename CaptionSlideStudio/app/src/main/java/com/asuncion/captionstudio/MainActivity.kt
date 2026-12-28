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
import android.os.Environment
import android.text.Spannable
import android.text.SpannableString
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.text.style.TypefaceSpan
import androidx.media3.common.MediaItem
import androidx.media3.common.OverlaySettings
import androidx.media3.common.util.UnstableApi
import androidx.media3.effect.OverlayEffect
import androidx.media3.effect.StaticOverlaySettings
import androidx.media3.effect.TextOverlay
import androidx.media3.transformer.Composition
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.Transformer
import org.json.JSONArray
import org.json.JSONObject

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
    private lateinit var slidePicker: Spinner
    private lateinit var durationInput: EditText
    private val slides = mutableListOf<String>()
    private val slideDurations = mutableListOf<Int>()
    private var selectedVideoUri: Uri? = null
    private var videoWidth = 0
    private var videoHeight = 0
    private var selectedColor = Color.WHITE
    private var exporting = false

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

        controls.addView(label("SLIDE LIST — SELECT TO EDIT"))
        slidePicker = spinner(emptyList())
        controls.addView(slidePicker)
        slidePicker.onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) {}
            override fun onItemSelected(parent: android.widget.AdapterView<*>?, view: View?, position: Int, id: Long) {
                if (position in slides.indices) {
                    caption.setText(slides[position])
                    durationInput.setText(slideDurations[position].toString())
                    applyCaption()
                }
            }
        }
        controls.addView(label("SLIDE DURATION (SECONDS)"))
        durationInput = EditText(this).apply {
            setText("5")
            setTextColor(Color.WHITE)
            inputType = android.text.InputType.TYPE_CLASS_NUMBER
            hint = "Seconds per slide"
            setHintTextColor(0xFF9FB8D8.toInt())
        }
        controls.addView(durationInput)

        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val choose = button("CHOOSE MP4") { pickVideo() }
        val apply = button("PREVIEW") { applyCaption() }
        val add = button("ADD SLIDE") {
            val text = caption.text.toString().trim()
            if (text.isNotEmpty()) {
                slides.add(text)
                slideDurations.add(durationInput.text.toString().toIntOrNull()?.coerceIn(1, 300) ?: 5)
                refreshSlidePicker(slides.lastIndex)
                slideCount.text = "Manual slides: ${slides.size} added"
                Toast.makeText(this@MainActivity, "Slide ${slides.size} added", Toast.LENGTH_SHORT).show()
            } else Toast.makeText(this@MainActivity, "Type a caption first", Toast.LENGTH_SHORT).show()
        }
        row.addView(choose, LinearLayout.LayoutParams(0, -2, 1f))
        row.addView(apply, LinearLayout.LayoutParams(0, -2, 1f))
        row.addView(add, LinearLayout.LayoutParams(0, -2, 1f))
        controls.addView(row)

        val manageRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        manageRow.addView(button("UPDATE SLIDE") {
            val i = slidePicker.selectedItemPosition
            if (i in slides.indices) {
                slides[i] = caption.text.toString()
                slideDurations[i] = durationInput.text.toString().toIntOrNull()?.coerceIn(1, 300) ?: 5
                refreshSlidePicker(i)
                Toast.makeText(this@MainActivity, "Slide updated", Toast.LENGTH_SHORT).show()
            } else Toast.makeText(this@MainActivity, "Pumili muna ng slide", Toast.LENGTH_SHORT).show()
        }, LinearLayout.LayoutParams(0, -2, 1f))
        manageRow.addView(button("DELETE") {
            val i = slidePicker.selectedItemPosition
            if (i in slides.indices) {
                slides.removeAt(i)
                slideDurations.removeAt(i)
                refreshSlidePicker((i - 1).coerceAtLeast(0))
                slideCount.text = "Manual slides: ${slides.size} added"
            }
        }, LinearLayout.LayoutParams(0, -2, 1f))
        controls.addView(manageRow)

        val projectRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        projectRow.addView(button("SAVE PROJECT") { saveProject() }, LinearLayout.LayoutParams(0, -2, 1f))
        projectRow.addView(button("LOAD PROJECT") { loadProject() }, LinearLayout.LayoutParams(0, -2, 1f))
        controls.addView(projectRow)
        controls.addView(button("EXPORT MP4 WITH AUDIO") { exportVideo() })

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
        restoreLastVideo()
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
        val videoParams = video.layoutParams as? LayoutParams
        val contentWidth = if (videoParams != null && videoParams.width > 0) videoParams.width else preview.width
        val contentHeight = if (videoParams != null && videoParams.height > 0) videoParams.height else preview.height
        // Keep caption inside the fitted video canvas, not the wider preview container.
        overlay.maxWidth = (contentWidth * 0.90f).toInt().coerceAtLeast(120)
        overlay.translationX = x * (contentWidth * 0.38f)
        overlay.translationY = y * (contentHeight * 0.38f)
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
            type = "video/*"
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
                } catch (_: Exception) {
                    // Keep the temporary read grant for this session if persistence is unsupported.
                }
                playSelectedVideo(uri, remember = true)
            }
        }
    }


    private fun restoreLastVideo() {
        val saved = getSharedPreferences("caption_project", MODE_PRIVATE).getString("last_video_uri", null)
        if (saved.isNullOrBlank()) {
            Toast.makeText(this, "Piliin ang New Year MP4 background para magsimula.", Toast.LENGTH_LONG).show()
            preview.postDelayed({ pickVideo() }, 500)
            return
        }
        try {
            val uri = Uri.parse(saved)
            contentResolver.openFileDescriptor(uri, "r")?.use { } ?: throw IllegalStateException("Video unavailable")
            playSelectedVideo(uri, remember = false)
        } catch (e: Exception) {
            getSharedPreferences("caption_project", MODE_PRIVATE).edit().remove("last_video_uri").apply()
            Toast.makeText(this, "Nawala ang access sa dating MP4. Piliin muli ang New Year video.", Toast.LENGTH_LONG).show()
            preview.postDelayed({ pickVideo() }, 700)
        }
    }

    private fun playSelectedVideo(uri: Uri, remember: Boolean) {
        selectedVideoUri = uri
        videoWidth = 0
        videoHeight = 0
        video.stopPlayback()
        video.setOnPreparedListener { player ->
            videoWidth = player.videoWidth
            videoHeight = player.videoHeight
            player.isLooping = true
            preview.post {
                fitVideoToPreview()
                video.start()
            }
        }
        video.setOnErrorListener { _, what, extra ->
            selectedVideoUri = null
            getSharedPreferences("caption_project", MODE_PRIVATE).edit().remove("last_video_uri").apply()
            Toast.makeText(this, "Hindi mabasa ang dating MP4. Piliin muli ang video.", Toast.LENGTH_LONG).show()
            preview.postDelayed({ pickVideo() }, 900)
            true
        }
        video.setVideoURI(uri)
        if (remember) {
            getSharedPreferences("caption_project", MODE_PRIVATE).edit()
                .putString("last_video_uri", uri.toString()).apply()
        }
    }

    private fun refreshSlidePicker(select: Int = 0) {
        if (!::slidePicker.isInitialized) return
        val names = slides.mapIndexed { index, text -> "${index + 1}. ${text.take(32)}" }
        slidePicker.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, names)
        if (slides.isNotEmpty()) slidePicker.setSelection(select.coerceIn(0, slides.lastIndex))
        slideCount.text = "Manual slides: ${slides.size} added"
    }

    private fun saveProject() {
        try {
            val data = JSONObject()
            val items = JSONArray()
            slides.forEachIndexed { i, text ->
                items.put(JSONObject().put("text", text).put("seconds", slideDurations.getOrElse(i) { 5 }))
            }
            data.put("slides", items)
            data.put("video", selectedVideoUri?.toString() ?: "")
            data.put("font", fontPicker.selectedItemPosition)
            data.put("color", colorPicker.selectedItemPosition)
            data.put("animation", motionPicker.selectedItemPosition)
            data.put("fontSize", fontSize.progress)
            data.put("x", xPosition.progress)
            data.put("y", yPosition.progress)
            getSharedPreferences("caption_project", MODE_PRIVATE).edit().putString("project", data.toString()).apply()
            Toast.makeText(this, "Project saved on this phone", Toast.LENGTH_LONG).show()
        } catch (e: Exception) {
            Toast.makeText(this, "Save failed: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    private fun loadProject() {
        try {
            val raw = getSharedPreferences("caption_project", MODE_PRIVATE).getString("project", null)
            if (raw == null) {
                Toast.makeText(this, "Wala pang saved project", Toast.LENGTH_SHORT).show()
                return
            }
            val data = JSONObject(raw)
            slides.clear()
            slideDurations.clear()
            val items = data.optJSONArray("slides") ?: JSONArray()
            for (i in 0 until items.length()) {
                val item = items.getJSONObject(i)
                slides.add(item.optString("text"))
                slideDurations.add(item.optInt("seconds", 5).coerceIn(1, 300))
            }
            fontPicker.setSelection(data.optInt("font", 0))
            colorPicker.setSelection(data.optInt("color", 0))
            motionPicker.setSelection(data.optInt("animation", 0))
            fontSize.progress = data.optInt("fontSize", 24).coerceIn(0, 54)
            xPosition.progress = data.optInt("x", 50).coerceIn(0, 100)
            yPosition.progress = data.optInt("y", 50).coerceIn(0, 100)
            refreshSlidePicker()
            if (slides.isNotEmpty()) {
                caption.setText(slides[0])
                durationInput.setText(slideDurations[0].toString())
            }
            val videoString = data.optString("video", "")
            if (videoString.isNotBlank()) {
                playSelectedVideo(Uri.parse(videoString), remember = true)
            }
            applyCaption()
            Toast.makeText(this, "Project loaded", Toast.LENGTH_SHORT).show()
        } catch (e: Exception) {
            Toast.makeText(this, "Load failed: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }


    @OptIn(UnstableApi::class)
    private fun exportVideo() {
        val source = selectedVideoUri
        if (source == null) {
            Toast.makeText(this, "Pumili muna ng MP4 background", Toast.LENGTH_LONG).show()
            return
        }
        if (exporting) return
        val exportSlides = if (slides.isNotEmpty()) slides.toList() else listOf(caption.text.toString().ifBlank { "Your caption" })
        val exportDurations = if (slides.isNotEmpty()) slideDurations.toList() else listOf(5)
        val family = when (fontPicker.selectedItemPosition) {
            1 -> "serif"
            2 -> "cursive"
            3 -> "monospace"
            else -> "sans-serif"
        }
        val color = when (colorPicker.selectedItemPosition) {
            1 -> Color.rgb(255, 205, 75)
            2 -> Color.CYAN
            3 -> Color.rgb(255, 115, 175)
            4 -> Color.rgb(185, 130, 255)
            5 -> Color.rgb(95, 235, 165)
            else -> Color.WHITE
        }
        val x = (xPosition.progress - 50) / 50f * 0.72f
        val y = (50 - yPosition.progress) / 50f * 0.72f
        val overlay = object : TextOverlay() {
            override fun getText(presentationTimeUs: Long): SpannableString {
                var elapsed = (presentationTimeUs / 1_000_000L).coerceAtLeast(0L)
                var index = 0
                while (index < exportDurations.lastIndex && elapsed >= exportDurations[index]) {
                    elapsed -= exportDurations[index]
                    index++
                }
                val value = SpannableString(exportSlides[index])
                if (value.isNotEmpty()) {
                    value.setSpan(ForegroundColorSpan(color), 0, value.length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
                    value.setSpan(TypefaceSpan(family), 0, value.length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
                    value.setSpan(RelativeSizeSpan((18 + fontSize.progress).toFloat() / 100f), 0, value.length, Spannable.SPAN_EXCLUSIVE_EXCLUSIVE)
                }
                return value
            }
            override fun getOverlaySettings(presentationTimeUs: Long): OverlaySettings {
                return StaticOverlaySettings.Builder()
                    .setOverlayFrameAnchor(0f, 0f)
                    .setBackgroundFrameAnchor(x, y)
                    .build()
            }
        }
        val outputDir = getExternalFilesDir(Environment.DIRECTORY_MOVIES) ?: filesDir
        val outputFile = java.io.File(outputDir, "CaptionStudio_" + System.currentTimeMillis() + ".mp4")
        val edited = EditedMediaItem.Builder(MediaItem.fromUri(source))
            .setEffects(Effects(emptyList(), listOf(OverlayEffect(listOf(overlay)))))
            .build()
        exporting = true
        Toast.makeText(this, "Nagsisimula ang MP4 export. Panatilihin ang app na bukas.", Toast.LENGTH_LONG).show()
        val transformer = Transformer.Builder(this)
            .addListener(object : Transformer.Listener {
                override fun onCompleted(composition: Composition, exportResult: ExportResult) {
                    exporting = false
                    Toast.makeText(this@MainActivity, "Export complete: " + outputFile.absolutePath, Toast.LENGTH_LONG).show()
                }
                override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) {
                    exporting = false
                    Toast.makeText(this@MainActivity, "Export failed: " + exportException.message, Toast.LENGTH_LONG).show()
                }
            })
            .build()
        try {
            transformer.start(edited, outputFile.absolutePath)
        } catch (e: Exception) {
            exporting = false
            Toast.makeText(this, "Hindi masimulan ang export: " + e.message, Toast.LENGTH_LONG).show()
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
