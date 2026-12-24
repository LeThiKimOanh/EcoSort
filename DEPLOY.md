# Hướng dẫn deploy EcoSort (đồ án)

Phương án đã chốt:

- **Android:** gửi file APK
- **iPhone:** mở bằng Expo Go
- **Database:** Neon (PostgreSQL miễn phí)
- **Backend + Admin:** Render
- **AI nhận diện rác (Flask + YOLO):** Render

Người test chỉ cần Internet. Máy bạn không cần bật sau khi deploy xong, trừ lúc build APK / publish bản Expo Go nếu bạn chọn cách đó.

**Nhánh deploy thử:** `Cuong-EcoSort/features`  
**Nhánh `develop`:** chỉ chuyển sang sau khi bản thử trên nhánh này chạy ổn.

Render free sẽ **ngủ sau khoảng 15 phút** không ai dùng. Lần mở đầu có thể chờ khoảng 1 phút. Đây là giới hạn gói miễn phí, phù hợp mức đồ án.

---

## 0. Việc cần chuẩn bị

Tạo tài khoản miễn phí:

1. [GitHub](https://github.com) — repo hiện tại: `https://github.com/LeThiKimOanh/EcoSort`
2. [Neon](https://neon.tech)
3. [Render](https://render.com)
4. [Expo](https://expo.dev)

Cài trên máy Windows:

- Node.js LTS
- Git
- Python 3.11 (chỉ cần nếu chạy Flask local)
- PostgreSQL client (`psql` / `pg_dump`) — thường đi kèm PostgreSQL bạn đang dùng

**Không đưa file `.env` lên GitHub.** Secret chỉ dán vào Neon / Render / EAS.

Đổi `JWT_SECRET` thành chuỗi ngẫu nhiên dài khi đưa lên public.

---

## 1. Đưa code lên GitHub

Trong thư mục `EcoSort`:

Lần deploy thử này dùng nhánh `Cuong-EcoSort/features`. Không push lên `develop`.

```powershell
git checkout Cuong-EcoSort/features
git status
git add .gitignore DEPLOY.md EcoSort-be/.env.example EcoSort-be/app.js EcoSort-be/package.json EcoSort-be/server.js EcoSort-be/src/config/db.js EcoSort-be/src/controllers/profile.controller.js EcoSort-fe/.env.example EcoSort-fe/.python-version EcoSort-fe/Procfile EcoSort-fe/requirements.txt EcoSort-fe/eas.json EcoSort-fe/app.json EcoSort-fe/app.py EcoSort-fe/app/camera.tsx EcoSort-fe/package.json EcoSort-fe/Model_train/best.pt
git commit -m "Prepare EcoSort for trial deploy on Cuong-EcoSort/features"
git push origin Cuong-EcoSort/features
```

Không add `EcoSort-be/.env`. File này chứa mật khẩu local.

Kiểm tra trên GitHub, nhánh `Cuong-EcoSort/features`, đã có file `EcoSort-fe/Model_train/best.pt`. Bản deploy Flask cần model này để nhận diện rác.

Khi tạo service trên Render, ô **Branch** chọn `Cuong-EcoSort/features`.

---

## 2. Tạo database trên Neon

1. Vào [https://console.neon.tech](https://console.neon.tech) → **New Project**.
2. Region: **Singapore** (gần Việt Nam).
3. Copy **connection string**. Dạng:

```text
postgresql://USER:PASSWORD@HOST/neondb?sslmode=require
```

Đây là `DATABASE_URL`. Giữ bí mật.

### Cách nhanh nhất: copy database local sang Neon

Máy bạn đã có dữ liệu EcoSort local. Dump rồi restore sang Neon:

```powershell
$env:PGPASSWORD="MAT_KHAU_POSTGRES_LOCAL"
pg_dump -h localhost -U postgres -d EcoSort --no-owner --no-acl -F p -f ecosort_backup.sql
```

Restore lên Neon. Thay connection string bằng chuỗi Neon:

```powershell
psql "postgresql://USER:PASSWORD@HOST/neondb?sslmode=require" -f ecosort_backup.sql
```

Nếu `psql` báo không nhận `sslmode` trong URL, dùng:

```powershell
$env:PGSSLMODE="require"
psql -h HOST -U USER -d neondb -f ecosort_backup.sql
```

Xóa `ecosort_backup.sql` sau khi xong, không commit file này.

### Nếu máy chưa dump được

Mở Neon **SQL Editor**, chạy lần lượt các file trong thư mục `Database/`. Một số file là dump pgAdmin có lệnh `\restrict`; nếu SQL Editor lỗi, dùng `psql` như trên.

Thứ tự gợi ý:

1. `dbsql.sql`
2. `schema_profile_notifications.sql`
3. `waste_categories.sql` → `insert_waste_category.sql`
4. `waste_items.sql` → `insert_waste_item.sql` → `waste_items_update.sql` → `update_wasteitem.sql` → `waste-update-name-vi.sql`
5. `waste_images_item.sql`
6. `user_points.sql`
7. `scan_history.sql` → `migrate_scan_history_user_uuid.sql` → `migrate_history_hide.sql`
8. `waste_actions.sql`
9. `schema_collection_points.sql`
10. `schema_collector_applications.sql`
11. `collection_post.sql` rồi các file `migrate_collection_*.sql`, `collection_post_*.sql`, `collector_*.sql`
12. `chatdb.sql` → `migrate_chat_features.sql`
13. `scrap_materials.sql` rồi `scrap_materials-update.sql`, `scrap_materials-update2.sql`, `scrap_prices_to_vnd.sql`
14. `schema_admins.sql`
15. `migrate_collector_subscription_payments.sql`
16. `migrate_collector_subscription_adjustment_history.sql`

Dump local vẫn chắc hơn chạy tay từng file.

---

## 3. Deploy backend + admin lên Render

1. [https://dashboard.render.com](https://dashboard.render.com) → **New** → **Web Service**.
2. Connect GitHub repo `EcoSort`.
3. Điền:

| Mục | Giá trị |
|---|---|
| Name | `ecosort-be` |
| Branch | `Cuong-EcoSort/features` |
| Region | Singapore |
| Root Directory | `EcoSort-be` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance | Free |

4. Thêm Environment Variables:

| Key | Value |
|---|---|
| `DATABASE_URL` | connection string Neon |
| `DB_SSL` | `true` |
| `JWT_SECRET` | chuỗi bí mật mới, dài |
| `JWT_EXPIRES_IN` | `7d` |
| `EMAIL_USER` | Gmail gửi OTP, đã xác thực trong Brevo |
| `EMAIL_PASS` | mật khẩu ứng dụng Gmail, chỉ dùng khi chạy local |
| `BREVO_API_KEY` | API key Brevo. Bắt buộc trên Render free vì gói này chặn cổng Gmail SMTP |
| `CLOUD_NAME` | Cloudinary |
| `CLOUD_API_KEY` | Cloudinary |
| `CLOUD_API_SECRET` | Cloudinary |
| `PUBLIC_BASE_URL` | `https://ecosort-be.onrender.com` (sửa đúng URL Render cấp) |
| `BANK_NAME` / `BANK_CODE` / `ACCOUNT_NUMBER` / `ACCOUNT_HOLDER` | nếu demo thanh toán collector |

5. **Create Web Service**, đợi deploy xong.

Kiểm tra:

- `https://ecosort-be.onrender.com/health` → thấy `"status":"ok"`
- Admin: `https://ecosort-be.onrender.com/admin`

Nếu service vừa ngủ, mở lại link và đợi khoảng 1 phút.

Ghi lại URL backend, ví dụ:

```text
https://ecosort-be.onrender.com
```

API của app sẽ là:

```text
https://ecosort-be.onrender.com/api
```

---

## 4. Deploy Flask YOLO lên Render

1. Render → **New** → **Web Service** → cùng repo `EcoSort`.
2. Điền:

| Mục | Giá trị |
|---|---|
| Name | `ecosort-ml` |
| Branch | `Cuong-EcoSort/features` |
| Region | Singapore |
| Root Directory | `EcoSort-fe` |
| Runtime | Python 3 |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `gunicorn app:app --bind 0.0.0.0:$PORT --timeout 180 --workers 1` |
| Instance | Free |

3. Environment:

| Key | Value |
|---|---|
| `PYTHON_VERSION` | `3.11.9` |
| `MODEL_PATH` | `Model_train/best.pt` |

4. Deploy. Lần build đầu lâu vì cài PyTorch / Ultralytics.

Kiểm tra:

- `https://ecosort-ml.onrender.com/health`

Ghi lại URL ML:

```text
https://ecosort-ml.onrender.com
```

### Nếu Flask không lên vì thiếu RAM

Gói Render free khoảng 512 MB, YOLO có thể bị kill. Khi đó dùng cách dự phòng lúc demo:

1. Trên máy bạn chạy Flask local như cũ (`python app.py`).
2. Mở tunnel:

```powershell
cloudflared tunnel --url http://localhost:5000
```

3. Lấy URL `https://....trycloudflare.com` làm `EXPO_PUBLIC_ML_API_URL`.
4. Máy bạn phải bật khi người khác dùng chức năng quét rác.

Backend vẫn để trên Render.

---

## 5. Gắn URL public vào app

Sửa `EcoSort-fe/.env` (file này không commit):

```env
EXPO_PUBLIC_API_URL=https://ecosort-be.onrender.com/api
EXPO_PUBLIC_ML_API_URL=https://ecosort-ml.onrender.com
EXPO_PUBLIC_ML_TIMEOUT_MS=180000
EXPO_PUBLIC_ML_HEALTH_TIMEOUT_MS=90000
```

Sửa luôn 2 dòng URL trong `EcoSort-fe/eas.json`, cả profile `preview` và `production`:

```json
"EXPO_PUBLIC_API_URL": "https://ecosort-be.onrender.com/api",
"EXPO_PUBLIC_ML_API_URL": "https://ecosort-ml.onrender.com"
```

EAS build trên cloud **không đọc** file `.env` local, nên `eas.json` bắt buộc phải đúng URL.

---

## 6. Android: build file APK

Cài EAS CLI và đăng nhập Expo:

```powershell
npm install -g eas-cli
cd EcoSort-fe
eas login
eas init
```

`eas init` sẽ hỏi tạo project. Đồng ý. Lệnh này ghi `projectId` vào `app.json`.

Build APK:

```powershell
eas build -p android --profile preview
```

- Chọn tạo keystore mới nếu được hỏi, để Expo giữ giúp.
- Đợi build xong, mở link trên terminal hoặc [https://expo.dev](https://expo.dev).
- Tải file `.apk`.

Gửi file APK cho người test Android. Họ cần:

1. Tải APK về điện thoại.
2. Cho phép cài ứng dụng từ nguồn không xác định.
3. Mở EcoSort, đăng ký / đăng nhập.

Mỗi lần đổi URL API hoặc sửa code app, build lại APK rồi gửi file mới.

Gói Expo free có giới hạn số lần build mỗi tháng. Build khi URL đã chốt để khỏi tốn lượt.

---

## 7. iPhone: dùng Expo Go

iPhone không cài APK. Người test làm như sau:

1. App Store → cài **Expo Go**.
2. Tạo / đăng nhập tài khoản Expo trong Expo Go.
3. Mở link hoặc quét QR bạn gửi.
4. EcoSort chạy bên trong Expo Go.

Bạn có 2 cách phát bản iPhone.

### Cách A — lúc bảo vệ, máy bạn đang bật

Trên máy, sau khi `.env` đã trỏ URL Render:

```powershell
cd EcoSort-fe
npx expo start --go --tunnel
```

Gửi QR / link tunnel cho người dùng iPhone.

Cách này đơn giản, nhưng máy bạn phải bật và Expo phải đang chạy.

Tài khoản Expo trên máy (`npx expo login`) và trên Expo Go của iPhone nên trùng nhau.

### Cách B — người test tự mở, máy bạn có thể tắt

Sau `eas login` và `eas init`:

```powershell
cd EcoSort-fe
eas update --channel preview --environment preview --message "EcoSort demo"
```

Nếu CLI báo chưa có environment `preview`, tạo trên [https://expo.dev](https://expo.dev) → project → Environment variables, thêm:

- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_ML_API_URL`
- `EXPO_PUBLIC_ML_TIMEOUT_MS`
- `EXPO_PUBLIC_ML_HEALTH_TIMEOUT_MS`

Rồi chạy lại lệnh `eas update`.

Sau khi publish:

1. Mở link dashboard mà lệnh in ra.
2. Bấm **Preview**.
3. Gửi QR / link cho người iPhone.
4. Họ mở bằng Camera → Expo Go.

Mỗi lần sửa giao diện / logic app, chạy lại `eas update` để iPhone nhận bản mới. Không cần Apple Developer trả phí.

### Giới hạn Expo Go trên iPhone

Đủ để demo luồng chính: đăng nhập, quét rác, đăng bài, chat, bản đồ.

Một số phần có thể kém hơn APK:

- Định vị nền của người thu gom
- Thông báo đẩy
- Icon EcoSort trên màn hình chính (họ mở qua Expo Go)

Khi demo hội đồng, nên chuẩn bị sẵn 1 máy Android đã cài APK.

---

## 8. Checklist trước khi gửi cho người test

Làm lần lượt:

1. Mở `https://BACKEND/health` thành công.
2. Mở `https://ML/health` thành công.
3. Mở `https://BACKEND/admin`, đăng ký / đăng nhập admin.
4. Đăng ký user mới trên app, rồi đăng nhập luôn. Bản demo hiện bỏ qua OTP email.
5. Quét 1 tấm ảnh rác.
6. Đăng 1 bài thu gom.
7. Android: cài APK trên máy không cùng Wi-Fi với bạn, dùng 4G.
8. iPhone: mở Expo Go bằng 4G.

Nếu login báo không kết nối máy chủ: Render đang ngủ, mở `/health` trước rồi thử lại.

Nếu quét rác timeout: Flask đang ngủ hoặc đang khởi động model. Mở `/health` của ML, đợi, rồi quét lại.

Avatar user lưu trên ổ đĩa Render free sẽ mất khi service restart / ngủ. Ảnh bài đăng đi Cloudinary nên vẫn còn. Với đồ án, chấp nhận được; demo thì upload lại avatar nếu mất.

---

## 9. Khi nào cần làm lại bước nào

| Bạn vừa đổi | Việc cần làm |
|---|---|
| Code backend | Push GitHub, Render tự deploy lại |
| Code Flask / model | Push GitHub, Render ML deploy lại |
| Database | Chạy SQL / restore trên Neon |
| URL backend hoặc ML | Sửa `.env` + `eas.json`, build lại APK, publish lại Expo Go |
| Giao diện app | Android: build APK mới. iPhone: `eas update` hoặc chạy lại `expo start --go --tunnel` |

---

## 10. Khi bản thử đã ổn: chuyển sang `develop`

Chỉ làm bước này sau khi backend, ML, APK và Expo Go trên nhánh `Cuong-EcoSort/features` đã chạy được.

1. Merge `Cuong-EcoSort/features` vào `develop` trên GitHub, hoặc push các commit deploy lên `develop` nếu bạn đã merge sẵn.
2. Trên Render, mở từng service `ecosort-be` và `ecosort-ml`.
3. Vào **Settings** → **Branch** → đổi thành `develop` → Save.
4. Bấm **Manual Deploy** → **Deploy latest commit**.
5. Giữ nguyên Neon, URL Render, biến môi trường, APK và Expo Go nếu URL không đổi.

Không tạo project Neon / service Render mới khi chuyển nhánh.

---

## 11. Chạy lại local như cũ

Trả `EcoSort-fe/.env` về IP LAN, bật PostgreSQL local, chạy:

```powershell
cd EcoSort-be
npm start
```

```powershell
cd EcoSort-fe
python app.py
npx expo start
```

Backend local vẫn dùng `DB_HOST`, `DB_USER`, ... như trước. `DATABASE_URL` chỉ cần khi deploy.
