document.addEventListener("DOMContentLoaded", loadDashboard);

let postChartInstance = null;
let wasteChartInstance = null;

/* =========================================
   LOAD DASHBOARD
========================================= */

async function loadDashboard() {
  const activityContainer = document.getElementById("recentActivities");

  try {
    if (activityContainer) {
      activityContainer.innerHTML =
        '<div class="activity-loading">Đang tải hoạt động...</div>';
    }

    const res = await API.ADMIN_DASHBOARD.GET_STATS();

    console.log("DASHBOARD DATA:", res);

    if (!res || !res.success || !res.data) {
      throw new Error(res?.message || "Không thể tải dữ liệu Dashboard");
    }

    const data = res.data;
    const overview = data.overview || data;

    // 1. Tổng quan
    setNumber("totalUsers", overview.totalUsers);
    setNumber("totalPosts", overview.totalPosts);
    setNumber("activeCollectors", overview.activeCollectors);
    setText("completionRate", `${Number(overview.completionRate || 0)}%`);

    // 2. Biểu đồ trạng thái bài đăng
    if (data.postStatistics) {
      renderPostStatistics(data.postStatistics);
    } else {
      renderPostStatistics(null);
    }

    // 3. Biểu đồ danh mục phế liệu
    if (Array.isArray(data.wasteStatistics)) {
      renderWasteStatistics(data.wasteStatistics);
    } else {
      renderWasteStatistics([]);
    }

    // 4. Hoạt động gần đây
    renderRecentActivities(data.recentActivities || []);

    console.log("Dashboard updated successfully!");
  } catch (error) {
    console.error("LOAD DASHBOARD ERROR:", error);

    if (activityContainer) {
      activityContainer.innerHTML =
        '<div class="activity-error">Không thể tải hoạt động gần đây.</div>';
    }
  }
}

/* =========================================
   DOM HELPERS
========================================= */

function setText(id, value) {
  const element = document.getElementById(id);

  if (!element) return;

  element.textContent = value ?? "0";
}

function setNumber(id, value) {
  const number = Number(value || 0);

  setText(id, number.toLocaleString("vi-VN"));
}

/* =========================================
   POST STATISTICS
========================================= */

function renderPostStatistics(statistics) {
  const canvas = document.getElementById("postStatisticsChart");

  if (!statistics) {
    [
      "postTotal",
      "postCompleted",
      "postApproved",
      "postPending",
      "postRejected",
    ].forEach((id) => setNumber(id, 0));

    if (postChartInstance) {
      postChartInstance.destroy();
      postChartInstance = null;
    }

    return;
  }

  const completed = Number(statistics.completed || 0);
  const approved = Number(statistics.approved || 0);
  const pending = Number(statistics.pending || 0);
  const rejected = Number(statistics.rejected || 0);

  const total = completed + approved + pending + rejected;

  setNumber("postTotal", total);
  setNumber("postCompleted", completed);
  setNumber("postApproved", approved);
  setNumber("postPending", pending);
  setNumber("postRejected", rejected);

  if (!canvas || typeof Chart === "undefined") return;

  if (postChartInstance) {
    postChartInstance.destroy();
  }

  postChartInstance = new Chart(canvas, {
    type: "doughnut",

    data: {
      labels: ["Hoàn thành", "Đã duyệt", "Chờ duyệt", "Đã từ chối"],

      datasets: [
        {
          data: [completed, approved, pending, rejected],

          backgroundColor: ["#16A34A", "#3B82F6", "#FBBF24", "#CBD5E1"],

          borderWidth: 0,
          hoverOffset: 6,
          spacing: 3,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "70%",

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          callbacks: {
            label(context) {
              const value = context.raw || 0;
              const percent = total ? Math.round((value / total) * 100) : 0;

              return ` ${context.label}: ${value} (${percent}%)`;
            },
          },
        },
      },
    },
  });
}

/* =========================================
   WASTE CATEGORY STATISTICS
========================================= */

