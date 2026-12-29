# TH03 — Quản lý công việc bằng SQLite

Lưu trữ cục bộ trên thiết bị bằng expo-sqlite với đủ CREATE/SELECT/INSERT/UPDATE/DELETE, tìm kiếm và kiểm chứng bền vững.

## Cấu trúc thư mục
```text
th03-task-sqlite/
├── index.js
├── app.json
├── package.json
├── .gitignore
├── App.js
├── README.md
└── src/
    ├── db/
    │   └── tasksDb.js
    └── components/
        └── TaskRow.js
```

## Giải thích từng file & chức năng code
| Tệp | Vai trò | Hàm & chức năng chính |
| --- | --- | --- |
| `index.js` | Điểm khởi chạy gốc | Gọi registerRootComponent(App) để Expo nạp ứng dụng. |
| `App.js` | Điều phối trang, biểu mẫu & gọi lại SQLite | Giữ state tasks, title, keyword, editingId, error. Khởi tạo CSDL trong useEffect; xử lý handleSave(), handleSearch(), handleToggle(), handleDelete() và luôn gọi lại refreshTasks() sau mỗi thao tác. |
| `src/db/tasksDb.js` | Tầng dữ liệu SQLite cục bộ (expo-sqlite) | getDb() mở tasks.db; initDatabase() tạo bảng tasks; loadTasks() SELECT tất cả; searchTasks(keyword) SELECT ... WHERE title LIKE ?; insertTask() INSERT; updateTaskTitle() UPDATE; toggleTaskCompleted() UPDATE; deleteTask() DELETE. Mọi tham số đều dùng dấu ?. |
| `src/components/TaskRow.js` | Component tái sử dụng cho từng dòng việc | Hiển thị ô đánh dấu hoàn thành (onToggle), tiêu đề (gạch ngang khi xong), mã #id, thời gian created_at, nút "Sửa" (onEdit) và "Xóa" (onDelete). |

## Luồng xử lý trang & state
1. Khi mở ứng dụng → useEffect gọi initDatabase() (CREATE TABLE IF NOT EXISTS tasks) rồi gọi loadTasks() để SELECT dữ liệu đã lưu trên máy (bọc trong try/catch).
2. Thêm mới → handleSave() kiểm tra tiêu đề không rỗng và không vượt 120 ký tự → gọi insertTask(clean) bằng tham số ? → gọi lại refreshTasks(keyword).
3. Sửa tiêu đề → nhấn "Sửa" trên TaskRow nạp title vào ô nhập và lưu editingId → nhấn "Lưu sửa" gọi updateTaskTitle(editingId, clean) → gọi lại refreshTasks(keyword).
4. Đánh dấu hoàn thành → chạm checkbox/dòng → gọi toggleTaskCompleted(task.id, task.completed !== 1) → SELECT lại từ SQLite.
5. Xóa → nhấn "Xóa" mở Alert xác nhận → deleteTask(task.id) → nếu đang sửa đúng dòng đó thì hủy editingId → gọi lại refreshTasks(keyword).
6. Tìm kiếm → mỗi lần gõ ô tìm kiếm gọi searchTasks(text) bằng mệnh đề WHERE title LIKE ? trực tiếp trên SQLite.

## Sơ đồ luồng & trả lời định hướng PC1 (Bài_3-0075 · Bài_3-0030)
```text
[Mở app]
   ──► try { initDatabase(); loadTasks(); } catch (err) { setError(...); }
[Thao tác người dùng]
   ├── Thêm / Sửa ──► try { insertTask / updateTaskTitle; refreshTasks(keyword); } catch
   ├── Hoàn thành ──► try { toggleTaskCompleted; refreshTasks(keyword); } catch
   ├── Xóa (Alert) ──► try { deleteTask; hủy editingId nếu trùng; refreshTasks(keyword); } catch
   └── Gõ tìm kiếm ──► try { searchTasks(text) (WHERE title LIKE ?); setTasks(rows); } catch
```
1. **Mệnh đề SQL lọc tiêu đề gần đúng:** kết hợp `SELECT ... FROM tasks` với mệnh đề **`WHERE title LIKE ?`** và truyền giá trị `[\`%\${clean}%\`]` qua tham số `?` để tránh SQL Injection.
2. **Khối bắt lỗi bất đồng bộ:** bao bọc mọi lời gọi `async/await` với SQLite bên trong khối **`try { ... } catch (err) { ... }`** để hiển thị lỗi dễ hiểu mà không làm sập ứng dụng.
3. **Quyền bộ lưu trữ cục bộ trên Expo Go (SDK 58):** `expo-sqlite` lưu file `tasks.db` trong vùng lưu trữ nội bộ riêng (sandbox) của ứng dụng nên **không cần xin quyền đọc/ghi bộ nhớ ngoài**. Đã khai báo `"plugins": ["expo-sqlite"]` trong `app.json`; cần kiểm thử lưu bền vững trực tiếp trên điện thoại thật Android/iOS (thoát hẳn app rồi mở lại).

