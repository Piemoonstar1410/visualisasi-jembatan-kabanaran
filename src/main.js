import * as Cesium from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import "./style.css";

// ================================
// CESIUM ION ACCESS TOKEN
// ================================
Cesium.Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6IkRkZ0FHUkxqUEw3dkxSUGoiLCJqdGkiOiI2MjE3ODBmNi02ZTdmLTRjZjktOGRjNS1kMDc2YWJhNTU1ODAiLCJpZCI6NDU4MDQ3LCJzdWIiOiJGYWtocmkgUHJpYWJhZGEiLCJpc3MiOiJodHRwczovL2FwaS5jZXNpdW0uY29tIiwiYXVkIjoiVmlzdWFsaXNhc2kgSmVtYmF0YW4gS2FiYW5hcmFuIiwiaWF0IjoxNzkzODcyODcwfQ.XrqcuenO5jFBPMrpLdDygis6ttLtDti2N-yr44JRUSk";

// ================================
// ASSET MODEL JEMBATAN
// ================================
const ASSET_ID = 5169938;
// OSM Buildings
const OSM_BUILDINGS_ASSET_ID = 96188;
// ================================
// MEMBUAT VIEWER
// ================================
const viewer = new Cesium.Viewer("cesiumContainer", {
    terrain: Cesium.Terrain.fromWorldTerrain(),

    animation: false,
    timeline: false,
    baseLayerPicker: false,
    geocoder: false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    fullscreenButton: false
});

// ================================
// LOAD OSM BUILDINGS
// ================================

let osmBuildings;

try {

    osmBuildings =
        await Cesium.Cesium3DTileset.fromIonAssetId(
            OSM_BUILDINGS_ASSET_ID
        );

    viewer.scene.primitives.add(osmBuildings);

    console.log("OSM Buildings berhasil dimuat!");

} catch (error) {

    console.error("Gagal memuat OSM Buildings:", error);

}

