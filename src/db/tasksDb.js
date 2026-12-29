import * as SQLite from 'expo-sqlite';

let dbInstance = null;

export async function getDb() {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('tasks.db');
  }
  return dbInstance;
}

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

export async function loadTasks() {
  const db = await getDb();
  return await db.getAllAsync(
    'SELECT id, title, completed, created_at FROM tasks ORDER BY id DESC'
  );
}

// Hàm tìm kiếm SQLite theo gợi ý PC1 (Bài_3-0030) dùng WHERE title LIKE ?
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
  return await db.runAsync(
    'UPDATE tasks SET title = ? WHERE id = ?',
    [title.trim(), id]
  );
}

export async function toggleTaskCompleted(id, nextCompleted) {
  const db = await getDb();
  return await db.runAsync(
    'UPDATE tasks SET completed = ? WHERE id = ?',
    [nextCompleted ? 1 : 0, id]
  );
}

export async function deleteTask(id) {
  const db = await getDb();
  return await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
}
