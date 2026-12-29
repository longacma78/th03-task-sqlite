import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

export default function TaskRow({ task, onToggle, onEdit, onDelete }) {
  const done = task.completed === 1;

  return (
    <View style={styles.row}>
      <Pressable onPress={() => onToggle(task)} style={styles.main}>
        <View style={[styles.check, done && styles.checkDone]}>
          {done ? <Text style={styles.checkMark}>✓</Text> : null}
        </View>
        <View style={styles.textWrap}>
          <Text style={[styles.title, done && styles.titleDone]}>
            {task.title}
          </Text>
          <Text style={styles.meta}>
            #{task.id} · {task.created_at}
          </Text>
        </View>
      </Pressable>

      <View style={styles.actions}>
        <Pressable onPress={() => onEdit(task)} style={styles.editBtn}>
          <Text style={styles.editText}>Sửa</Text>
        </Pressable>
        <Pressable onPress={() => onDelete(task)} style={styles.deleteBtn}>
          <Text style={styles.deleteText}>Xóa</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e6dfd5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 8,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#b9ae9e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: '#246b47', borderColor: '#246b47' },
  checkMark: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  textWrap: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600', color: '#1e1b18' },
  titleDone: { textDecorationLine: 'line-through', color: '#787067' },
  meta: { fontSize: 11, color: '#787067', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 6 },
  editBtn: {
    borderWidth: 1,
    borderColor: '#e6dfd5',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  editText: { fontSize: 12, fontWeight: '600', color: '#1e1b18' },
  deleteBtn: {
    backgroundColor: '#fdf0ef',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  deleteText: { fontSize: 12, fontWeight: '600', color: '#b4362d' },
});