// ================================
// LOAD MODEL JEMBATAN
// ================================
try {

    const jembatan = await Cesium.Cesium3DTileset.fromIonAssetId(ASSET_ID);

    viewer.scene.primitives.add(jembatan);


    // =====================================
    // VARIABEL ROTASI
    // =====================================

    let rotasiAktif = false;
    let headingRotasi = 270;

// =====================================
// TUR SINEMATIK SEPANJANG JEMBATAN
// =====================================

let turAktif = false;

function turSinematik() {

    if (turAktif) {
        return;
    }

    // Matikan rotasi otomatis jika sedang aktif
    rotasiAktif = false;

    turAktif = true;

    // -------------------------------------
    // PUSAT MODEL
    // -------------------------------------

    const center = jembatan.boundingSphere.center;
    const radius = jembatan.boundingSphere.radius;

    // -------------------------------------
    // SISTEM KOORDINAT LOKAL
    // -------------------------------------

    const transform =
        Cesium.Transforms.eastNorthUpToFixedFrame(center);

    // -------------------------------------
    // ARAH PERJALANAN
    // -------------------------------------
    // Jembatan pada tampilan atas:
    // Barat Laut → Tenggara
    //
    // 135° = arah Tenggara

    const heading =
        Cesium.Math.toRadians(145);

    const arahLokal = new Cesium.Cartesian3(
        Math.sin(heading),
        Math.cos(heading),
        0
    );

    // -------------------------------------
    // PANJANG PERJALANAN
    // -------------------------------------

    const panjangJalur = radius * 0.72;

    // -------------------------------------
    // TINGGI KAMERA
    // -------------------------------------

    const tinggiKamera = radius * 0.008;

    // -------------------------------------
    // POSISI START
    // -------------------------------------

    // =====================================
    // POSISI JALUR KAMERA
    // =====================================

    // Geser jalur sedikit ke arah perjalanan
    const geserJalur = radius * 0.25;

    // =====================================
    // POSISI JALUR KAMERA
    // =====================================

    // Titik awal perjalanan
    const posisiAwal = radius * 0.95;

    // Titik akhir perjalanan
    const posisiAkhir = radius * 0.80;


    // =====================================
    // START
    // =====================================

    const startLokal = new Cesium.Cartesian3(

        -arahLokal.x * posisiAwal,

        -arahLokal.y * posisiAwal,

        tinggiKamera
    );


    // =====================================
    // FINISH
    // =====================================

    const finishLokal = new Cesium.Cartesian3(

        arahLokal.x * posisiAkhir,

        arahLokal.y * posisiAkhir,

        tinggiKamera
    );

    // -------------------------------------
    // KONVERSI KE KOORDINAT DUNIA
    // -------------------------------------

    const startWorld =
        Cesium.Matrix4.multiplyByPoint(
            transform,
            startLokal,
            new Cesium.Cartesian3()
        );

    const finishWorld =
        Cesium.Matrix4.multiplyByPoint(
            transform,
            finishLokal,
            new Cesium.Cartesian3()
        );

    // -------------------------------------
    // ARAH KAMERA
    // -------------------------------------

    const direction =
        Cesium.Cartesian3.subtract(
            finishWorld,
            startWorld,
            new Cesium.Cartesian3()
        );

    Cesium.Cartesian3.normalize(
        direction,
        direction
    );

    // -------------------------------------
    // VEKTOR "ATAS"
    // -------------------------------------

    let up =
        Cesium.Cartesian3.normalize(
            center,
            new Cesium.Cartesian3()
        );

    // Membuat up benar-benar tegak lurus
    // terhadap arah kamera

    const right =
        Cesium.Cartesian3.cross(
            direction,
            up,
            new Cesium.Cartesian3()
        );

    Cesium.Cartesian3.normalize(
        right,
        right
    );

    up =
        Cesium.Cartesian3.cross(
            right,
            direction,
            new Cesium.Cartesian3()
        );

    Cesium.Cartesian3.normalize(
        up,
        up
    );

    // -------------------------------------
    // DURASI TUR
    // -------------------------------------

    const durasi = 25;

    const waktuMulai = performance.now();

    // -------------------------------------
    // ANIMASI
    // -------------------------------------

    function animasiTur() {

        if (!turAktif) {
            return;
        }

        const sekarang = performance.now();

        let progress =
            (sekarang - waktuMulai) /
            (durasi * 1000);

        // Batasi 0 - 1
        progress =
            Math.max(0, Math.min(1, progress));

        // ---------------------------------
        // SMOOTH MOVEMENT
        // ---------------------------------

        const smooth =
            progress * progress *
            (3 - 2 * progress);

        // ---------------------------------
        // INTERPOLASI POSISI
        // ---------------------------------

        const posisi =
            Cesium.Cartesian3.lerp(
                startWorld,
                finishWorld,
                smooth,
                new Cesium.Cartesian3()
            );

        // ---------------------------------
        // SET POSISI KAMERA
        // ---------------------------------

        viewer.camera.setView({

            destination: posisi,

            orientation: {

                direction: direction,

                up: up

            }

        });

        // ---------------------------------
        // LANJUTKAN ANIMASI
        // ---------------------------------

        if (progress < 1) {

            requestAnimationFrame(animasiTur);

        } else {

            turAktif = false;

            console.log(
                "Tur sinematik sepanjang jembatan selesai!"
            );

        }

    }

    // Mulai tur
    animasiTur();
}

// =====================================
// TOMBOL TUR SINEMATIK
// =====================================

document.getElementById("btnTur").addEventListener("click", function () {

    turSinematik();

});

    // Kamera otomatis menuju model
    viewer.camera.flyToBoundingSphere(
        jembatan.boundingSphere,
        {
            duration: 3,
            offset: new Cesium.HeadingPitchRange(
                Cesium.Math.toRadians(45),
                Cesium.Math.toRadians(-25),
                jembatan.boundingSphere.radius * 0.5
            )
        }
    );


    // =====================================
    // FUNGSI TAMPILAN KAMERA
    // =====================================

    function tampilanKamera(heading, pitch, jarak) {

        viewer.camera.flyToBoundingSphere(
            jembatan.boundingSphere,
            {
                duration: 2,

                offset: new Cesium.HeadingPitchRange(
                    Cesium.Math.toRadians(heading),
                    Cesium.Math.toRadians(pitch),
                    jembatan.boundingSphere.radius * jarak
                )
            }
        );

    }


    // =====================================
    // TOMBOL TAMPILAN BARAT
    // =====================================

    document.getElementById("btnBarat").addEventListener("click", function () {

        tampilanKamera(
            270,
            -15,
            1.3
        );

    });


    // =====================================
    // TOMBOL TAMPILAN SELATAN
    // =====================================

    document.getElementById("btnSelatan").addEventListener("click", function () {

        tampilanKamera(
            180,
            -15,
            1.3
        );

    });


    // =====================================
    // TOMBOL TAMPILAN ATAS
    // =====================================

    document.getElementById("btnAtas").addEventListener("click", function () {

        tampilanKamera(
            0,
            -90,
            1.2
        );

    });

    // =====================================
    // TOMBOL SEMBUNYIKAN BANGUNAN
    // =====================================

    document.getElementById("btnBangunan").addEventListener("click", function () {

        if (osmBuildings) {

            osmBuildings.show = !osmBuildings.show;

            if (osmBuildings.show) {

                this.textContent = "Sembunyikan Bangunan";

            } else {

                this.textContent = "Tampilkan Bangunan";

            }

        }

    });


    // =====================================
    // ROTASI OTOMATIS
    // =====================================

    viewer.clock.onTick.addEventListener(function () {

        if (!rotasiAktif) {
            return;
        }

        headingRotasi += 0.2;

        if (headingRotasi >= 360) {
            headingRotasi = 0;
        }

        viewer.camera.lookAt(
            jembatan.boundingSphere.center,
            new Cesium.HeadingPitchRange(
                Cesium.Math.toRadians(headingRotasi),
                Cesium.Math.toRadians(-20),
                jembatan.boundingSphere.radius * 1.3
            )
        );

});


// =====================================
// TOMBOL ROTASI
// =====================================

document.getElementById("btnRotasi").addEventListener("click", function () {

    rotasiAktif = !rotasiAktif;

    if (rotasiAktif) {

        this.textContent = "Hentikan Rotasi";

        console.log("Rotasi otomatis aktif");

    } else {

        this.textContent = "Rotasi Otomatis";

        console.log("Rotasi otomatis berhenti");

    }

});
    console.log("Jembatan Kabanaran berhasil dimuat!");

} catch (error) {

    console.error("Gagal memuat model:", error);

}