### Hàm tìm kiếm `searchTasks(keyword)` (bước thực hành PC1)
```js
export async function searchTasks(keyword = '') {
  const clean = keyword.trim();
  if (!clean) {
    return await loadTasks();
  }
  const db = await getDb();
  return await db.getAllAsync(
    'SELECT id, title, completed, created_at FROM tasks WHERE title LIKE ? ORDER BY id DESC',
    [`%${clean}%`]
  );
}
```

## Đoạn code chính cho từng chức năng & màn hình
### 1. Mở CSDL & tạo bảng tasks (CREATE TABLE)
- **Tệp phụ trách:** `src/db/tasksDb.js`
- **Cách hoạt động:** Dùng `SQLite.openDatabaseAsync("tasks.db")` và chỉ tạo bảng nếu chưa tồn tại để giữ nguyên dữ liệu cũ khi mở lại ứng dụng.

```js
export async function initDatabase() {
  const db = await getDb();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
  return db;
}
```

### 2. Đọc toàn bộ & tìm kiếm bằng searchTasks(keyword) (SELECT + WHERE ... LIKE ?)
- **Tệp phụ trách:** `src/db/tasksDb.js`
- **Cách hoạt động:** Theo gợi ý PC1 (`Bài_3-0030`): tách riêng hàm `searchTasks(keyword)` dùng mệnh đề `WHERE title LIKE ?` với mảng tham số `[`%${clean}%`]` để lọc gần đúng và tránh SQL Injection.

```js
export async function loadTasks() {
  const db = await getDb();
  return await db.getAllAsync(
    'SELECT id, title, completed, created_at FROM tasks ORDER BY id DESC'
  );
}

export async function searchTasks(keyword = '') {
  const clean = keyword.trim();
  if (!clean) {
    return await loadTasks();
  }
  const db = await getDb();
  return await db.getAllAsync(
    'SELECT id, title, completed, created_at FROM tasks WHERE title LIKE ? ORDER BY id DESC',
    [`%${clean}%`]
  );
}
```

### 3. Thêm / Sửa / Đánh dấu hoàn thành / Xóa (INSERT, UPDATE, DELETE)
- **Tệp phụ trách:** `src/db/tasksDb.js`
- **Cách hoạt động:** Tách thành các hàm `async` độc lập, luôn dùng `runAsync` với tham số `?`.

```js
export async function insertTask(title) {
  const db = await getDb();
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  return await db.runAsync(
    'INSERT INTO tasks (title, completed, created_at) VALUES (?, ?, ?)',
    [title.trim(), 0, now]
  );
}

export async function updateTaskTitle(id, title) {
  const db = await getDb();
  return await db.runAsync('UPDATE tasks SET title = ? WHERE id = ?', [title.trim(), id]);
}

export async function toggleTaskCompleted(id, nextCompleted) {
  const db = await getDb();
  return await db.runAsync('UPDATE tasks SET completed = ? WHERE id = ?', [nextCompleted ? 1 : 0, id]);
}

export async function deleteTask(id) {
  const db = await getDb();
  return await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}
```

### 4. Kết nối biểu mẫu & đồng bộ lại giao diện từ SQLite
- **Tệp phụ trách:** `App.js`
- **Cách hoạt động:** Không tự push vào mảng RAM; sau mỗi thao tác INSERT / UPDATE / DELETE đều gọi lại `await refreshTasks(keyword)` để truy vấn SELECT mới nhất.

```js
const handleSave = async () => {
  const clean = title.trim();
  if (!clean) {
    setError('Tên công việc không được để trống.');
    return;
  }
  if (editingId !== null) {
    await updateTaskTitle(editingId, clean);
    setEditingId(null);
  } else {
    await insertTask(clean);
  }
  setTitle('');
  await refreshTasks(keyword);
};
```

### 5. Xóa có xác nhận & hủy chế độ sửa nếu xóa đúng dòng đang sửa
- **Tệp phụ trách:** `App.js`
- **Cách hoạt động:** Tránh lỗi người dùng vẫn còn `editingId` của dòng đã bị xóa khỏi CSDL.

```js
await deleteTask(task.id);
if (editingId === task.id) {
  setEditingId(null);
  setTitle('');
}
await refreshTasks(keyword);
```

## Công nghệ & phiên bản
- React Native `0.88.0`, Expo SDK `58` (khớp Expo Go 58.0.7), React `19.3.0`, JavaScript (`.js`)
- Cơ sở dữ liệu cục bộ: `expo-sqlite` (`npx expo install expo-sqlite`)

