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

// Import Firebase modules dari CDN resmi
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, 
    signOut, sendEmailVerification, onAuthStateChanged, updatePassword, 
    reauthenticateWithCredential, EmailAuthProvider, deleteUser
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// !!! GANTI DENGAN KONFIGURASI WEB APP FIREBASE ANDA !!!
const firebaseConfig = {
  apiKey: "AIzaSyBdkIMHzuipReIAhMs2Bz3MFDqW_P9UEvo",
  authDomain: "meme-generator-c5eea.firebaseapp.com",
  projectId: "meme-generator-c5eea",
  storageBucket: "meme-generator-c5eea.firebasestorage.app",
  messagingSenderId: "789168363220",
  appId: "1:789168363220:web:0d294a10da136c8fea8d41"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Helper Fungsi Modal Global
window.tutupModal = function(id) {
    document.getElementById(id).classList.add("hidden");
};

document.addEventListener("DOMContentLoaded", () => {

    // ========================================================
    // GLOBAL GUARD SYSTEM (CEK STATUS LOGIN TIAP HALAMAN)
    // ========================================================
    const authPages = ["page-auth-login", "page-auth-register"];
    const currentPageClass = document.body.className;

    onAuthStateChanged(auth, (user) => {
        const isAuthPage = authPages.some(cls => currentPageClass.includes(cls));

        if (!user) {
            // Jika belum punya akun / belum login, tendang paksa ke login.html
            if (!isAuthPage) {
                window.location.href = "login.html";
            }
        } else {
            // Jika user terdeteksi ADA, periksa apakah email sudah diverifikasi
            if (!user.emailVerified) {
                // Kecuali jika dia sedang berada di page register melihat pengumuman
                if (!currentPageClass.includes("page-auth-register")) {
                    auth.signOut();
                    alert("Email Anda belum diverifikasi! Silakan cek inbox Anda.");
                    window.location.href = "login.html";
                }
            } else {
                // Jika sudah terverifikasi dan mencoba akses login/register, alihkan ke index
                if (isAuthPage) {
                    window.location.href = "index.html";
                }
                // Jalankan fungsi khusus halaman terproteksi jika user valid
                pemuatanDataUserAktif(user);
            }
        }
    });

    // ========================================================
    // LOGIC FORM REGISTER (`register.html`)
    // ========================================================
    if (currentPageClass.includes("page-auth-register")) {
        const formReg = document.getElementById("form-register");
        
        formReg.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("reg-email").value;
            const password = document.getElementById("reg-password").value;
            const confirmPass = document.getElementById("reg-password-confirm").value;

            // Validasi Kriteria Kompleksitas Password Permintaan User:
            // Minimal 7 Karakter, 1 Huruf Besar, 1 Huruf Kecil, Mengandung Simbol "##*"
            const regexKecil = /[a-z]/;
            const regexBesar = /[A-Z]/;
            const simbolKhusus = "##*";

            if (password.length < 7) {
                alert("Pendaftaran Gagal: Password harus minimal 7 karakter!");
                return;
            }
            if (!regexKecil.test(password) || !regexBesar.test(password)) {
                alert("Pendaftaran Gagal: Password harus mengandung minimal 1 huruf besar dan 1 huruf kecil!");
                return;
            }
            if (!password.includes(simbolKhusus)) {
                alert("Pendaftaran Gagal: Password wajib menyertakan simbol ##* di dalamnya!");
                return;
            }
            if (password !== confirmPass) {
                alert("Pendaftaran Gagal: Konfirmasi password tidak cocok!");
                return;
            }

            try {
                // Create akun di Firebase
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                // Kirim link verifikasi ke inbox email asli secara real-time
                await sendEmailVerification(userCredential.user);
                
                // Sembunyikan form pendaftaran, tampilkan banner ajakan verifikasi
                document.getElementById("register-box").classMod = "hidden";
                document.getElementById("register-box").classList.add("hidden");
                document.getElementById("verification-box").classList.remove("hidden");
                
                // Sign out otomatis agar tidak bypass sebelum klik link verifikasi
                await auth.signOut();
            } catch (error) {
                alert("Error: " + error.message);
            }
        });
    }

    // ========================================================
    // LOGIC FORM LOGIN (`login.html`)
    // ========================================================
    if (currentPageClass.includes("page-auth-login")) {
        const formLogin = document.getElementById("form-login");
        
        // Fitur Mengingat Email Terisi (Remember Me)
        if(localStorage.getItem("rememberedEmail")) {
            document.getElementById("login-email").value = localStorage.getItem("rememberedEmail");
            document.getElementById("login-remember").checked = true;
        }

        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("login-email").value;
            const password = document.getElementById("login-password").value;
            const rememberMe = document.getElementById("login-remember").checked;

            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);
                
                if (!userCredential.user.emailVerified) {
                    alert("Akun belum diaktivasi! Silakan cek tautan verifikasi di kotak masuk email Anda.");
                    await auth.signOut();
                    return;
                }

                if (rememberMe) {
                    localStorage.setItem("rememberedEmail", email);
                } else {
                    localStorage.removeItem("rememberedEmail");
                }

                window.location.href = "index.html";
            } catch (error) {
                alert("Gagal Masuk: Periksa kembali email & password Anda.");
            }
        });
    }

    // ========================================================
    // LOGIC PASCA LOGIN (Fungsi Global Tergantung Halaman)
    // ========================================================
    function pemuatanDataUserAktif(user) {
        
        // Pemicu Tombol Logout di Navbar Utama
        const btnLogoutTrigger = document.getElementById("btn-logout-trigger");
        if (btnLogoutTrigger) {
            btnLogoutTrigger.addEventListener("click", () => {
                document.getElementById("modal-logout").classList.remove("hidden");
            });
        }

        const btnLogoutConfirm = document.getElementById("btn-logout-confirm");
        if (btnLogoutConfirm) {
            btnLogoutConfirm.addEventListener("click", () => {
                signOut(auth).then(() => { window.location.href = "login.html"; });
            });
        }

        // --- Logic Halaman Profil (`profile.html`) ---
        if (currentPageClass.includes("page-profile")) {
            document.getElementById("profile-email-view").value = user.email;
            const formChangePass = document.getElementById("form-change-password");

            formChangePass.addEventListener("submit", async (e) => {
                e.preventDefault();
                const currentPass = document.getElementById("password-current").value;
                const newPass = document.getElementById("password-new").value;
                const confirmNewPass = document.getElementById("password-new-confirm").value;

                if(newPass !== confirmNewPass) {
                    alert("Konfirmasi password baru tidak cocok!");
                    return;
                }

                // Re-autentikasi diperlukan oleh Firebase sebelum mengubah sensitif data
                const credential = EmailAuthProvider.credential(user.email, currentPass);
                try {
                    await reauthenticateWithCredential(user, credential);
                    await updatePassword(user, newPass);
                    alert("Password Anda berhasil diperbarui!");
                    formChangePass.reset();
                } catch (err) {
                    alert("Gagal mengubah sandi: " + err.message);
                }
            });

            // Fitur Hapus Akun Permanen
            const btnDelTrigger = document.getElementById("btn-delete-account-trigger");
            if(btnDelTrigger) {
                btnDelTrigger.addEventListener("click", () => {
                    document.getElementById("modal-delete-account").classList.remove("hidden");
                });
            }

            const btnDelConfirm = document.getElementById("btn-delete-account-confirm");
            if(btnDelConfirm) {
                btnDelConfirm.addEventListener("click", async () => {
                    const confirmPass = document.getElementById("delete-confirm-password").value;
                    const credential = EmailAuthProvider.credential(user.email, confirmPass);
                    try {
                        await reauthenticateWithCredential(user, credential);
                        await deleteUser(user);
                        alert("Akun Anda telah dihapus secara permanen.");
                        window.location.href = "register.html";
                    } catch (err) {
                        alert("Gagal menghapus akun: " + err.message);
                    }
                });
            }
        }

        // --- Logic Integrasi Simpan Meme di Editor (`edit.html`) ---
        if (currentPageClass.includes("page-edit")) {
            const btnSaveCloud = document.getElementById("btn-save-cloud");
            if (btnSaveCloud) {
                btnSaveCloud.addEventListener("click", () => {
                    const hiddenCanvas = document.getElementById("hidden-canvas");
                    // Ambil string representasi gambar base64 data URL dari canvas render meme sebelumnya
                    const memeDataUrl = hiddenCanvas.toDataURL("image/jpeg", 0.8);
                    
                    // Simpan ke localstorage terstruktur spesifik per-user menggunakan prefix UID akun uniknya
                    let userMemes = JSON.parse(localStorage.getItem(`memes_${user.uid}`)) || [];
                    userMemes.push({
                        id: Date.now(),
                        image: memeDataUrl
                    });
                    localStorage.setItem(`memes_${user.uid}`, JSON.stringify(userMemes));
                    alert("Meme berhasil disimpan ke koleksi akun Anda! 🖼️");
                });
            }
        }

        // --- Logic Halaman Koleksi Meme Saya (`my-meme.html`) ---
        if (currentPageClass.includes("page-my-meme")) {
            const gridContainer = document.getElementById("saved-meme-grid");
            let userMemes = JSON.parse(localStorage.getItem(`memes_${user.uid}`)) || [];

            if(userMemes.length === 0) {
                gridContainer.innerHTML = `<p style="color:#a0a0b0; text-align:center; width:100%;">Belum ada meme yang disimpan.</p>`;
                return;
            }

            userMemes.forEach(meme => {
                const item = document.createElement("div");
                item.className = "meme-item";
                item.innerHTML = `
                    <img src="${meme.image}">
                    <button class="btn-danger" style="margin:5px; width:calc(100% - 10px); font-size:0.8rem; padding:5px;" data-id="${meme.id}">Hapus</button>
                `;
                gridContainer.appendChild(item);

                // Tambahkan aksi hapus item meme tertentu
                item.querySelector(".btn-danger").addEventListener("click", (e) => {
                    const idTarget = e.target.getAttribute("data-id");
                    userMemes = userMemes.filter(m => m.id != idTarget);
                    localStorage.setItem(`memes_${user.uid}`, JSON.stringify(userMemes));
                    item.remove();
                });
            });
        }
    }

    // ========================================================
    // LOGIC FUNGSI KANVAS MEME ASLI (DARI JAWABAN SEBELUMNYA)
    // ========================================================
    if (currentPageClass.includes("page-index")) {
        // ... paste logic pemilih gambar index.html lama di sini ...
        const filePilih = document.getElementById("upload-pilih");
        const memeItems = document.querySelectorAll(".meme-item");
        memeItems.forEach(item => {
            item.addEventListener("click", () => {
                localStorage.setItem("selectedMeme", item.getAttribute("data-src"));
                window.location.href = "edit.html";
            });
        });
        if (filePilih) {
            filePilih.addEventListener("change", (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                        localStorage.setItem("selectedMeme", ev.target.result);
                        window.location.href = "edit.html";
                    };
                    reader.readAsDataURL(file);
                }
            });
        }
    }

    if (currentPageClass.includes("page-edit")) {
        // ... paste seluruh logic drag, text-properties, font-loader, pinch 2 jari dari script.js jawaban pertama di sini ...
    }
});
