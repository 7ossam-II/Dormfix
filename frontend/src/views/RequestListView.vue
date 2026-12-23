<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import client from '../api/client';
import { fmtDate } from '../utils/date';
import { session, isAdmin } from '../stores/session';

const router = useRouter();
const rows = ref([]);
const buildings = ref([]);
const categories = ref([]);
const loading = ref(false);
const filters = reactive({ q: '', status: '', building_id: '', category_id: '' });

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

function statusType(status) {
  return { pending: 'warning', in_progress: '', resolved: 'success', rejected: 'danger' }[status] || 'info';
}
function statusLabel(status) {
  return STATUS_OPTIONS.find((s) => s.value === status)?.label || status;
}
function priorityType(priority) {
  return { high: 'danger', medium: 'warning', low: 'info' }[priority] || 'info';
}

// Only non-empty filters go into the query string; the server does the filtering.
async function load() {
  loading.value = true;
  try {
    const params = {};
    for (const [key, value] of Object.entries(filters)) if (value !== '' && value != null) params[key] = value;
    const res = await client.get('/requests', { params });
    rows.value = res.data;
  } catch {
    // toast already shown by the API client
  } finally {
    loading.value = false;
  }
}

function reset() {
  filters.q = '';
  filters.status = '';
  filters.building_id = '';
  filters.category_id = '';
  load();
}

function canEdit(row) {
  return row.user_id === session.user?.id && row.status === 'pending';
}

async function remove(row) {
  try {
    await ElMessageBox.confirm(
      `Delete request "${row.title}"? Its comments are deleted too.`,
      'Are you sure?',
      { type: 'warning', confirmButtonText: 'Delete', cancelButtonText: 'Keep' }
    );
  } catch {
    return;
  }
  try {
    await client.delete(`/requests/${row.id}`);
    ElMessage.success('Request deleted');
    load();
  } catch {
    // toast already shown by the API client
  }
}

onMounted(async () => {
  const [b, c] = await Promise.all([client.get('/buildings'), client.get('/categories')]);
  buildings.value = b.data;
  categories.value = c.data;
  load();
});
</script>

<template>
  <div class="page">
    <h2 class="page-title">{{ isAdmin ? 'All requests' : 'My requests' }}</h2>
    <el-card class="card">
      <div class="filters">
        <el-input v-model="filters.q" placeholder="Search title or description" clearable class="f-search" @keyup.enter="load" @clear="load" />
        <el-select v-model="filters.status" placeholder="Status" clearable class="f-select" @change="load">
          <el-option v-for="s in STATUS_OPTIONS" :key="s.value" :label="s.label" :value="s.value" />
        </el-select>
        <el-select v-model="filters.building_id" placeholder="Building" clearable class="f-select" @change="load">
          <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
        </el-select>
        <el-select v-model="filters.category_id" placeholder="Category" clearable class="f-select" @change="load">
          <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-button type="primary" @click="load">Search</el-button>
        <el-button @click="reset">Reset</el-button>
      </div>

      <el-table :data="rows" v-loading="loading" empty-text="No requests found" class="request-table">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="title" label="Title" min-width="200" show-overflow-tooltip />
        <el-table-column label="Room" width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ row.building_name }} · {{ row.room_number }}</template>
        </el-table-column>
        <el-table-column prop="category_name" label="Category" width="120" show-overflow-tooltip />
        <el-table-column label="Priority" width="90">
          <template #default="{ row }">
            <el-tag class="fade-tag" :type="priorityType(row.priority)" size="small">{{ row.priority }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Status" width="110">
          <template #default="{ row }">
            <el-tag class="fade-tag" :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="Created" width="140">
          <template #default="{ row }">{{ fmtDate(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="Actions" width="150">
          <template #default="{ row }">
            <el-space :size="8" wrap>
              <el-button link type="primary" size="small" @click="router.push(`/requests/${row.id}`)">View</el-button>
              <el-button v-if="canEdit(row)" link type="primary" size="small" @click="router.push(`/requests/${row.id}/edit`)">Edit</el-button>
              <el-button v-if="isAdmin || row.status === 'pending'" link type="danger" size="small" @click="remove(row)">{{ isAdmin ? 'Delete' : 'Cancel' }}</el-button>
            </el-space>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.f-search {
  width: 260px;
}
.f-select {
  width: 150px;
}
</style>