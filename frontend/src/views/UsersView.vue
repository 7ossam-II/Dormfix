<script setup>
import { onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import client from '../api/client';
import { session } from '../stores/session';

const users = ref([]);
const q = ref('');
const loading = ref(false);

function isSelf(row) {
  return row.id === session.user?.id;
}
function fmtDate(value) {
  return String(value || '').slice(0, 16);
}

async function load() {
  loading.value = true;
  try {
    const res = await client.get('/users', { params: q.value ? { q: q.value } : {} });
    users.value = res.data;
  } catch {
    // toast already shown by the API client
  } finally {
    loading.value = false;
  }
}

function replaceRow(updated) {
  users.value = users.value.map((u) => (u.id === updated.id ? updated : u));
}

async function changeRole(row, role) {
  try {
    const res = await client.patch(`/users/${row.id}`, { role });
    replaceRow(res.data);
    ElMessage.success(`${row.name} is now ${role}`);
  } catch {
    // toast already shown by the API client
  }
}

async function toggleBlock(row) {
  try {
    const res = await client.patch(`/users/${row.id}`, { is_blocked: !row.is_blocked });
    replaceRow(res.data);
    ElMessage.success(res.data.is_blocked ? `${row.name} blocked` : `${row.name} unblocked`);
  } catch {
    // toast already shown by the API client
  }
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(
      `Delete ${row.name}? Their requests and comments are deleted too.`,
      'Are you sure?',
      { type: 'warning', confirmButtonText: 'Delete', cancelButtonText: 'Keep' }
    );
  } catch {
    return;
  }
  try {
    await client.delete(`/users/${row.id}`);
    ElMessage.success('User deleted');
    load();
  } catch {
    // toast already shown by the API client
  }
}

onMounted(load);
</script>

<template>
  <div class="page">
    <h2 class="page-title">Users</h2>
    <el-card class="card">
      <div class="filters">
        <el-input v-model="q" placeholder="Search name or email" clearable class="search" @keyup.enter="load" @clear="load" />
        <el-button type="primary" @click="load">Search</el-button>
      </div>
      <el-table :data="users" v-loading="loading" empty-text="No users found">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="name" label="Name" min-width="140" />
        <el-table-column prop="email" label="Email" min-width="200" />
        <el-table-column label="Role" width="120">
          <template #default="{ row }">
            <el-select
              :model-value="row.role"
              size="small"
              :disabled="isSelf(row)"
              @change="(value) => changeRole(row, value)"
            >
              <el-option label="student" value="student" />
              <el-option label="admin" value="admin" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="Blocked" width="90">
          <template #default="{ row }">
            <el-switch :model-value="!!row.is_blocked" :disabled="isSelf(row)" @change="toggleBlock(row)" />
          </template>
        </el-table-column>
        <el-table-column prop="request_count" label="Requests" width="90" />
        <el-table-column label="Joined" width="150">
          <template #default="{ row }">{{ fmtDate(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="Actions" width="90">
          <template #default="{ row }">
            <el-button link type="danger" size="small" :disabled="isSelf(row)" @click="remove(row)">Delete</el-button>
          </template>
        </el-table-column>
      </el-table>
      <p class="note">Your own row is locked: the server refuses role, block and delete changes on yourself.</p>
    </el-card>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.search {
  width: 260px;
}
.note {
  margin: 12px 0 0;
  font-size: 12px;
  color: #909399;
}
</style>