function translateWasteCategory(name) {
  const value = String(name || "")
    .trim()
    .toLowerCase();

  const translations = {
    plastic: "Nhựa",
    paper: "Giấy",
    metal: "Kim loại",
    glass: "Thủy tinh",
    organic: "Hữu cơ",
    hazardous: "Nguy hại",
    other: "Khác",

    "rác nhựa": "Nhựa",
    "rác giấy": "Giấy",
    "rác kim loại": "Kim loại",
    "rác thủy tinh": "Thủy tinh",
    "rác hữu cơ": "Hữu cơ",
    "chất thải nguy hại": "Nguy hại",
    "rác khác": "Khác",
  };

  return translations[value] || name || "Khác";
}

function renderWasteStatistics(statistics) {
  const canvas = document.getElementById("wasteStatisticsChart");

  if (!canvas || typeof Chart === "undefined") return;

  if (wasteChartInstance) {
    wasteChartInstance.destroy();
    wasteChartInstance = null;
  }

  const labels = statistics.map((item) =>
    translateWasteCategory(item.categoryName || item.category_name),
  );

  const values = statistics.map((item) =>
    Number(item.total ?? item.count ?? 0),
  );

  const colors = [
    "#22C55E",
    "#3B82F6",
    "#F59E0B",
    "#8B5CF6",
    "#84CC16",
    "#94A3B8",
    "#EC4899",
  ];

  if (!statistics.length) {
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    return;
  }

  wasteChartInstance = new Chart(canvas, {
    type: "bar",

    data: {
      labels,

      datasets: [
        {
          label: "Số bài đăng",
          data: values,

          backgroundColor: labels.map(
            (_, index) => colors[index % colors.length],
          ),

          borderRadius: 8,
          maxBarThickness: 55,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          callbacks: {
            label(context) {
              return ` ${context.raw} bài đăng`;
            },
          },
        },
      },

      scales: {
        y: {
          beginAtZero: true,

          ticks: {
            precision: 0,
          },

          grid: {
            color: "#edf2f7",
          },
        },

        x: {
          grid: {
            display: false,
          },

          ticks: {
            color: "#475569",
            font: {
              size: 11,
            },
          },
        },
      },
    },
  });
}

/* =========================================
   RECENT ACTIVITIES
========================================= */

function renderRecentActivities(activities) {
  const container = document.getElementById("recentActivities");

  if (!container) return;

  container.innerHTML = "";

  if (!Array.isArray(activities) || activities.length === 0) {
    container.innerHTML =
      '<div class="activity-empty">Chưa có hoạt động gần đây.</div>';

    return;
  }

  const iconMap = {
    user: "fa-solid fa-user-plus",
    post: "fa-solid fa-recycle",
    collector: "fa-solid fa-truck",
  };

  const colorMap = {
    user: "activity-user",
    post: "activity-post",
    collector: "activity-collector",
  };

  activities.forEach((activity) => {
    const item = document.createElement("div");
    item.className = "activity-item";

    const iconWrap = document.createElement("div");

    iconWrap.className = `activity-icon ${colorMap[activity.type] || ""}`;

    const icon = document.createElement("i");

    icon.className = iconMap[activity.type] || "fa-solid fa-bell";

    iconWrap.appendChild(icon);

    const content = document.createElement("div");
    content.className = "activity-content";

    const title = document.createElement("h4");
    title.textContent = activity.title || "Hoạt động mới";

    const description = document.createElement("p");
    description.textContent = activity.description || "";

    const time = document.createElement("span");
    time.className = "activity-time";
    time.textContent = formatActivityTime(activity.createdAt);

    content.append(title, description);

    item.append(iconWrap, content, time);

    container.appendChild(item);
  });
}

/* =========================================
   FORMAT ACTIVITY TIME
========================================= */

function formatActivityTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const diff = Date.now() - date.getTime();

  if (diff < 0) {
    return date.toLocaleString("vi-VN");
  }

  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "Vừa xong";

  if (minutes < 60) {
    return `${minutes} phút trước`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} giờ trước`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days} ngày trước`;
  }

  return date.toLocaleDateString("vi-VN");
}
