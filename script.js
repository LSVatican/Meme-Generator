// Cek apakah sedang dibuka di dalam APK (kita beri identifier 'DausXD-Meme-APK')
const isApp = navigator.userAgent.includes("DausXD-Meme-APK");

if (!isApp && !localStorage.getItem("apk-downloaded")) {
    const banner = document.createElement("div");
    banner.innerHTML = `
        <div id="apk-banner" style="position:fixed; bottom:0; width:100%; background:#ff2a74; padding:15px; text-align:center; z-index:9999;">
            <span>Mau pengalaman lebih lancar? Unduh aplikasi kami!</span>
            <a href="MemeGen.apk" onclick="localStorage.setItem('apk-downloaded', 'true')" style="margin-left:15px; color:white; font-weight:bold;">UNDUH APK</a>
            <button onclick="document.getElementById('apk-banner').style.display='none'; location.reload();" style="margin-left:15px; background:none; border:none; cursor:pointer;">❌</button>
        </div>
    `;
    document.body.appendChild(banner);
}

document.addEventListener("DOMContentLoaded", () => {
    
    // ==========================================
    // LOGIC HALAMAN UTAMA (INDEX)
    // ==========================================
    if (document.body.classList.contains("page-index")) {
        const filePilih = document.getElementById("upload-pilih");
        const memeItems = document.querySelectorAll(".meme-item");

        // Penanganan klik item template bawaan Spck
        memeItems.forEach(item => {
            item.addEventListener("click", () => {
                const srcPath = item.getAttribute("data-src");
                // Konversi template lokal ke base64 dengan me-render via internal fetch jika dibutuhkan,
                // Namun untuk file lokal cara termudah langsung simpan jalur url string-nya.
                localStorage.setItem("selectedMeme", srcPath);
                window.location.href = "edit.html";
            });
        });

        // Penanganan Unggah Gambar Mandiri di Pojok Kanan Atas
        if (filePilih) {
            filePilih.addEventListener("change", (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        localStorage.setItem("selectedMeme", event.target.result);
                        window.location.href = "edit.html";
                    };
                    reader.readAsDataURL(file);
                }
            });
        }
    }

    // ==========================================
    // LOGIC HALAMAN EDITOR (EDIT)
    // ==========================================
    if (document.body.classList.contains("page-edit")) {
        const imgTarget = document.getElementById("meme-target");
        const controlsArea = document.getElementById("editor-controls");
        const propertyPanel = document.getElementById("property-panel");
        const btnAddText = document.getElementById("btn-add-text");
        const canvasContainer = document.getElementById("canvas-container");
        
        // Element Properti Input
        const inputString = document.getElementById("input-text-string");
        const inputSize = document.getElementById("input-text-size");
        const inputColor = document.getElementById("input-text-color");
        const inputStroke = document.getElementById("input-stroke-color");
        const selectFont = document.getElementById("select-font");
        const inputFontFile = document.getElementById("input-font-file");
        const btnDeleteText = document.getElementById("btn-delete-text");
        const btnDownload = document.getElementById("btn-download");

        let activeTextTrack = null;
        let textCounter = 0;
        
        // Load data gambar dari localStorage
        const savedImageData = localStorage.getItem("selectedMeme");
        if (!savedImageData) {
            window.location.href = "index.html"; // Redirect balik jika data kosong
            return;
        }

        imgTarget.src = savedImageData;
        imgTarget.onload = () => {
            // Tampilkan fitur penambah teks dan kontrol hanya jika gambar ada
            controlsArea.classList.remove("hidden");
        };

        // Tambah Track Teks Baru
        btnAddText.addEventListener("click", () => {
            textCounter++;
            const textId = `text-track-${textCounter}`;
            
            const textBox = document.createElement("div");
            textBox.className = "draggable-text-box";
            textBox.id = textId;
            
            const textRender = document.createElement("div");
            textRender.className = "text-render";
            textRender.innerText = "TEKS BARU";
            
            // Set Style Default bawaan aplikasi editing
            textRender.style.fontSize = "30px";
            textRender.style.color = "#ffffff";
            textRender.style.fontFamily = "Impact";
            
            textBox.appendChild(textRender);
            canvasContainer.appendChild(textBox);
            
            inisialisasiInteraksiTeks(textBox);
            selectTrack(textBox);
        });

        // Pilih Track Teks Tertentu untuk di-kustomisasi
        function selectTrack(element) {
            if (activeTextTrack) {
                activeTextTrack.classList.remove("active");
            }
            activeTextTrack = element;
            activeTextTrack.classList.add("active");
            
            // Muat nilai properti dari element ke dalam control panel
            const renderEl = activeTextTrack.querySelector(".text-render");
            inputString.value = renderEl.innerText;
            inputSize.value = parseInt(renderEl.style.fontSize);
            inputColor.value = rgbToHex(renderEl.style.color) || "#ffffff";
            selectFont.value = renderEl.style.fontFamily.replace(/['"]/g, '');

            propertyPanel.classList.remove("hidden");
        }

        // Singkronisasi Perubahan Input Properti secara Real-Time
        inputString.addEventListener("input", () => {
            if (activeTextTrack) activeTextTrack.querySelector(".text-render").innerText = inputString.value;
        });

        inputSize.addEventListener("input", () => {
            if (activeTextTrack) activeTextTrack.querySelector(".text-render").style.fontSize = `${inputSize.value}px`;
        });

        inputColor.addEventListener("input", () => {
            if (activeTextTrack) activeTextTrack.querySelector(".text-render").style.color = inputColor.value;
        });

        inputStroke.addEventListener("input", () => {
            if (activeTextTrack) {
                const col = inputStroke.value;
                activeTextTrack.querySelector(".text-render").style.textShadow = `-2px -2px 0 ${col}, 2px -2px 0 ${col}, -2px 2px 0 ${col}, 2px 2px 0 ${col}`;
            }
        });

        selectFont.addEventListener("change", () => {
            if (activeTextTrack) activeTextTrack.querySelector(".text-render").style.fontFamily = selectFont.value;
        });

        // Fitur Pembuat Font Kustom dari Perangkat HP (Berfungsi Penuh)
        inputFontFile.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (file) {
                const fontName = `CustomFont-${Date.now()}`;
                const reader = new FileReader();
                reader.onload = async (event) => {
                    const fontFace = new FontFace(fontName, `url(${event.target.result})`);
                    try {
                        const loadedFace = await fontFace.load();
                        document.fonts.add(loadedFace);
                        
                        // Tambah opsi baru ke dropdown select option
                        const opt = document.createElement("option");
                        opt.value = fontName;
                        opt.innerText = file.name.substring(0, 12) + "...";
                        selectFont.appendChild(opt);
                        selectFont.value = fontName;
                        
                        if (activeTextTrack) activeTextTrack.querySelector(".text-render").style.fontFamily = fontName;
                    } catch (err) {
                        alert("Gagal memuat file font. Pastikan ekstensi valid .ttf/.otf!");
                    }
                };
                reader.readAsDataURL(file);
            }
        });

        // Hapus Track Teks Aktif
        btnDeleteText.addEventListener("click", () => {
            if (activeTextTrack) {
                activeTextTrack.remove();
                activeTextTrack = null;
                propertyPanel.classList.add("hidden");
            }
        });

        // Integrasi Dragging, Corner Resizing & Pinch 2 Jari
        function inisialisasiInteraksiTeks(el) {
            let isDragging = false;
            let startX, startY, initialLeft, initialTop;
            
            // Klik teks memunculkan properti
            el.addEventListener("mousedown", (e) => {
                if(e.target.classList.contains('active') || e.target.parentNode.classList.contains('draggable-text-box')) {
                    selectTrack(el);
                }
                isDragging = true;
                startX = e.clientX;
                startY = e.clientY;
                initialLeft = el.offsetLeft;
                initialTop = el.offsetTop;
                e.stopPropagation();
            });

            window.addEventListener("mousemove", (e) => {
                if (!isDragging || !activeTextTrack) return;
                const dx = e.clientX - startX;
                const dy = e.clientY - startY;
                activeTextTrack.style.left = `${initialLeft + dx}px`;
                activeTextTrack.style.top = `${initialTop + dy}px`;
            });

            window.addEventListener("mouseup", () => { isDragging = false; });

            // Touch Event untuk Mobile HP (Mendukung Geser, Corner Resize & Gerakan 2 Jari Pinch)
            let touchStartDist = 0;
            let initialFontSize = 30;

            el.addEventListener("touchstart", (e) => {
                selectTrack(el);
                if (e.touches.length === 1) {
                    isDragging = true;
                    startX = e.touches[0].clientX;
                    startY = e.touches[0].clientY;
                    initialLeft = el.offsetLeft;
                    initialTop = el.offsetTop;
                } else if (e.touches.length === 2) {
                    // Pendeteksi Resize 2 Jari (Pinch)
                    isDragging = false;
                    touchStartDist = dapatkanJarakTouch(e.touches);
                    initialFontSize = parseInt(el.querySelector(".text-render").style.fontSize);
                }
            });

            el.addEventListener("touchmove", (e) => {
                if (e.touches.length === 1 && isDragging) {
                    const dx = e.touches[0].clientX - startX;
                    const dy = e.touches[0].clientY - startY;
                    el.style.left = `${initialLeft + dx}px`;
                    el.style.top = `${initialTop + dy}px`;
                } else if (e.touches.length === 2) {
                    // Eksekusi perubahan skala ukuran font real-time dengan 2 jari
                    const currentDist = dapatkanJarakTouch(e.touches);
                    const scaleFactor = currentDist / touchStartDist;
                    let newSize = Math.round(initialFontSize * scaleFactor);
                    newSize = Math.max(10, Math.min(newSize, 120)); // Batas Aman ukuran font
                    el.querySelector(".text-render").style.fontSize = `${newSize}px`;
                    inputSize.value = newSize; // Sinkronisasi slider bar
                }
            });

            el.addEventListener("touchend", () => { isDragging = false; });
        }

        function dapatkanJarakTouch(touches) {
            return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
        }

        // ==========================================
        // PROSES DRAWING CANVAS & DOWNLOAD FINAL
        // ==========================================
        btnDownload.addEventListener("click", () => {
            const hiddenCanvas = document.getElementById("hidden-canvas");
            const ctx = hiddenCanvas.getContext("2d");

            // Matikan penanda border seleksi sebelum melakukan render snapshot gambar
            if(activeTextTrack) activeTextTrack.classList.remove("active");

            // Atur Resolusi Canvas Berdasarkan Dimensi Gambar Asli
            hiddenCanvas.width = imgTarget.naturalWidth;
            hiddenCanvas.height = imgTarget.naturalHeight;

            // Gambar Background Meme Utama
            ctx.drawImage(imgTarget, 0, 0, hiddenCanvas.width, hiddenCanvas.height);

            // Hitung Rasio Perbandingan Workspace CSS dengan Resolusi Gambar Asli
            const scaleX = hiddenCanvas.width / imgTarget.clientWidth;
            const scaleY = hiddenCanvas.height / imgTarget.clientHeight;

            // Render Seluruh Lapisan Teks secara Berurutan ke dalam Canvas
            const textTracks = document.querySelectorAll(".draggable-text-box");
            textTracks.forEach(track => {
                const textRender = track.querySelector(".text-render");
                const fSize = parseFloat(textRender.style.fontSize) * scaleX; 
                const fFamily = textRender.style.fontFamily;
                const fColor = textRender.style.color;
                const strokeStyle = inputStroke.value;

                ctx.font = `bold ${fSize}px ${fFamily}`;
                ctx.fillStyle = fColor;
                ctx.strokeStyle = strokeStyle;
                ctx.lineWidth = fSize * 0.15; // Rasio ketebalan stroke dinamis
                ctx.textAlign = "left";
                ctx.textBaseline = "top";

                // Hitung posisi koordinat x & y relatif pada canvas utama
                const relativeX = (track.offsetLeft - imgTarget.offsetLeft) * scaleX;
                const relativeY = (track.offsetTop - imgTarget.offsetTop) * scaleY;

                // Tulis stroke outline teks dan isian warna ke canvas internal
                ctx.strokeText(textRender.innerText, relativeX, relativeY);
                ctx.fillText(textRender.innerText, relativeX, relativeY);
            });

            // Trigger Pengunduhan File Gambar Otomatis di Device Ponsel / PC
            const dataUrl = hiddenCanvas.toDataURL("image/jpeg", 0.9);
            const downloadAnchor = document.createElement("a");
            downloadAnchor.href = dataUrl;
            downloadAnchor.download = `MemeGen_DausXD_${Date.now()}.jpg`;
            downloadAnchor.click();
            
            // Tambahkan tepat setelah baris: downloadAnchor.click();
setTimeout(() => {
    alert("Berhasil! Meme Anda telah disimpan ke galeri.");
    // Atau gunakan Toast jika ingin tampilan lebih keren
    showToast("Meme berhasil disimpan!");
}, 1000);

function showToast(msg) {
    const toast = document.createElement("div");
    toast.innerText = msg;
    toast.style = "position:fixed; bottom:20px; left:50%; transform:translateX(-50%); background:#333; color:white; padding:10px 20px; border-radius:20px;";
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

            // Kembalikan status fokus aktif setelah unduhan selesai diproses
            if(activeTextTrack) activeTextTrack.classList.add("active");
        });

        // Helper Konverter Format Warna String CSS RGB ke Hex biasa
        function rgbToHex(rgbStr) {
            if (!rgbStr.startsWith("rgb")) return rgbStr;
            const rgbValues = rgbStr.match(/\d+/g).map(Number);
            return "#" + ((1 << 24) + (rgbValues[0] << 16) + (rgbValues[1] << 8) + rgbValues[2]).toString(16).slice(1);
        }
    }
});
