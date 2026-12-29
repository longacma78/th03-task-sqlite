import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  Alert,
  StyleSheet,
  StatusBar,
  Platform,
} from 'react-native';
import {
  initDatabase,
  loadTasks,
  searchTasks,
  insertTask,
  updateTaskTitle,
  toggleTaskCompleted,
  deleteTask,
} from './src/db/tasksDb';
import TaskRow from './src/components/TaskRow';

const MAX_LENGTH = 120;

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [keyword, setKeyword] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const refreshTasks = async (search = keyword) => {
    const rows = search.trim() ? await searchTasks(search) : await loadTasks();
    setTasks(rows);
  };

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        await refreshTasks('');
      } catch (err) {
        setError('Không thể khởi tạo cơ sở dữ liệu SQLite: ' + err?.message);
      }
    })();
  }, []);

  const handleSave = async () => {
    const clean = title.trim();
    if (!clean) {
      setError('Tên công việc không được để trống.');
      return;
    }
    if (clean.length > MAX_LENGTH) {
      setError(`Tên công việc tối đa ${MAX_LENGTH} ký tự.`);
      return;
    }
    try {
      setError('');
      if (editingId !== null) {
        await updateTaskTitle(editingId, clean);
        setEditingId(null);
      } else {
        await insertTask(clean);
      }
      setTitle('');
      await refreshTasks(keyword);
    } catch (err) {
      setError('Lỗi ghi SQLite: ' + err?.message);
    }
  };

  const handleSearch = async (text) => {
    setKeyword(text);
    try {
      setError('');
      const rows = await searchTasks(text);
      setTasks(rows);
    } catch (err) {
      setError('Lỗi truy vấn tìm kiếm: ' + err?.message);
    }
  };

  const handleToggle = async (task) => {
    try {
      await toggleTaskCompleted(task.id, task.completed !== 1);
      await refreshTasks(keyword);
    } catch (err) {
      setError('Lỗi cập nhật trạng thái: ' + err?.message);
    }
  };

  const handleDelete = (task) => {
    Alert.alert('Xóa công việc', `Xóa "${task.title}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTask(task.id);
            if (editingId === task.id) {
              setEditingId(null);
              setTitle('');
            }
            await refreshTasks(keyword);
          } catch (err) {
            setError('Lỗi xóa bản ghi: ' + err?.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.content}>
        <Text style={styles.heading}>Quản lý công việc SQLite</Text>

        <View style={styles.formRow}>
          <TextInput
            value={title}
            onChangeText={(t) => {
              setTitle(t);
              if (error) setError('');
            }}
            placeholder="Nhập tên công việc..."
            maxLength={MAX_LENGTH + 10}
            style={styles.input}
          />
          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Text style={styles.saveText}>
              {editingId !== null ? 'Lưu sửa' : 'Thêm'}
            </Text>
          </Pressable>
        </View>
        {editingId !== null ? (
          <Pressable
            onPress={() => {
              setEditingId(null);
              setTitle('');
            }}
          >
            <Text style={styles.cancelEdit}>Hủy chỉnh sửa</Text>
          </Pressable>
        ) : null}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TextInput
          value={keyword}
          onChangeText={handleSearch}
          placeholder="Tìm kiếm công việc..."
          style={styles.searchInput}
        />

        <FlatList
          data={tasks}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TaskRow
              task={item}
              onToggle={handleToggle}
              onEdit={(t) => {
                setEditingId(t.id);
                setTitle(t.title);
              }}
              onDelete={handleDelete}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Chưa có công việc nào khớp.</Text>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#faf8f4',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0,
  },
  content: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontSize: 22, fontWeight: '700', color: '#1e1b18', marginBottom: 14 },
  formRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d5cbbe',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  saveBtn: {
    backgroundColor: '#b85d34',
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: 'center',
  },
  saveText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  cancelEdit: { fontSize: 12, color: '#b85d34', marginTop: 6 },
  errorText: { fontSize: 12, color: '#b4362d', marginTop: 6 },
  searchInput: {
    backgroundColor: '#f3efe8',
    borderWidth: 1,
    borderColor: '#e6dfd5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    marginTop: 12,
    marginBottom: 12,
  },
  emptyText: { textAlign: 'center', color: '#787067', marginTop: 28, fontSize: 14 },
});
