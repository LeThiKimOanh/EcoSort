/** Bản đồ vệ tinh để admin xem đúng vòng khu vực người dùng đã chọn. */
(function () {
  const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
  const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
  let map = null;
  let leafletReady = null;

  function diameterText(km) {
    const value = Number(km);
    if (!Number.isFinite(value)) return "";
    if (value < 1) return `Đường kính ${Math.round(value * 1000)} m`;
    return `Đường kính ${value} km`;
  }

  function ensureModal() {
    let mask = document.getElementById("serviceAreaMask");
    if (mask) return mask;
    mask = document.createElement("div");
    mask.id = "serviceAreaMask";
    mask.innerHTML = `
      <div id="serviceAreaBox">
        <div id="serviceAreaHead">
          <div>
            <div id="serviceAreaTitle">Phạm vi thu gom</div>
            <div id="serviceAreaMeta"></div>
          </div>
          <button type="button" id="serviceAreaClose">Đóng</button>
        </div>
        <div id="serviceAreaMap"></div>
      </div>`;
    const style = document.createElement("style");
    style.textContent = `
      #serviceAreaMask{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.5);padding:16px}
      #serviceAreaMask.visible{display:flex}
      #serviceAreaBox{width:min(760px,100%);background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.25)}
      #serviceAreaHead{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;padding:16px 18px}
      #serviceAreaTitle{font-weight:700;color:#0f172a;line-height:1.4}
      #serviceAreaMeta{margin-top:4px;color:#64748b;font-size:13px}
      #serviceAreaClose{border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:8px 14px;font-weight:600;cursor:pointer}
      #serviceAreaMap{height:440px;width:100%;background:#dbe4ee}
      #serviceAreaMap,
      #serviceAreaMap *{box-sizing:content-box}
      #serviceAreaMap img{max-width:none !important;max-height:none !important}
    `;
    document.head.appendChild(style);
    document.body.appendChild(mask);
    mask.addEventListener("click", (event) => {
      if (event.target === mask) closeMap();
    });
    mask.querySelector("#serviceAreaClose").addEventListener("click", closeMap);
    return mask;
  }

  function closeMap() {
    const mask = document.getElementById("serviceAreaMask");
    if (mask) mask.classList.remove("visible");
    if (map) {
      map.remove();
      map = null;
    }
  }

  function ensureLeaflet() {
    if (window.L) return Promise.resolve();
    if (leafletReady) return leafletReady;
    leafletReady = new Promise((resolve, reject) => {
      if (!document.querySelector("link[data-ecosort-leaflet]")) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = LEAFLET_CSS;
        link.dataset.ecosortLeaflet = "1";
        document.head.appendChild(link);
      }
      const script = document.createElement("script");
      script.src = LEAFLET_JS;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Không tải được bản đồ"));
      document.body.appendChild(script);
    });
    return leafletReady;
  }

  window.ecosortOpenServiceArea = async function (pick) {
    const lat = Number(pick && pick.latitude);
    const lng = Number(pick && pick.longitude);
    const diameterKm = Number(pick && pick.diameterKm);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !(diameterKm > 0)) {
      alert("Đơn này chưa lưu vị trí trên bản đồ.");
      return;
    }
    const mask = ensureModal();
    document.getElementById("serviceAreaTitle").textContent =
      (pick.description && String(pick.description).trim()) || "Phạm vi thu gom";
    document.getElementById("serviceAreaMeta").textContent =
      `${diameterText(diameterKm)} · tâm ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    mask.classList.add("visible");
    try {
      await ensureLeaflet();
    } catch (error) {
      alert(error.message || "Không tải được bản đồ");
      closeMap();
      return;
    }
    if (map) {
      map.remove();
      map = null;
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const radiusM = (diameterKm / 2) * 1000;
    const zoom = diameterKm <= 0.5 ? 16 : diameterKm <= 1 ? 15 : diameterKm <= 5 ? 13 : diameterKm <= 10 ? 12 : 10;
    map = window.L.map("serviceAreaMap", { zoomControl: true });
    map.setView([lat, lng], zoom);
    const tiles = window.L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { attribution: "Tiles © Esri", maxZoom: 19 },
    ).addTo(map);
    let loadedTiles = 0;
    tiles.on("tileload", () => {
      loadedTiles += 1;
    });
    setTimeout(() => {
      if (loadedTiles > 0 || !map || !map.hasLayer(tiles)) return;
      map.removeLayer(tiles);
      window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
    }, 1200);
    const circle = window.L.circle([lat, lng], {
      radius: radiusM,
      color: "#4B783F",
      weight: 3,
      dashArray: "8 6",
      fillColor: "#4B783F",
      fillOpacity: 0.2,
    }).addTo(map);
    window.L.circleMarker([lat, lng], {
      radius: 7,
      color: "#ffffff",
      weight: 2,
      fillColor: "#173C2D",
      fillOpacity: 1,
    }).addTo(map);
    const frameArea = () => {
      if (!map) return;
      map.invalidateSize();
      map.fitBounds(circle.getBounds().pad(0.4));
    };
    frameArea();
    setTimeout(frameArea, 200);
  };
})();
