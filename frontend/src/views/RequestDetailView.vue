<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import client from '../api/client';
import { session, isAdmin } from '../stores/session';

const route = useRoute();
const router = useRouter();
const request = ref(null);
const comments = ref([]);
const loading = ref(false);
const newStatus = ref('');
const updating = ref(false);
const newComment = ref('');
const posting = ref(false);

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
function fmtDate(value) {
  return String(value || '').slice(0, 16);
}

const canEdit = computed(
  () => request.value && request.value.user_id === session.user?.id && request.value.status === 'pending'
);

async function load() {
  loading.value = true;
  try {
    // Open the request first: if it is not visible, only this one call fails and
    // the client shows exactly one toast. Comments are fetched afterwards.
    const r = await client.get(`/requests/${route.params.id}`);
    request.value = r.data;
    newStatus.value = r.data.status;
    const c = await client.get(`/requests/${route.params.id}/comments`);
    comments.value = c.data;
  } catch {
    // The request cannot be opened (deleted, or not ours). The API client already
    // showed the single error toast; here we only navigate back to the list.
    router.push('/requests');
  } finally {
    loading.value = false;
  }
}

async function updateStatus() {
  updating.value = true;
  try {
    const res = await client.patch(`/requests/${route.params.id}/status`, { status: newStatus.value });
    request.value = res.data;
    ElMessage.success(`Status changed to ${statusLabel(res.data.status)}`);
  } catch {
    // toast already shown by the API client
  } finally {
    updating.value = false;
  }
}

async function cancelRequest() {
  try {
    await ElMessageBox.confirm('Cancel this request? Its comments are deleted too.', 'Are you sure?', {
      type: 'warning',
      confirmButtonText: 'Cancel request',
      cancelButtonText: 'Keep',
    });
  } catch {
    return;
  }
  try {
    await client.delete(`/requests/${route.params.id}`);
    ElMessage.success('Request cancelled');
    router.push('/requests');
  } catch {
    // toast already shown by the API client
  }
}

async function addComment() {
  if (!newComment.value.trim()) {
    ElMessage.warning('Comment cannot be empty');
    return;
  }
  posting.value = true;
  try {
    const res = await client.post(`/requests/${route.params.id}/comments`, { content: newComment.value });
    comments.value.push(res.data);
    newComment.value = '';
  } catch {
    // toast already shown by the API client
  } finally {
    posting.value = false;
  }
}

async function deleteComment(comment) {
  try {
    await ElMessageBox.confirm('Delete this comment?', 'Are you sure?', {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Keep',
    });
  } catch {
    return;
  }
  try {
    await client.delete(`/comments/${comment.id}`);
    comments.value = comments.value.filter((c) => c.id !== comment.id);
    ElMessage.success('Comment deleted');
  } catch {
    // toast already shown by the API client
  }
}

onMounted(load);
</script>

<template>
  <div class="page" v-loading="loading">
    <template v-if="request">
      <h2 class="page-title">Request #{{ request.id }}</h2>
      <el-card class="card">
        <el-descriptions border :column="2">
          <el-descriptions-item label="Title" :span="2">{{ request.title }}</el-descriptions-item>
          <el-descriptions-item label="Student">{{ request.student_name }}</el-descriptions-item>
          <el-descriptions-item label="Room">{{ request.building_name }} · {{ request.room_number }}</el-descriptions-item>
          <el-descriptions-item label="Category">{{ request.category_name }}</el-descriptions-item>
          <el-descriptions-item label="Priority">
            <el-tag class="fade-tag" :type="priorityType(request.priority)" size="small">{{ request.priority }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="Status">
            <el-tag class="fade-tag" :type="statusType(request.status)" size="small">{{ statusLabel(request.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="Updated">{{ fmtDate(request.updated_at) }}</el-descriptions-item>
          <el-descriptions-item label="Description" :span="2">{{ request.description }}</el-descriptions-item>
        </el-descriptions>

        <div class="actions">
          <template v-if="isAdmin">
            <el-select v-model="newStatus" class="status-select">
              <el-option v-for="s in STATUS_OPTIONS" :key="s.value" :label="s.label" :value="s.value" />
            </el-select>
            <el-button type="primary" :loading="updating" :disabled="newStatus === request.status" @click="updateStatus">
              Update status
            </el-button>
          </template>
          <template v-if="canEdit">
            <el-button @click="router.push(`/requests/${request.id}/edit`)">Edit</el-button>
            <el-button type="danger" plain @click="cancelRequest">Cancel request</el-button>
          </template>
          <el-button @click="router.push('/requests')">Back to list</el-button>
        </div>
      </el-card>

      <el-card class="card">
        <template #header>Comments ({{ comments.length }})</template>
        <el-empty v-if="!comments.length" description="No comments yet" :image-size="60" />
        <div v-for="c in comments" :key="c.id" class="comment">
          <div class="comment-head">
            <strong>{{ c.author_name }}</strong>
            <el-tag size="small" :type="c.author_role === 'admin' ? 'primary' : 'info'">
              {{ c.author_role === 'admin' ? 'staff' : 'student' }}
            </el-tag>
            <span class="comment-date">{{ fmtDate(c.created_at) }}</span>
            <el-button
              v-if="isAdmin || c.user_id === session.user?.id"
              link
              type="danger"
              size="small"
              @click="deleteComment(c)"
            >
              Delete
            </el-button>
          </div>
          <p class="comment-body">{{ c.content }}</p>
        </div>
        <el-divider />
        <el-input v-model="newComment" type="textarea" :rows="2" placeholder="Write a comment for the other side..." />
        <el-button type="primary" class="post" :loading="posting" @click="addComment">Post comment</el-button>
      </el-card>
    </template>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}
.status-select {
  width: 160px;
}
.comment {
  padding: 8px 0;
  border-bottom: 1px solid #ebeef5;
}
.comment-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.comment-date {
  color: #909399;
  font-size: 12px;
}
.comment-body {
  margin: 6px 0 0;
  white-space: pre-wrap;
}
.post {
  margin-top: 8px;
}
</style>