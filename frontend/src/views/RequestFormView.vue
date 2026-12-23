<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import client from '../api/client';
import { session } from '../stores/session';

const route = useRoute();
const router = useRouter();
const isEdit = computed(() => route.name === 'request-edit');
const formRef = ref();
const loading = ref(false);
const saving = ref(false);
const buildings = ref([]);
const rooms = ref([]);
const categories = ref([]);
const editable = ref(true);

const form = reactive({
  title: '',
  description: '',
  building_id: '',
  room_id: '',
  category_id: '',
  priority: 'medium',
});

// Mirrors readForm() on the server so the user sees mistakes immediately.
const rules = {
  title: [
    { required: true, message: 'Title is required', trigger: 'blur' },
    { max: 100, message: 'Title must be at most 100 characters', trigger: 'blur' },
  ],
  description: [{ required: true, message: 'Description is required', trigger: 'blur' }],
  room_id: [{ required: true, message: 'Please choose a room', trigger: 'change' }],
  category_id: [{ required: true, message: 'Please choose a category', trigger: 'change' }],
};

async function loadRooms(buildingId) {
  if (!buildingId) {
    rooms.value = [];
    return;
  }
  const res = await client.get('/rooms', { params: { building_id: buildingId } });
  rooms.value = res.data;
}

// Changing the building invalidates a room chosen from the old building.
watch(
  () => form.building_id,
  async (buildingId) => {
    await loadRooms(buildingId);
    if (!rooms.value.some((r) => r.id === form.room_id)) form.room_id = '';
  }
);

async function submit() {
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    const payload = {
      title: form.title,
      description: form.description,
      priority: form.priority,
      room_id: form.room_id,
      category_id: form.category_id,
    };
    const res = isEdit.value
      ? await client.put(`/requests/${route.params.id}`, payload)
      : await client.post('/requests', payload);
    ElMessage.success(isEdit.value ? 'Request updated' : 'Request submitted');
    router.push(`/requests/${res.data.id}`);
  } catch {
    // toast already shown by the API client
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  loading.value = true;
  try {
    const [b, c] = await Promise.all([client.get('/buildings'), client.get('/categories')]);
    buildings.value = b.data;
    categories.value = c.data;
    if (isEdit.value) {
      const res = await client.get(`/requests/${route.params.id}`);
      const row = res.data;
      form.title = row.title;
      form.description = row.description;
      form.building_id = row.building_id;
      form.category_id = row.category_id;
      form.priority = row.priority;
      await loadRooms(row.building_id);
      form.room_id = row.room_id;
      // The server only accepts edits from the owner while the request is pending.
      editable.value = row.user_id === session.user?.id && row.status === 'pending';
    }
  } catch {
    router.push('/requests');
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page">
    <h2 class="page-title">{{ isEdit ? 'Edit request' : 'New request' }}</h2>
    <el-card class="card" v-loading="loading">
      <el-alert
        v-if="isEdit && !editable"
        type="warning"
        :closable="false"
        title="Only pending requests that you filed yourself can be edited."
        class="alert"
      />
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" @submit.prevent="submit">
        <el-form-item label="Title" prop="title">
          <el-input v-model="form.title" maxlength="100" show-word-limit placeholder="Short summary, e.g. Shower is leaking" />
        </el-form-item>
        <el-form-item label="Description" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="4" placeholder="What is broken, where exactly, since when?" />
        </el-form-item>
        <el-form-item label="Building" prop="building_id">
          <el-select v-model="form.building_id" placeholder="Choose a building" class="half">
            <el-option v-for="b in buildings" :key="b.id" :label="b.name" :value="b.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="Room" prop="room_id">
          <el-select v-model="form.room_id" placeholder="Choose a room" class="half" :disabled="!form.building_id">
            <el-option v-for="r in rooms" :key="r.id" :label="r.room_number" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="Category" prop="category_id">
          <el-select v-model="form.category_id" placeholder="Type of problem" class="half">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="Priority" prop="priority">
          <el-radio-group v-model="form.priority">
            <el-radio value="low">Low</el-radio>
            <el-radio value="medium">Medium</el-radio>
            <el-radio value="high">High</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="saving" :disabled="isEdit && !editable">
            {{ isEdit ? 'Save changes' : 'Submit request' }}
          </el-button>
          <el-button @click="router.push('/requests')">Cancel</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.half {
  width: 320px;
}
.alert {
  margin-bottom: 16px;
}
</style>