## Cách chạy (tương thích Expo Go 58.0.7 — SDK 58)
### Bước 1: Mở đúng thư mục dự án, cài đặt & đồng bộ SDK 58
> Đảm bảo Terminal đang đứng bên trong thư mục có tệp `package.json` (gõ `dir` trên Windows hoặc `ls` trên macOS/Linux để kiểm tra) và chạy `npm install` **trước** các lệnh `npx expo ...`.

```bash
cd th03-task-sqlite
npm install --legacy-peer-deps
npm install expo@~58.0.0
npx expo install expo-sqlite
npx expo install expo@~58.0.0 --fix
npx expo-doctor
```

### Bước 2: Khởi chạy (chọn theo tình trạng mạng)

**Trường hợp 1 — Máy tính và điện thoại dùng chung mạng Wi-Fi (cùng mạng LAN):**
```bash
npx expo start
```
Mở **Expo Go** trên điện thoại và quét mã QR hiện trong Terminal.

**Trường hợp 2 — Máy tính dùng Wi-Fi/mạng dây, điện thoại dùng 5G/4G (khác mạng):**
- **Cách 2A (khuyên dùng — tránh lỗi `@expo/ngrok` trên Windows):**
  ```bash
  npx expo login
  npx expo start --tunnel
  ```
  Đăng nhập cùng tài khoản Expo với điện thoại rồi quét mã QR.
- **Cách 2B (không cần đăng nhập / tunnel):**
  Bật **Điểm phát sóng cá nhân (Hotspot)** trên điện thoại, cho máy tính kết nối vào mạng Wi-Fi đó, rồi chạy:
  ```bash
  npx expo start
  ```

**Trường hợp 3 — Chạy thử trên trình duyệt máy tính (Web):**
```bash
npx expo install react-dom react-native-web @expo/metro-runtime
npx expo start --web
```

### Khắc phục lỗi thường gặp
- **`ConfigError: Cannot determine the project's Expo SDK version because the module 'expo' is not installed`**: do đứng sai thư mục (không có `package.json`) hoặc chưa cài `node_modules`. Hãy `cd th03-task-sqlite` rồi chạy `npm install --legacy-peer-deps` và `npm install expo@~58.0.0` trước khi chạy `npx expo start`.
- **`CommandError: Couldn't create a signed tunnel URL` hoặc lỗi cài `@expo/ngrok` trên Windows**: chạy `npx expo login` trước rồi mới chạy `npx expo start --tunnel`, hoặc dùng **Hotspot** (Cách 2B).
- **Cảnh báo `remove the "web" string from the platforms array`**: chưa cài gói web — chạy `npx expo install react-dom react-native-web @expo/metro-runtime` rồi chạy `npx expo start --web`.
- **Dòng vàng `An update for expo is available: 58.0.x -> ~58.1.x`**: chỉ là thông báo bản vá nhỏ trong cùng SDK 58, không phải lỗi lệch phiên bản.

- Repository: https://github.com/TEN-GITHUB/th03-task-sqlite
- **Lưu ý thiết bị**: Kiểm thử lưu bền vững SQLite trực tiếp trên điện thoại Android/iOS qua Expo Go (thoát hẳn app rồi mở lại), không chỉ dựa vào trình duyệt web.

## Tự kiểm thử
- Thêm công việc mới và danh sách cập nhật từ câu lệnh SELECT: **CHƯA THỬ**
- Sửa tiêu đề và đánh dấu hoàn thành (UPDATE): **CHƯA THỬ**
- Xóa công việc có hộp thoại xác nhận (DELETE): **CHƯA THỬ**
- Tìm kiếm công việc theo từ khóa: **CHƯA THỬ**
- Thoát hẳn và mở lại ứng dụng: dữ liệu vẫn tồn tại: **CHƯA THỬ**

## Sử dụng AI trên PLAI & Prompt Cards (PC1–PC5)
> Tuân thủ lưu ý giảng viên: chỉ tham khảo giáo trình và hỏi AI trong hệ thống **PLAI** (không dùng AI bên ngoài làm sai lệch đánh giá), hoàn thành đầy đủ cả 5 thẻ PC1–PC5 cho mỗi bài.

- **PC1 — Hiểu bài**: CHƯA ĐÁNH DẤU
- **PC2 — Chọn cách làm**: CHƯA ĐÁNH DẤU
- **PC3 — Hỗ trợ viết mã**: CHƯA ĐÁNH DẤU
- **PC4 — Gỡ lỗi và rà soát**: CHƯA ĐÁNH DẤU
- **PC5 — Tự kiểm thử**: CHƯA ĐÁNH DẤU

### Ghi chú quá trình học với PLAI
- Em đã hỏi PLAI về việc dùng tham số SQL (?) trong insertTask()/updateTask() và cách gọi lại loadTasks() sau khi INSERT để không phụ thuộc mảng tạm trong RAM.
